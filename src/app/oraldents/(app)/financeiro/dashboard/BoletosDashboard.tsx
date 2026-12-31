"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { brl, fmtDate, daysAgoISO, todayISO } from "@/lib/utils";
import { Eye, RefreshCw } from "lucide-react";
import Pagination from "@/components/Pagination";
import Drawer from "@/components/Drawer";
import { useSort } from "@/components/useSort";
import { SelectBusca } from "@/components/SelectBusca";

type Invoice = {
  id: string; number: string; clientName: string; total: number; status: string;
  installment: string | null; dueDate: string | null; paidDate: string | null; billing: string | null; createdAt: string;
};

function Ring({ color, pct }: { color: string; pct: number }) {
  const r = 30, c = 2 * Math.PI * r;
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
      <circle cx="38" cy="38" r={r} fill="none" stroke="#EEF2F7" strokeWidth="7" />
      <circle cx="38" cy="38" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 38 38)" />
      <text x="38" y="42" textAnchor="middle" fontSize="13" fontWeight="bold" fill={color}>{pct}%</text>
    </svg>
  );
}

function Kpi({ label, count, value, color, pct }: { label: string; count: number; value: number; color: string; pct: number }) {
  return (
    <div className="card card-hover p-5 flex items-center gap-4" style={{ minHeight: 120 }}>
      <Ring color={color} pct={pct} />
      <div className="min-w-0">
        <div className="kpi-label">{label}</div>
        <div className="kpi-value !text-2xl mt-1">{count}</div>
        <div className="text-sm text-slate-500 mt-0.5">{brl(value)}</div>
      </div>
    </div>
  );
}

const STATUS_PILL: Record<string, string> = {
  Pago: "pill-success",
  Pendente: "pill-warning",
  "Aguardando pagamento": "pill-warning",
  Cancelado: "pill-neutral",
  Vencido: "pill-danger",
};

