// Regras de entrada da API dos equipamentos (supabase/functions/device-api/core.ts).
// Uso: node --experimental-strip-types --no-warnings supabase/tests/device-api.mjs
import { cleanInfo, cleanStates, longPollMs, parseCredentials, validPairCode } from "../functions/device-api/core.ts";

let falhas = 0;
const ok = (cond, msg) => { if (cond) console.log("ok - " + msg); else { falhas++; console.log("FALHOU: " + msg); } };
const ID = "123e4567-e89b-12d3-a456-426614174000", SEG = "a".repeat(48);

ok(parseCredentials(ID, `Device ${SEG}`)?.id === ID, "credencial certa é aceita");
ok(parseCredentials(ID, `Bearer ${SEG}`) === null, "outro tipo de credencial é recusado");
ok(parseCredentials(ID, `Device ${"a".repeat(47)}`) === null, "segredo curto é recusado");
ok(parseCredentials(ID, `Device ${"g".repeat(48)}`) === null, "segredo com letra inválida é recusado");
ok(parseCredentials("1 OR 1=1", `Device ${SEG}`) === null, "id que não é uuid é recusado (sem injeção)");
ok(parseCredentials(null, null) === null, "sem cabeçalhos é recusado");

ok(validPairCode("K7M2Q9XA") && !validPairCode("K7M2Q9X") && !validPairCode("K7M2Q9X'") && !validPairCode("A".repeat(50000)),
   "código de pareamento: só 8 letras/números");

const st = cleanStates({ 1: "aberto", 2: "explodiu", 17: "fechado", "-1": "fechado", x: "aberto", 3: 5 });
ok(JSON.stringify(st) === '{"1":"aberto"}', "estados: só canais 1-16 com valores conhecidos");
ok(cleanStates(["aberto"]) === null && cleanStates("aberto") === null && cleanStates(null) === null, "estados em formato errado são ignorados");

const info = cleanInfo({ firmware: "2.2.0" + "x".repeat(100), ip: "1".repeat(100), rssi: -55.6, extra: "ignorar" });
ok(info.firmware.length === 40 && info.ip.length === 45 && info.rssi === -56 && !("extra" in info), "info: corta tamanhos e ignora campos extras");
ok(Object.keys(cleanInfo({ rssi: Infinity })).length === 0, "info: rssi inválido é ignorado");

ok(longPollMs("2.1.0") === 20_000 && longPollMs("1.9") === 20_000 && longPollMs(undefined) === 20_000, "firmware antigo continua com espera de 20 s");
ok(longPollMs("2.2.0") === 50_000 && longPollMs("2.10.1") === 50_000 && longPollMs("3.0.0") === 50_000, "firmware 2.2+ usa espera de 50 s");

console.log(falhas ? `FALHOU: ${falhas}` : "TODOS OS TESTES DA API DOS EQUIPAMENTOS PASSARAM");
process.exit(falhas ? 1 : 0);
