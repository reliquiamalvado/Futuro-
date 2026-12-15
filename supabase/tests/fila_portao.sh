#!/usr/bin/env bash
# Dois toques no MESMO instante (duas conexões em paralelo) devem virar UMA ordem só.
# Rodar depois de supabase/tests/rodar.sh (usa o banco dc_teste que ele cria).
set -euo pipefail
P="psql -X -q -t -A -d dc_teste"
DEV=00000000-0000-0000-0000-0000000000f3
G=$($P -c "select id from public.gates where device_id = '$DEV' limit 1")
$P -c "update public.commands set created_at = created_at - interval '1 hour' where gate_id = '$G';
       update public.devices set last_seen_at = now() where id = '$DEV';" >/dev/null
toque() { $P -c "begin; select (public.enqueue_command('$G', 'pulso', null, null, 'app', null))->>'ok'; select pg_sleep(1); commit;" | grep -E '^(true|false)$'; }
R=$( (toque & toque & wait) )
OK=$(grep -c true <<<"$R" || true)
if [ "$OK" = "1" ]; then echo "ok - dois toques simultâneos geram uma ordem só"; else echo "FALHOU: $OK ordens aceitas ($R)"; exit 1; fi
