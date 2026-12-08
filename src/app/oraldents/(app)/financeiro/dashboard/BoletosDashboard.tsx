"use client";
import { useMemo, useState } from "react";
import { brl } from "@/lib/utils";
import { Eye, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";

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

function Kpi({ label, count, value, color }: { label: string; count: number; value: number; color: string }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex items-center gap-4" style={{ minHeight: 120 }}>
      <Ring color={color} pct={0} />
      <div>
        <div className="text-gray-700 text-sm">{label}</div>
        <div className="text-slate-900 font-bold text-xl mt-1">{count}</div>
        <div className="text-gray-600">{brl(value)}</div>
      </div>
    </div>
  );
}

export default function BoletosDashboard({ invoices }: { invoices: Invoice[] }) {
  const [periodo, setPeriodo] = useState("Últimos 30 dias");
  const [parceiro, setParceiro] = useState("Todos");
  const [segmento, setSegmento] = useState("Todos");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let rows = invoices;
    if (parceiro !== "Todos") rows = rows.filter((i) => (i.billing ?? "") === parceiro);
    if (periodo === "Últimos 30 dias") rows = rows.filter((i) => i.createdAt >= "2025-11-07");
    return rows;
  }, [invoices, periodo, parceiro, segmento]);

  const kpis = useMemo(() => {
    const ativos = filtered.filter((i) => i.status !== "Cancelado");
    const emitidos = ativos.filter((i) => i.createdAt >= "2025-11-07");
    const recebidos = filtered.filter((i) => i.status === "Pago");
    const vencidos = filtered.filter((i) => i.status !== "Pago" && i.status !== "Cancelado" && i.dueDate && i.dueDate < "2026-12-07");
    const aguardando = filtered.filter((i) => i.status === "Pendente" || i.status === "Aguardando pagamento");
    const sum = (rs: Invoice[]) => rs.reduce((s, r) => s + r.total, 0);
    return [
      { label: "Boletos emitidos (30 dias)", count: emitidos.length, value: sum(emitidos), color: "#2563EB" },
      { label: "Recebidos (30 dias)", count: recebidos.length, value: sum(recebidos), color: "#22c55e" },
      { label: "Vencidos em aberto", count: vencidos.length, value: sum(vencidos), color: "#ef4444" },
      { label: "Aguardando pagamento", count: aguardando.length, value: sum(aguardando), color: "#f97316" },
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
        <div className="flex gap-2">
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">Emissão parada</span>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-800">Conta liberada</span>
        </div>
      </div>

      <div className="flex gap-3 flex-wrap items-end mt-5">
        <label className="text-sm">Período
          <select className="input-box !w-44 mt-1" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
            <option>Últimos 30 dias</option><option>Últimos 7 dias</option><option>Todos</option>
          </select>
        </label>
        <label className="text-sm">Parceiro
          <select className="input-box !w-40 mt-1" value={parceiro} onChange={(e) => setParceiro(e.target.value)}>
            <option>Todos</option><option>Dentalvidas</option><option>Oralvidas</option>
          </select>
        </label>
        <label className="text-sm">Segmento
          <select className="input-box !w-40 mt-1" value={segmento} onChange={(e) => setSegmento(e.target.value)}>
            <option>Todos</option><option>Clínica Geral</option><option>Ortodontia</option>
          </select>
        </label>
        <button className="btn-ghost text-sm inline-flex items-center gap-1.5" onClick={() => setPage(1)}><RefreshCw size={15} />Atualizar</button>
        <button className="btn-ghost text-sm" onClick={() => setPage(1)}>Filtros</button>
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
                <td className="px-3 py-2.5">{i.dueDate ? new Date(`${i.dueDate}T00:00:00`).toLocaleDateString("pt-BR") : "—"}</td>
                <td className="px-3 py-2.5">{i.paidDate ? new Date(`${i.paidDate}T00:00:00`).toLocaleDateString("pt-BR") : "—"}</td>
                <td className="px-3 py-2.5">{brl(i.total)}</td>
                <td className="px-3 py-2.5">{i.billing ?? "—"}</td>
                <td className="px-3 py-2.5">{i.status}</td>
                <td className="px-3 py-2.5"><button title="Ver detalhes" aria-label={`Ver detalhes do boleto de ${i.clientName}`} className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50"><Eye size={16} /></button></td>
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
      <div className="flex justify-end gap-2 mt-2">
        <button className="btn-ghost text-sm inline-flex items-center gap-1" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} />Anterior</button>
        <button className="btn-ghost text-sm inline-flex items-center gap-1" disabled={to >= filtered.length} onClick={() => setPage(page + 1)}>Próximo<ChevronRight size={15} /></button>
      </div>
    </div>
  );
}
