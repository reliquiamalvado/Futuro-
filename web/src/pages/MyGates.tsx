import { Link } from "react-router-dom";
import { CheckCircle2, Cpu, DoorClosed, Lock, Wifi, WifiOff } from "lucide-react";
import { supabase, type MyGate } from "../lib/supabase";
import { STATE_LABEL, fmtAgo, must, useLoad } from "../lib/util";
import { Alert, Badge, Card, Empty, Loading, PageHeader } from "../components/ui";

/** Lista (só leitura) dos portões a que a pessoa tem acesso. Instalar equipamento fica com o administrador. */
export default function MyGatesPage() {
  const gates = useLoad(async () => must(await supabase.rpc("my_gates")) as MyGate[]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Meus portões" subtitle="Os portões que você pode usar. Para abrir, use a tela Início." />
      {gates.loading ? <Loading /> : gates.error ? <Alert>{gates.error}</Alert> : !gates.data!.length ? (
        <Empty icon={<DoorClosed className="size-8" />} title="Nenhum portão liberado ainda">
          Quando o administrador liberar um portão para você, ele aparece aqui.
        </Empty>
      ) : (
        <div className="space-y-3">
          {gates.data!.map((g) => {
            const local = [...new Set([g.residence_name, g.org_name].filter(Boolean))].join(" · ");
            return (
              <Card key={g.gate_id} className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                    <DoorClosed className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{g.gate_name}</div>
                    {local && <div className="truncate text-sm text-slate-500">{local}</div>}
                    <div className="mt-0.5 text-xs text-slate-400">
                      {!g.device_id ? "Aguardando o administrador instalar o equipamento"
                        : g.online ? `Online · visto ${fmtAgo(g.last_seen_at)}` : `Offline · última conexão ${fmtAgo(g.last_seen_at)}`}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!g.device_id ? <Badge tone="amber"><Cpu className="size-3" /> Sem equipamento</Badge>
                    : g.online ? <Badge tone="green"><Wifi className="size-3" /> Online</Badge>
                      : <Badge tone="red"><WifiOff className="size-3" /> Offline</Badge>}
                  {g.device_id && g.state !== "desconhecido" && <Badge tone={g.state === "aberto" ? "amber" : "gray"} dot>{STATE_LABEL[g.state]}</Badge>}
                  {g.can_operate
                    ? <Badge tone="blue"><CheckCircle2 className="size-3" /> Você pode abrir</Badge>
                    : <Badge tone="gray"><Lock className="size-3" /> Só visualizar</Badge>}
                </div>
              </Card>
            );
          })}
          <p className="pt-2 text-center text-sm text-slate-500">
            Para abrir um portão, vá em <Link to="/" className="text-brand-500 underline">Início</Link>.
          </p>
        </div>
      )}
    </div>
  );
}
