#!/usr/bin/env bash
# Teste de carga LOCAL (nunca no banco de produção).
# Uso: PGHOST=... PGPORT=... PGUSER=postgres supabase/tests/carga/rodar_carga.sh [acessos_simultaneos] [segundos]
# Recria o banco dc_teste com as migrações, semeia 1000 placas e 2 milhões de aberturas
# e simula placas consultando + administradores abrindo o histórico ao mesmo tempo.
# Meta: tempo médio abaixo de 100 ms e nenhuma falha.
set -euo pipefail
cd "$(dirname "$0")/../../.."
bash supabase/tests/rodar.sh > /dev/null
psql -q -d dc_teste -f supabase/tests/carga/semear.sql
pgbench -n -c "${1:-95}" -j 8 -T "${2:-60}" -P 15 \
  -f supabase/tests/carga/placa.sql@9 -f supabase/tests/carga/historico.sql@1 dc_teste
