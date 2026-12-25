-- Dados de mentira para teste de carga (só no banco local dc_teste).
-- 500 locais, 1000 placas, 2000 portões, ~1 ano de histórico de aberturas e registros.
set session_replication_role = replica;  -- pula gatilhos para semear rápido
insert into public.organizations (id, name)
select gen_random_uuid(), 'Local ' || g from generate_series(1,500) g;
insert into public.devices (id, org_id, name, driver_id, last_seen_at, firmware)
select gen_random_uuid(), o.id, 'Placa ' || n, 'dc-esp32-https', now(), '2.3.0'
from public.organizations o, generate_series(1,2) n where o.name like 'Local %';
insert into public.device_secrets (device_id, secret_hash)
select id, encode(extensions.digest('segredo', 'sha256'), 'hex') from public.devices where name like 'Placa %';
insert into public.gates (org_id, device_id, name, channel)
select d.org_id, d.id, 'Portão ' || c, c from public.devices d, generate_series(1,2) c where d.name like 'Placa %';
insert into public.residences (org_id, name)
select o.id, 'Casa ' || n from public.organizations o, generate_series(1,20) n where o.name like 'Local %';
-- ~2 milhões de aberturas (≈ 10 por portão por dia, 1 ano... reduzido a 100 dias)
insert into public.commands (org_id, gate_id, device_id, action, status, created_at, sent_at, completed_at)
select g.org_id, g.id, g.device_id, 'pulso', 'sucesso', t, t, t
from public.gates g join public.devices d on d.id = g.device_id and d.name like 'Placa %', lateral (select now() - (random() * interval '100 days') t from generate_series(1,1000)) x;
insert into public.audit_logs (org_id, action, details, created_at)
select o.id, (array['login','portao.abrir','dispositivo.autenticacao_falhou'])[1 + (random()*2)::int],
       jsonb_build_object('ip', '10.0.' || (random()*255)::int || '.' || (random()*255)::int),
       now() - random() * interval '100 days'
from public.organizations o, generate_series(1,2000) where o.name like 'Local %';
set session_replication_role = origin;
analyze;
-- Lista numerada das placas, para o pgbench sortear uma.
create table carga_placas as select row_number() over () n, id from public.devices where name like 'Placa %';
create index on carga_placas (n);
