-- Uma "placa" fazendo o ciclo do servidor: autentica, consulta completa e uma espera leve.
\set n random(1, 1000)
select public.device_auth((select id from carga_placas where n = :n), 'segredo');
begin;
select public.device_poll((select id from carga_placas where n = :n), null, '{"firmware":"2.3.0"}');
rollback;
select public.device_pending((select id from carga_placas where n = :n));
