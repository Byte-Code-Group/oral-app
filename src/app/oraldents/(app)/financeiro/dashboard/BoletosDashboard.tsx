"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { brl, fmtDate, daysAgoISO, todayISO } from "@/lib/utils";
import { Eye, RefreshCw } from "lucide-react";
import Pagination from "@/components/Pagination";
import Drawer from "@/components/Drawer";

type Invoice = {
  id: string; number: string; clientName: string; total: number; status: string;
  installment: string | null; dueDate: string | null; paidDate: string | null; billing: string | null; createdAt: string;
};

function Ring({ color, pct }: { color: string; pct: number }) {
  const r = 30, c = 2 * Math.PI * r;
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
      <circle cx="38" cy="38" r={r} fill="none" stroke="#E5E5E5" strokeWidth="7" />
      <circle cx="38" cy="38" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 38 38)" />
      <text x="38" y="42" textAnchor="middle" fontSize="13" fontWeight="bold" fill={color}>{pct}%</text>
    </svg>
  );
}

function Kpi({ label, count, value, color, pct }: { label: string; count: number; value: number; color: string; pct: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex items-center gap-4" style={{ minHeight: 120 }}>
      <Ring color={color} pct={pct} />
      <div>
        <div className="text-gray-700 text-sm">{label}</div>
        <div className="text-slate-900 font-bold text-xl mt-1">{count}</div>
        <div className="text-gray-600">{brl(value)}</div>
      </div>
    </div>
  );
}

const STATUS_PILL: Record<string, string> = {
  Pago: "bg-emerald-100 text-emerald-700",
  Pendente: "bg-amber-100 text-amber-800",
  "Aguardando pagamento": "bg-amber-100 text-amber-800",
  Cancelado: "bg-slate-200 text-slate-600",
  Vencido: "bg-red-100 text-red-700",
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
    const recebidos = filtered.filter((i) => i.status === "Pago");
    const vencidos = filtered.filter((i) => i.status !== "Pago" && i.status !== "Cancelado" && i.dueDate && i.dueDate.slice(0, 10) < todayISO());
    const aguardando = filtered.filter((i) => i.status === "Pendente" || i.status === "Aguardando pagamento");
    const sum = (rs: Invoice[]) => rs.reduce((s, r) => s + r.total, 0);
    const share = (n: number) => (filtered.length ? Math.round((n / filtered.length) * 100) : 0);
    return [
      { label: "Boletos emitidos (30 dias)", count: emitidos.length, value: sum(emitidos), color: "#2563EB", pct: share(emitidos.length) },
      { label: "Recebidos (30 dias)", count: recebidos.length, value: sum(recebidos), color: "#22c55e", pct: share(recebidos.length) },
      { label: "Vencidos em aberto", count: vencidos.length, value: sum(vencidos), color: "#ef4444", pct: share(vencidos.length) },
      { label: "Aguardando pagamento", count: aguardando.length, value: sum(aguardando), color: "#f97316", pct: share(aguardando.length) },
    ];
  }, [filtered]);

  const total = filtered.reduce((s, r) => s + r.total, 0);
  const perPage = 10;
  const pageRows = filtered.slice((page - 1) * perPage, page * perPage);
  const from = filtered.length === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(filtered.length, page * perPage);

  return (
    <div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex gap-2">
          <span className="pb-2 border-b-2 font-semibold" style={{ borderColor: "#2563EB", color: "#2563EB" }}>Boletos</span>
        </div>
        <div className="flex gap-2 items-center">
          {lastIssued && <span className="text-xs text-slate-500">Última emissão: {fmtDate(lastIssued)}</span>}
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${issuing ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
            {issuing ? "Emitindo" : "Emissão parada"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end mt-5">
        <label className="text-sm">Período
          <select className="input-box w-full mt-1" value={periodo} onChange={(e) => { setPeriodo(e.target.value); setPage(1); }}>
            <option>Últimos 30 dias</option><option>Últimos 7 dias</option><option>Todos</option>
          </select>
        </label>
        <label className="text-sm">Parceiro
          <select className="input-box w-full mt-1" value={parceiro} onChange={(e) => { setParceiro(e.target.value); setPage(1); }}>
            <option>Todos</option>
            {parceiros.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <button className="btn-ghost text-sm inline-flex items-center justify-center gap-1.5 w-full" onClick={() => router.refresh()}><RefreshCw size={15} />Atualizar</button>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4 mt-6">
        {kpis.map((k) => <Kpi key={k.label} {...k} />)}
      </div>

      <div className="overflow-x-auto mt-6">
        <table className="w-full text-sm">
          <thead className="table-head"><tr>
            <th>Cliente</th><th>Parcela</th><th>Vencimento</th><th>Pagamento</th><th>Valor</th><th>Cobrança</th><th>Situação</th><th>Ações</th>
          </tr></thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-500">Nenhum boleto encontrado.</td></tr>
            ) : pageRows.map((i) => (
              <tr key={i.id} className="border-b">
                <td className="px-3 py-2.5">{i.clientName}</td>
                <td className="px-3 py-2.5">{i.installment ?? "—"}</td>
                <td className="px-3 py-2.5">{i.dueDate ? fmtDate(i.dueDate) : "—"}</td>
                <td className="px-3 py-2.5">{i.paidDate ? fmtDate(i.paidDate) : "—"}</td>
                <td className="px-3 py-2.5">{brl(i.total)}</td>
                <td className="px-3 py-2.5">{i.billing ?? "—"}</td>
                <td className="px-3 py-2.5"><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_PILL[i.status] ?? "bg-slate-100 text-slate-700"}`}>{i.status}</span></td>
                <td className="px-3 py-2.5"><button title="Ver detalhes" aria-label={`Ver detalhes do boleto de ${i.clientName}`} onClick={() => setDetail(i)} className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"><Eye size={16} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-between items-center mt-4 flex-wrap gap-3">
        <span className="text-sm text-slate-500">Itens por página 10</span>
        <span className="text-sm text-slate-500">Itens {from}-{to} de {filtered.length} itens</span>
        <span className="font-bold text-slate-900">Total {brl(total)}</span>
      </div>
      <div className="flex justify-end mt-2">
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