export default function BoletosDashboard({ invoices }: { invoices: Invoice[] }) {
  const router = useRouter();
  const [periodo, setPeriodo] = useState("Últimos 30 dias");
  const [parceiro, setParceiro] = useState("Todos");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<Invoice | null>(null);

  const parceiros = useMemo(
    () => [...new Set(invoices.map((i) => i.billing).filter((b): b is string => !!b))].sort(),
    [invoices]
  );
  const lastIssued = useMemo(
    () => invoices.map((i) => i.createdAt.slice(0, 10)).sort().at(-1) ?? null,
    [invoices]
  );
  const issuing = lastIssued !== null && lastIssued >= daysAgoISO(30);

  const filtered = useMemo(() => {
    let rows = invoices;
    if (parceiro !== "Todos") rows = rows.filter((i) => (i.billing ?? "") === parceiro);
    if (periodo === "Últimos 30 dias") rows = rows.filter((i) => i.createdAt.slice(0, 10) >= daysAgoISO(30));
    if (periodo === "Últimos 7 dias") rows = rows.filter((i) => i.createdAt.slice(0, 10) >= daysAgoISO(7));
    return rows;
  }, [invoices, periodo, parceiro]);

  const kpis = useMemo(() => {
    const ativos = filtered.filter((i) => i.status !== "Cancelado");
    const emitidos = ativos.filter((i) => i.createdAt.slice(0, 10) >= daysAgoISO(30));
    const recebidos = filtered.filter((i) => i.status === "Pago" && (i.paidDate || i.createdAt).slice(0, 10) >= daysAgoISO(30));
    const vencidos = filtered.filter((i) => i.status !== "Pago" && i.status !== "Cancelado" && i.dueDate && i.dueDate.slice(0, 10) < todayISO());
    const aguardando = filtered.filter((i) => (i.status === "Pendente" || i.status === "Aguardando pagamento") && !(i.dueDate && i.dueDate.slice(0, 10) < todayISO()));
    const sum = (rs: Invoice[]) => rs.reduce((s, r) => s + r.total, 0);
    const share = (n: number) => (filtered.length ? Math.round((n / filtered.length) * 100) : 0);
    return [
      { label: "Boletos emitidos (30 dias)", count: emitidos.length, value: sum(emitidos), color: "#2563EB", pct: share(emitidos.length) },
      { label: "Recebidos (30 dias)", count: recebidos.length, value: sum(recebidos), color: "#059669", pct: share(recebidos.length) },
      { label: "Vencidos em aberto", count: vencidos.length, value: sum(vencidos), color: "#DC2626", pct: share(vencidos.length) },
      { label: "Aguardando pagamento", count: aguardando.length, value: sum(aguardando), color: "#D97706", pct: share(aguardando.length) },
    ];
  }, [filtered]);

  const total = filtered.filter((i) => i.status !== "Cancelado").reduce((s, r) => s + r.total, 0);
  const perPage = 10;
  const { th, apply } = useSort(() => setPage(1));
  const pageRows = apply(filtered, (i, k) => i[k as keyof Invoice]).slice((page - 1) * perPage, page * perPage);

  return (
    <div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-sm text-slate-500">Acompanhe emissão, recebimentos e vencidos dos boletos da unidade.</p>
        <div className="flex gap-2 items-center">
          {lastIssued && <span className="text-xs text-slate-500">Última emissão: {fmtDate(lastIssued)}</span>}
          <span className={`pill ${issuing ? "pill-success" : "pill-warning"}`}>
            {issuing ? "Emitindo" : "Emissão parada"}
          </span>
        </div>
      </div>

      <div className="filter-panel grid grid-cols-1 sm:grid-cols-3 gap-3 items-end mt-5">
        <label className="field-label">Período
          <SelectBusca className="input-box mt-1.5" value={periodo} onChange={(e) => { setPeriodo(e.target.value); setPage(1); }}>
            <option>Últimos 30 dias</option><option>Últimos 7 dias</option><option>Todos</option>
          </SelectBusca>
        </label>
        <label className="field-label">Parceiro
          <SelectBusca className="input-box mt-1.5" value={parceiro} onChange={(e) => { setParceiro(e.target.value); setPage(1); }}>
            <option>Todos</option>
            {parceiros.map((p) => <option key={p}>{p}</option>)}
          </SelectBusca>
        </label>
        <button className="btn-ghost w-full" onClick={() => router.refresh()}><RefreshCw size={15} />Atualizar</button>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
        {kpis.map((k) => <Kpi key={k.label} {...k} />)}
      </div>

      <div className="table-wrap mt-6">
        <table className="data-table min-w-[720px]">
          <thead><tr>
            {th("clientName", "Cliente")}{th("installment", "Parcela")}{th("dueDate", "Vencimento")}{th("paidDate", "Pagamento")}{th("total", "Valor")}{th("billing", "Cobrança")}{th("status", "Situação")}<th>Ações</th>
          </tr></thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr><td colSpan={8} className="empty-cell">Nenhum boleto encontrado.</td></tr>
            ) : pageRows.map((i) => (
              <tr key={i.id}>
                <td>{i.clientName}</td>
                <td>{i.installment ?? "—"}</td>
                <td>{i.dueDate ? fmtDate(i.dueDate) : "—"}</td>
                <td>{i.paidDate ? fmtDate(i.paidDate) : "—"}</td>
                <td>{brl(i.total)}</td>
                <td>{i.billing ?? "—"}</td>
                <td><span className={`pill ${STATUS_PILL[i.status] ?? "pill-neutral"}`}>{i.status}</span></td>
                <td><button title="Ver detalhes" aria-label={`Ver detalhes do boleto de ${i.clientName}`} onClick={() => setDetail(i)} className="btn-icon btn-icon-sm text-blue-600"><Eye size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
        <span>{filtered.length} {filtered.length === 1 ? "boleto" : "boletos"} · 10 por página</span>
        <span className="font-semibold text-slate-900">Total {brl(total)}</span>
        <Pagination page={page} totalPages={Math.max(1, Math.ceil(filtered.length / 10))} onPage={setPage} />
      </div>

      {detail && (
        <Drawer title="Detalhes do boleto" subtitle={detail.clientName} onClose={() => setDetail(null)}>
          <dl className="space-y-3 text-sm">
            {[
              ["Cliente", detail.clientName],
              ["Número", detail.number],
              ["Parcela", detail.installment ?? "—"],
              ["Valor", brl(detail.total)],
              ["Vencimento", detail.dueDate ? fmtDate(detail.dueDate) : "—"],
              ["Pagamento", detail.paidDate ? fmtDate(detail.paidDate) : "—"],
              ["Cobrança", detail.billing ?? "—"],
              ["Situação", detail.status],
              ["Emitido em", fmtDate(detail.createdAt)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-medium text-slate-800 text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </Drawer>
      )}
    </div>
  );
}
