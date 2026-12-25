-- Índices encontrados no teste de carga (supabase/tests/carga).
-- 1) Toda consulta da placa (device_poll) expira ordens "enviado" sem confirmação. Sem índice,
--    o banco lia o histórico inteiro de aberturas a cada consulta (157 ms com 2 milhões de linhas).
create index if not exists commands_device_enviado
  on public.commands (device_id, sent_at) where status = 'enviado';
-- 2) Histórico de uma placa no app (Equipamentos → histórico): ordenado do mais novo.
create index if not exists commands_device_created
  on public.commands (device_id, created_at desc);
