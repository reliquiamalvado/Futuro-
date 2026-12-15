-- Instalar e gerenciar equipamentos (ESP32) fica só com administradores:
-- o dono da plataforma (super admin) e administradores de condomínio/empresa.
-- Dono de casa, titular e morador apenas veem os portões a que têm acesso.
create or replace function public.can_install(p_org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_super_admin()
      or (public.is_org_admin(p_org)
          and coalesce((select o.kind from public.organizations o where o.id = p_org), 'residencial') <> 'residencial');
$$;

create or replace function public.create_device(p_org uuid, p_name text, p_driver text,
                                                p_manufacturer text default null, p_model text default null,
                                                p_serial text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_secret text;
begin
  if not public.can_install(p_org) then
    raise exception 'A instalação de equipamentos é feita pelo administrador.';
  end if;
  if not exists (select 1 from public.device_drivers where id = p_driver and active) then
    raise exception 'Driver não suportado.';
  end if;
  insert into public.devices (org_id, name, driver_id, manufacturer, model, serial)
  values (p_org, p_name, p_driver, p_manufacturer, p_model, p_serial)
  returning id into v_id;
  v_secret := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.device_secrets (device_id, secret_hash)
  values (v_id, encode(extensions.digest(v_secret, 'sha256'), 'hex'));
  return jsonb_build_object('device_id', v_id, 'secret', v_secret);
end $$;

create or replace function public.create_pairing_code(p_device uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_code text; v_exp timestamptz := now() + interval '30 minutes';
begin
  select org_id into v_org from public.devices where id = p_device;
  if v_org is null or not public.can_install(v_org) then
    raise exception 'A instalação de equipamentos é feita pelo administrador.';
  end if;
  delete from public.device_pairings where device_id = p_device and used_at is null;
  v_code := public.random_code(8);
  insert into public.device_pairings (code_hash, device_id, expires_at, created_by)
  values (encode(extensions.digest(v_code, 'sha256'), 'hex'), p_device, v_exp, auth.uid());
  return jsonb_build_object('codigo', v_code, 'expira_em', v_exp);
end $$;

create or replace function public.rotate_device_secret(p_device uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_org uuid; v_secret text;
begin
  select org_id into v_org from public.devices where id = p_device;
  if v_org is null or not public.can_install(v_org) then
    raise exception 'A instalação de equipamentos é feita pelo administrador.';
  end if;
  v_secret := encode(extensions.gen_random_bytes(24), 'hex');
  update public.device_secrets
     set secret_hash = encode(extensions.digest(v_secret, 'sha256'), 'hex'), rotated_at = now()
   where device_id = p_device;
  perform public.log_event(v_org, 'devices.segredo_renovado', 'alerta', '{}'::jsonb, 'devices', p_device);
  return v_secret;
end $$;

-- Mexer no equipamento (renomear, desativar, excluir) também só para quem instala.
alter policy dev_update on public.devices using (public.can_install(org_id)) with check (public.can_install(org_id));
alter policy dev_delete on public.devices using (public.can_install(org_id));

revoke execute on function public.can_install(uuid) from public, anon;
grant execute on function public.can_install(uuid) to authenticated;
