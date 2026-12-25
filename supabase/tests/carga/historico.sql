-- Um administrador abrindo o histórico de uma placa no app.
\set n random(1, 1000)
select c.*, g.name from commands c left join gates g on g.id = c.gate_id
 where c.device_id = (select id from carga_placas where n = :n) order by c.created_at desc limit 50;
