// Regras puras da API dos equipamentos (sem banco), para poder testar.

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATES = new Set(["aberto", "fechado", "movendo", "desconhecido"]);

/** Estados por canal ("1".."16"); ignora o que não for válido. */
export function cleanStates(raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const ch = Number(k);
    if (Number.isInteger(ch) && ch >= 1 && ch <= 16 && typeof v === "string" && STATES.has(v)) out[String(ch)] = v;
  }
  return Object.keys(out).length ? out : null;
}

export function cleanInfo(raw: unknown): Record<string, string | number> {
  const out: Record<string, string | number> = {};
  if (!raw || typeof raw !== "object") return out;
  const r = raw as Record<string, unknown>;
  if (typeof r.firmware === "string") out.firmware = r.firmware.slice(0, 40);
  if (typeof r.ip === "string") out.ip = r.ip.slice(0, 45);
  if (typeof r.rssi === "number" && Number.isFinite(r.rssi)) out.rssi = Math.round(r.rssi);
  return out;
}

/** Credenciais do equipamento: id (uuid) e segredo de 48 hex, ou null se o formato não bate. */
export function parseCredentials(deviceId: string | null, authorization: string | null) {
  const id = deviceId ?? "";
  const auth = authorization ?? "";
  const secret = auth.startsWith("Device ") ? auth.slice(7).trim() : "";
  return UUID.test(id) && /^[0-9a-f]{48}$/.test(secret) ? { id, secret } : null;
}

/** Código de pareamento: 8 letras/números. */
export const validPairCode = (code: string) => /^[A-Za-z0-9]{8}$/.test(code);

/**
 * Quanto tempo segurar a pergunta "tem ordem pra mim?".
 * Firmware 2.2.0+ espera até 60 s pela resposta: seguramos 50 s (menos da metade das chamadas no mês).
 * Firmware antigo desiste em 30 s: continua com 20 s.
 */
export function longPollMs(firmware: unknown): number {
  const m = typeof firmware === "string" ? /^(\d+)\.(\d+)/.exec(firmware) : null;
  const novo = !!m && (Number(m[1]) > 2 || (Number(m[1]) === 2 && Number(m[2]) >= 2));
  return novo ? 50_000 : 20_000;
}
