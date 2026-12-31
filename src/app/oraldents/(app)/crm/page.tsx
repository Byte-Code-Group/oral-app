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
import { fmtPhone } from "@/lib/masks";

const BLOCKS = ["Dashboard", "Cadastro Leads", "Painéis"];
const LEAD_COLS = [{ key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" }, { key: "status", label: "Status" }];
const LEAD_FIELDS = [{ key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" }, { key: "interest", label: "Interesse" }, { key: "status", label: "Status" }];
const STATUSES = ["Novo", "Em atendimento", "Agendado", "Convertido", "Perdido"];

type Lead = { id: string; name: string; phone?: string; origin?: string; interest?: string; status: string; createdAt?: string };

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

/** Dashboard do CRM: funil por status, origem e interesse, dos leads reais. */
function CrmDashboard() {
  const { leads, error } = useLeads();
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
  const { leads, error, setLeads } = useLeads();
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
            : <CrudTable model="leads" columns={LEAD_COLS} createLabel="Novo Lead" fields={LEAD_FIELDS} />}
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
