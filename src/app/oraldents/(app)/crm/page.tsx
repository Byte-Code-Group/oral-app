"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import CrudTable from "@/components/CrudTable";
import LoadError from "@/components/LoadError";
import { SelectBusca } from "@/components/SelectBusca";
import { toast } from "@/lib/toast";
import { fmtPhone, onlyDigits } from "@/lib/masks";
import DateInput from "@/components/DateInput";
import { fmtDate } from "@/lib/utils";

const BLOCKS = ["Dashboard", "Cadastro Leads", "Painéis"];
const LEAD_COLS = [{ key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" }, { key: "status", label: "Status" }, { key: "nextActionAt", label: "Próxima ação" }];
const LEAD_FIELDS = [{ key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" }, { key: "interest", label: "Interesse" }, { key: "status", label: "Status" }, { key: "nextActionAt", label: "Próxima ação", type: "date" as const }, { key: "notes", label: "Observações" }];
const STATUSES = ["Novo", "Em atendimento", "Agendado", "Convertido", "Perdido"];

type Lead = { id: string; name: string; phone?: string; origin?: string; interest?: string; status: string; notes?: string; convertedClientId?: string | null; nextActionAt?: string | null; createdAt?: string };

function useLeads() {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  async function load() {
    try {
      const page = async (n: number) => {
        const r = await fetch(`/api/crud/leads?take=500&page=${n}`);
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Não foi possível carregar os leads.");
        return j as { rows: Lead[]; total: number };
      };
      const first = await page(1);
      const pages = Math.min(20, Math.ceil((first.total || 0) / 500));
      const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
      setLeads([first, ...rest].flatMap((j) => j.rows || []));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha de conexão ao carregar os leads.");
    }
  }
  useEffect(() => { load(); }, []);
  return { leads, error, load, setLeads };
}

function countBy(leads: Lead[], key: "status" | "origin" | "interest") {
  const map = new Map<string, number>();
  for (const l of leads) {
    const k = String(l[key] || "Sem informação");
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/** Converte o lead em cliente de verdade: reaproveita cliente com o
 *  mesmo telefone ou cria um novo, e grava o vínculo no lead. */
async function convertLead(lead: Lead): Promise<string> {
  const digits = onlyDigits(lead.phone ?? "").slice(-11);
  let clientId = lead.convertedClientId ?? "";
  if (!clientId && digits.length >= 10) {
    const r = await fetch(`/api/crud/clients?q=${encodeURIComponent(digits)}&take=500`);
    const j = await r.json().catch(() => ({ rows: [] }));
    const found = (j.rows || []).find((c: { phone?: string }) => onlyDigits(String(c.phone ?? "")).slice(-11) === digits);
    if (found) clientId = found.id;
  }
  if (!clientId) {
    const r = await fetch("/api/crud/clients", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: lead.name, phone: lead.phone || null, origin: lead.origin || null, notes: lead.notes || null }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.row?.id) throw new Error(j.error || "Não foi possível criar o cliente.");
    clientId = j.row.id;
  }
  const r = await fetch(`/api/crud/leads?id=${lead.id}`, {
    method: "PUT", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "Convertido", convertedClientId: clientId, nextActionAt: null }),
  });
  if (!r.ok) throw new Error("Cliente criado, mas não foi possível marcar o lead como convertido.");
  return clientId;
}

function LeadActions({ lead, onChanged }: { lead: Lead; onChanged: () => void }) {
  const [nextAction, setNextAction] = useState((lead.nextActionAt ?? "").slice(0, 10));
  const [busy, setBusy] = useState(false);
  async function convert() {
    setBusy(true);
    try {
      await convertLead(lead);
      toast(`${lead.name} convertido em cliente.`);
      onChanged();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não foi possível converter o lead.", "err");
    }
    setBusy(false);
  }
  async function saveNextAction() {
    setBusy(true);
    try {
      const r = await fetch(`/api/crud/leads?id=${lead.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nextActionAt: nextAction || null }),
      });
      if (!r.ok) throw new Error("save");
      toast(nextAction ? `Retorno de ${lead.name} marcado para ${fmtDate(nextAction)}.` : `Retorno de ${lead.name} removido.`);
      onChanged();
    } catch {
      toast("Não foi possível salvar a próxima ação.", "err");
    }
    setBusy(false);
  }
  return (
    <div className="mt-2 space-y-2">
      {lead.convertedClientId || lead.status === "Convertido"
        ? <p className="text-xs text-emerald-700 font-medium">Cliente vinculado ✓</p>
        : <button className="btn-ghost w-full !min-h-9 text-small" disabled={busy} onClick={convert}>{busy ? "Convertendo..." : "Converter em cliente"}</button>}
      <div className="flex items-end gap-2">
        <label className="field-label flex-1">Próxima ação
          <DateInput wrapClassName="mt-1" value={nextAction} onChange={setNextAction} label="Próxima ação" />
        </label>
        <button className="btn-ghost !min-h-10 text-small" disabled={busy} onClick={saveNextAction}>Salvar</button>
      </div>
    </div>
  );
}

/** Dashboard do CRM: funil por status, origem e interesse, dos leads reais. */
function CrmDashboard() {
  const { leads, error, load } = useLeads();
  if (error) return <LoadError>{error}</LoadError>;
  if (!leads) return <div className="skeleton" aria-label="Carregando"><div className="skeleton-row" /><div className="skeleton-row" /></div>;
  const converted = leads.filter((l) => l.status === "Convertido").length;
  const cards = [
    { label: "Leads no total", value: leads.length },
    { label: "Novos (sem ação)", value: leads.filter((l) => l.status === "Novo").length },
    { label: "Agendados", value: leads.filter((l) => l.status === "Agendado").length },
    { label: "Convertidos", value: converted },
    { label: "Taxa de conversão", value: leads.length ? `${Math.round((converted / leads.length) * 100)}%` : "—" },
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-2xl font-bold text-slate-900">{c.value}</p>
            <p className="text-xs text-slate-500 mt-1">{c.label}</p>
          </div>
        ))}
      </div>
      <div className="card p-5">
        <h3 className="card-title mb-3">Retornos de hoje e atrasados</h3>
        {(() => {
          const today = new Date().toISOString().slice(0, 10);
          const due = leads.filter((l) => l.nextActionAt && l.nextActionAt.slice(0, 10) <= today && !["Convertido", "Perdido"].includes(l.status))
            .sort((a, b) => String(a.nextActionAt).localeCompare(String(b.nextActionAt)));
          if (due.length === 0) return <p className="text-sm text-slate-500">Nenhum retorno marcado para hoje. Marque a próxima ação no cartão do lead em Painéis.</p>;
          return (
            <ul className="divide-y divide-slate-100">
              {due.map((lead) => (
                <li key={lead.id} className="py-3 grid md:grid-cols-[1fr_320px] gap-3 items-start">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{lead.name}
                      <span className={`pill ml-2 ${lead.nextActionAt!.slice(0, 10) < today ? "pill-danger" : "pill-warning"}`}>
                        {lead.nextActionAt!.slice(0, 10) < today ? `Atrasado desde ${fmtDate(lead.nextActionAt!)}` : "Hoje"}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{[lead.phone ? fmtPhone(lead.phone) : "", lead.origin, lead.interest, lead.status].filter(Boolean).join(" · ")}</p>
                  </div>
                  <LeadActions lead={lead} onChanged={load} />
                </li>
              ))}
            </ul>
          );
        })()}
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        {([["Funil por status", "status"], ["Por origem", "origin"], ["Por interesse", "interest"]] as const).map(([title, key]) => (
          <div key={key} className="card p-5">
            <h3 className="card-title mb-3">{title}</h3>
            {countBy(leads, key).length === 0 && <p className="text-sm text-slate-500">Nenhum lead ainda.</p>}
            <ul className="space-y-2">
              {countBy(leads, key).map(([k, n]) => (
                <li key={k}>
                  <div className="flex justify-between text-sm"><span className="text-slate-700">{k}</span><strong className="text-slate-900">{n}</strong></div>
                  <div className="h-1.5 rounded-full bg-slate-100 mt-1">
                    <div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${leads.length ? Math.round((n / leads.length) * 100) : 0}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Painéis do CRM: kanban por status; trocar o status no cartão move o lead. */
function CrmPaineis() {
  const { leads, error, setLeads, load } = useLeads();
  if (error) return <LoadError>{error}</LoadError>;
  if (!leads) return <div className="skeleton" aria-label="Carregando"><div className="skeleton-row" /><div className="skeleton-row" /></div>;

  async function move(lead: Lead, status: string) {
    const before = leads;
    setLeads((ls) => (ls || []).map((l) => l.id === lead.id ? { ...l, status } : l));
    try {
      const r = await fetch(`/api/crud/leads?id=${lead.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: lead.name, phone: lead.phone || "", origin: lead.origin || "", interest: lead.interest || "", status }),
      });
      if (!r.ok) throw new Error("save");
      toast(`${lead.name} movido para ${status}.`);
    } catch {
      setLeads(before);
      toast("Não foi possível mover o lead. Tente novamente.", "err");
    }
  }

  const outros = leads.filter((l) => !STATUSES.includes(l.status));
  const cols = [...STATUSES.map((s) => ({ title: s, items: leads.filter((l) => l.status === s) })),
    ...(outros.length ? [{ title: "Outro status", items: outros }] : [])];
  return (
    <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-3 items-start">
      {cols.map((col) => (
        <div key={col.title} className="card p-3 bg-slate-50/60">
          <h3 className="text-sm font-semibold text-slate-800 px-1">{col.title} <span className="text-slate-400 font-normal">({col.items.length})</span></h3>
          <div className="space-y-2 mt-3">
            {col.items.length === 0 && <p className="text-xs text-slate-400 px-1 pb-2">Nenhum lead aqui.</p>}
            {col.items.map((lead) => (
              <div key={lead.id} className="card p-3">
                <p className="text-sm font-semibold text-slate-900">{lead.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {[lead.phone ? fmtPhone(lead.phone) : "", lead.origin, lead.interest].filter(Boolean).join(" · ")}
                </p>
                <label className="field-label mt-2">Mover para
                  <SelectBusca className="input-box mt-1" value={STATUSES.includes(lead.status) ? lead.status : ""} onChange={(e) => move(lead, e.target.value)}>
                    <option value="">Selecione...</option>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </SelectBusca>
                </label>
                <LeadActions lead={lead} onChanged={load} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CrmPage() {
  const [active, setActive] = usePageParam("sub", BLOCKS);
  return (
    <div>
      <SectionHeader title="CRM" icon={<ModuleIcon slug="crm" size={20} />} />
      {active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          {active === "Dashboard" ? <CrmDashboard />
            : active === "Painéis" ? <CrmPaineis />
            : <CrudTable model="leads" columns={LEAD_COLS} createLabel="Novo Lead" fields={LEAD_FIELDS}
                extraAction={(row) => {
                  const lead = row as unknown as Lead;
                  if (lead.convertedClientId || lead.status === "Convertido") return null;
                  return (
                    <button title="Converter em cliente" className="btn-ghost !min-h-8 text-xs px-2"
                      onClick={async () => {
                        try { await convertLead(lead); toast(`${lead.name} convertido em cliente.`); }
                        catch (e) { toast(e instanceof Error ? e.message : "Não foi possível converter o lead.", "err"); }
                      }}>
                      Converter
                    </button>
                  );
                }} />}
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function CrmPageWrapper() {
  return (
    <Suspense>
      <CrmPage />
    </Suspense>
  );
}
