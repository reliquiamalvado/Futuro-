-- Correções da auditoria (ponytail-audit):
-- 2) dois toques no mesmo instante viravam dois pulsos (o portão parava no meio): fila por portão;
-- 3) ordem entregue e nunca confirmada ficava "Enviado" para sempre: expira em 60 s;
-- 6) espera da placa usa uma consulta leve entre as consultas completas.

create or replace function public.enqueue_command(p_gate uuid, p_action text, p_user uuid, p_residence uuid,
                                                  p_source text, p_key uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_gate public.gates%rowtype;
  v_dev public.devices%rowtype;
  v_org_active boolean;
  v_id uuid;
begin
  -- Pedidos do mesmo portão entram em fila: dois toques no mesmo instante não viram dois pulsos.
  perform pg_advisory_xact_lock(hashtextextended(p_gate::text, 0));
  select * into v_gate from public.gates where id = p_gate;
  if v_gate.id is null then
    return jsonb_build_object('ok', false, 'erro', 'Portão não encontrado.');
  end if;
  if v_gate.device_id is null then
    return jsonb_build_object('ok', false, 'erro', 'Este portão ainda não tem equipamento vinculado.');
  end if;
  select * into v_dev from public.devices where id = v_gate.device_id;
  select active into v_org_active from public.organizations where id = v_gate.org_id;

  if not coalesce(v_gate.active and v_dev.active and v_org_active, false) then
    return jsonb_build_object('ok', false, 'erro', 'Portão ou dispositivo desativado.');
  end if;
  if p_action not in ('abrir','fechar','pulso') then
    return jsonb_build_object('ok', false, 'erro', 'Ação inválida.');
  end if;
  if v_gate.mode = 'pulso' and p_action <> 'pulso' then
    return jsonb_build_object('ok', false, 'erro', 'Este portão só aceita comando de pulso.');
  end if;

  if exists (select 1 from public.commands
             where gate_id = p_gate and status in ('pendente','enviado','sucesso')
               and created_at > now() - interval '2 seconds') then
    return jsonb_build_object('ok', false, 'erro', 'Aguarde um instante antes de acionar novamente.');
  end if;

  if not public.device_online(v_dev.last_seen_at) then
    insert into public.commands (org_id, gate_id, device_id, residence_id, action, status, source,
                                 requested_by, temp_key_id, error, completed_at)
    values (v_gate.org_id, p_gate, v_dev.id, p_residence, p_action, 'falha', p_source,
            p_user, p_key, 'Dispositivo offline', now())
    returning id into v_id;
    return jsonb_build_object('ok', false, 'erro', 'Dispositivo offline.', 'command_id', v_id);
  end if;

  insert into public.commands (org_id, gate_id, device_id, residence_id, action, source,
                               requested_by, temp_key_id)
  values (v_gate.org_id, p_gate, v_dev.id, p_residence, p_action, p_source, p_user, p_key)
  returning id into v_id;
  return jsonb_build_object('ok', true, 'command_id', v_id);
end $$;


create or replace function public.device_poll(p_device uuid, p_states jsonb, p_info jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_cmds jsonb;
begin
  update public.devices set
    last_seen_at = now(),
    firmware = coalesce(p_info->>'firmware', firmware),
    ip = coalesce(p_info->>'ip', ip),
    rssi = coalesce((p_info->>'rssi')::int, rssi)
  where id = p_device
    and (last_seen_at is null or last_seen_at < now() - interval '5 seconds'
         or firmware is distinct from coalesce(p_info->>'firmware', firmware));

  if p_states is not null and jsonb_typeof(p_states) = 'object' then
    update public.gates g set state = s.value, state_updated_at = now()
    from jsonb_each_text(p_states) s
    where g.device_id = p_device and g.channel = s.key::int
      and s.value in ('aberto','fechado','movendo','desconhecido')
      and g.state is distinct from s.value;
  end if;

  -- Comandos com mais de 10 s não são mais entregues.
  update public.commands set status = 'expirado', completed_at = now(),
         error = 'Dispositivo não recebeu o comando a tempo'
  where device_id = p_device and status = 'pendente' and created_at < now() - interval '10 seconds';

  -- Ordem entregue que nunca foi confirmada (ex.: a placa perdeu o Wi-Fi na hora) não fica "Enviado" para sempre.
  update public.commands set status = 'expirado', completed_at = now(),
         error = 'O equipamento não confirmou o comando'
  where device_id = p_device and status = 'enviado' and sent_at < now() - interval '60 seconds';

  with picked as (
    select c.id from public.commands c
    where c.device_id = p_device and c.status = 'pendente'
    order by c.created_at
    for update skip locked
  ), upd as (
    update public.commands c set status = 'enviado', sent_at = now()
    from picked where c.id = picked.id
    returning c.id, c.action, c.gate_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', u.id, 'action', u.action, 'channel', g.channel,
           'mode', g.mode, 'pulse_ms', g.pulse_ms)), '[]'::jsonb)
  into v_cmds
  from upd u join public.gates g on g.id = u.gate_id;

  return v_cmds;
end $$;


create or replace function public.device_pending(p_device uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  -- Mantém a placa "online" durante a espera longa (mesma regra de 5 s do device_poll).
  update public.devices set last_seen_at = now()
   where id = p_device and (last_seen_at is null or last_seen_at < now() - interval '5 seconds');
  return exists (select 1 from public.commands where device_id = p_device and status = 'pendente');
end $$;

revoke execute on function public.device_pending(uuid) from public, anon, authenticated;
grant execute on function public.device_pending(uuid) to service_role;
