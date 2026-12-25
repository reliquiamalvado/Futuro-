// AuggeControl - API dos equipamentos.
//
// O equipamento (ex.: ESP32 com firmware AuggeControl) se conecta para fora,
// por HTTPS, então não é preciso abrir portas no roteador do cliente.
//
// Autenticação em todas as rotas:
//   X-Device-Id: <uuid do dispositivo>
//   Authorization: Device <segredo gerado no cadastro>
//
// POST /device-api/poll  { "states": {"1": "fechado"}, "info": {"firmware": "1.0.0", "ip": "...", "rssi": -60} }
//   Long-polling: responde assim que houver comando ou após ~20 s (firmware 2.2+: ~50 s).
//   -> { "commands": [{ "id", "action", "channel", "mode", "pulse_ms" }] }
//
// POST /device-api/ack   { "command_id": "...", "success": true, "error": null, "states": {...} }
//   -> { "ok": true }
//
// POST /device-api/pair  { "code": "K7M2Q9XA" }   (sem credenciais; código gerado no app)
//   -> { "device_id": "...", "secret": "..." }
import { createClient } from "npm:@supabase/supabase-js@2.118.0";

import { cleanInfo, cleanStates, longPollMs, parseCredentials, UUID, validPairCode } from "./core.ts";

// Entre uma consulta e outra, só um "tem ordem pendente?" barato; a consulta completa roda quando há ordem.
const POLL_INTERVAL_MS = 700;

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";

async function authenticate(req: Request): Promise<string | null> {
  const cred = parseCredentials(req.headers.get("x-device-id"), req.headers.get("authorization"));
  if (!cred) return null;
  const { id, secret } = cred;

  const { data, error } = await db.rpc("device_auth", { p_device: id, p_secret: secret });
  if (error) throw error;
  if (data !== true) {
    await db.rpc("device_auth_failed", { p_device: id, p_ip: clientIp(req) });
    return null;
  }
  return id;
}

async function poll(req: Request, deviceId: string, body: Record<string, unknown>) {
  const states = cleanStates(body.states);
  const info = cleanInfo(body.info);
  const deadline = Date.now() + longPollMs(info.firmware);
  let first = true;

  while (true) {
    // Se o equipamento desconectou, não marca comandos como enviados.
    if (req.signal.aborted) return json(499, { commands: [] });

    const t0 = Date.now();
    const { data, error } = await db.rpc("device_poll", {
      p_device: deviceId,
      p_states: first ? states : null,
      p_info: info,
    });
    avisarSeLento("device_poll", t0);
    if (error) throw error;
    first = false;

    const commands = Array.isArray(data) ? data : [];
    if (commands.length > 0) return json(200, { commands, server_time: new Date().toISOString() });

    // Espera barata: só pergunta se há ordem pendente (e mantém a placa "online") até a próxima consulta completa.
    while (true) {
      if (Date.now() + POLL_INTERVAL_MS >= deadline) {
        return json(200, { commands: [], server_time: new Date().toISOString() });
      }
      await sleep(POLL_INTERVAL_MS);
      if (req.signal.aborted) return json(499, { commands: [] });
      const { data: pend, error: e2 } = await db.rpc("device_pending", { p_device: deviceId });
      if (e2) throw e2;
      if (pend === true) break;
    }
  }
}

// Alerta de lentidão: aparece nos registros do Supabase (Edge Functions → Logs) com a palavra LENTO.
function avisarSeLento(nome: string, inicio: number) {
  const ms = Date.now() - inicio;
  if (ms > 1000) console.warn(`LENTO: ${nome} levou ${ms} ms`);
}

async function ack(deviceId: string, body: Record<string, unknown>) {
  const commandId = String(body.command_id ?? "");
  if (!UUID.test(commandId)) return json(400, { error: "command_id inválido" });

  const { data, error } = await db.rpc("device_ack", {
    p_device: deviceId,
    p_command: commandId,
    p_success: body.success === true,
    p_error: typeof body.error === "string" ? body.error.slice(0, 300) : null,
  });
  if (error) throw error;

  const states = cleanStates(body.states);
  if (states) {
    const { error: e2 } = await db.rpc("device_set_states", { p_device: deviceId, p_states: states });
    if (e2) console.error("estados:", e2.message);
  }
  return json(200, { ok: data === true });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "use POST" });
  const route = new URL(req.url).pathname.split("/").filter(Boolean).pop();

  try {
    // Pareamento: o equipamento novo troca o código de 8 caracteres (mostrado no app)
    // pelas próprias credenciais. Não exige credencial ainda.
    if (route === "pair") {
      let code = "";
      try { code = String((await req.json())?.code ?? ""); } catch { /* corpo inválido */ }
      if (!validPairCode(code)) return json(400, { error: "código inválido" });
      const { data, error } = await db.rpc("pair_device", { p_code: code, p_ip: clientIp(req) });
      if (error) throw error;
      const r = data as { ok: boolean; erro?: string; device_id?: string; secret?: string };
      if (!r.ok) return json(r.erro?.includes("muitas") ? 429 : 400, { error: r.erro });
      return json(200, { device_id: r.device_id, secret: r.secret });
    }

    // Força bruta: IP com muitas credenciais erradas fica bloqueado por 10 minutos.
    const { data: blocked } = await db.rpc("device_ip_blocked", { p_ip: clientIp(req) });
    if (blocked === true) return json(429, { error: "muitas tentativas, aguarde" });

    const deviceId = await authenticate(req);
    if (!deviceId) return json(401, { error: "não autorizado" });

    let body: Record<string, unknown> = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    if (route === "poll") return await poll(req, deviceId, body);
    if (route === "ack") {
      const t0 = Date.now();
      const r = await ack(deviceId, body);
      avisarSeLento("ack", t0);
      return r;
    }
    return json(404, { error: "rota não encontrada" });
  } catch (e) {
    console.error(e);
    return json(500, { error: "erro interno" });
  }
});
