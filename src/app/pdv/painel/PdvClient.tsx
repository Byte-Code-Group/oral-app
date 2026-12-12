"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LogOut, User } from "lucide-react";
import Drawer from "@/components/Drawer";
import Pagination from "@/components/Pagination";
import { brl, todayBR } from "@/lib/utils";

type Row = { id: string; time: string; patientName: string; professionalName: string; origin: string; specialty: string; clinicStatus: string; anamnesisStatus: string; indicationsDone: number; indicationsTotal: number; q1Status: string; indicatedFriend: string; installmentStatus: string; approvalStatus: string; q2Status: string; rescheduled: string; unit: { name: string } | null };

const DOT: Record<string, string> = { "Pendente": "#9ca3af", "Concluido": "#16a34a", "Faltou": "#dc2626", "Cancelado": "#111827", "Atraso superior ao tempo limite": "#eab308", "Indicação sem agendamento": "#f97316" };
const LABEL: Record<string, string> = { "Concluido": "Concluído" };
const NEXT: Record<string, string> = { "Pendente": "Concluido", "Concluido": "Pendente", "Faltou": "Pendente", "Cancelado": "Pendente" };
const label = (s: string) => LABEL[s] ?? s;

/** Painel de Atendimento (PdV) no padrão visual do ERP: azul com branco,
 *  detalhes no painel lateral, paginação de verdade. */
export default function PdvClient({ rows, units, periodo, title, selectedUnit }: { rows: Row[]; units: { id: string; name: string }[]; periodo: string; title: string; selectedUnit: string }) {
  const router = useRouter();
  const [detail, setDetail] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 10;
  const pageRows = rows.slice((page - 1) * perPage, page * perPage);

  async function toggle(id: string, field: string, current: string) {
    const value = NEXT[current] ?? "Concluido";
    setError(null);
    try {
      const r = await fetch("/api/pdv/status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, field, value }) });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setError(j.error || "Não foi possível salvar a alteração. O status continua como estava — tente novamente.");
        return;
      }
    } catch {
      setError("Falha de conexão ao salvar a alteração. O status continua como estava — tente novamente.");
      return;
    }
    setNotice(`Status atualizado para ${label(value)}.`);
    window.setTimeout(() => setNotice(null), 3500);
    router.refresh();
  }

  function Dot({ s }: { s: string }) {
    return <span className="inline-block w-3 h-3 rounded-full" style={{ background: DOT[s] ?? "#9ca3af" }} title={label(s)} aria-label={label(s)} />;
  }
  function Btn({ row, field, value, fieldLabel }: { row: Row; field: string; value: string; fieldLabel: string }) {
    return (
      <button
        className="w-8 h-8 border border-slate-200 rounded-lg inline-flex items-center justify-center bg-white hover:border-blue-300"
        onClick={() => toggle(row.id, field, value)}
        title={`${fieldLabel}: ${label(value)} — clique para alternar`}
        aria-label={`${fieldLabel} de ${row.patientName}: ${label(value)}. Clique para alternar.`}
      >
        <Dot s={value} />
      </button>
    );
  }

  const periodHref = (p: string) => `/pdv/painel?periodo=${p}${selectedUnit ? `&unidade=${encodeURIComponent(selectedUnit)}` : ""}`;

  return (
    <div className="min-h-screen bg-bgsoft">
      <header className="bg-gradient-to-r from-blue-800 via-blue-600 to-sky-500 text-white px-4 sm:px-6 py-3 flex flex-wrap gap-3 items-center justify-between">
        <span className="font-semibold">Painel de Atendimento</span>
        <select
          className="input-box !w-72 max-w-full !text-slate-800"
          value={selectedUnit}
          aria-label="Unidade"
          onChange={(e) => router.push(e.target.value ? `/pdv/painel?unidade=${encodeURIComponent(e.target.value)}&periodo=${periodo}` : `/pdv/painel?periodo=${periodo}`)}
        >
          <option value="">Todas as unidades</option>
          {units.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}
        </select>
        <span className="text-sm flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5"><User size={15} />Gestao</span>
          <form action="/api/auth/logout" method="post">
            <button type="submit" className="inline-flex items-center gap-1.5 hover:underline"><LogOut size={15} />Sair</button>
          </form>
        </span>
      </header>
      <div className="flex flex-col lg:flex-row">
        <aside className="lg:w-56 lg:min-h-screen bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 p-4 text-sm shrink-0">
          <Link href="/oraldents" className="inline-flex items-center gap-1.5 text-blue-600 hover:underline">
            <ArrowLeft size={15} />Voltar ao ERP
          </Link>
          <div className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold mt-4">Painel</div>
          <Link href="/pdv/painel" className="block py-1.5 px-2 -mx-2 rounded-lg bg-blue-50 text-blue-700 font-semibold">Atendimentos do dia</Link>
          <Link href="/pdv/painel" className="block py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:bg-slate-50 hover:text-blue-600">Todas as unidades</Link>
        </aside>
        <main className="flex-1 min-w-0 p-4 sm:p-6">
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">{error}</p>}
          {notice && <p role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2 mb-3">{notice}</p>}
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          <div className="flex gap-2 mt-3">
            {["Manhã", "Tarde"].map((p) => (
              <Link key={p} href={periodHref(p)} className={periodo === p ? "bg-blue-600 text-white px-4 py-1.5 rounded-full text-sm font-semibold" : "bg-white px-4 py-1.5 rounded-full border border-slate-200 text-sm text-slate-600 hover:border-blue-300 hover:text-blue-600"}>{p}</Link>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-3 flex flex-wrap gap-x-3 gap-y-1">
            <span>Legenda:</span>
            {Object.keys(DOT).map((s) => (
              <span key={s} className="inline-flex items-center gap-1"><Dot s={s} />{label(s)}</span>
            ))}
          </p>
          {rows.length === 0 ? (
            <p className="card p-6 mt-4 text-slate-500">Não há agendamentos para esta unidade neste período.</p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white mt-3">
                <table className="w-full text-sm min-w-[900px]">
                  <thead className="table-head">
                    <tr><th>Hora</th><th>Paciente</th><th>Clínica</th><th>Anamnese</th><th>Indicações</th><th>Q1</th><th>Indicou amigo</th><th>Parcelamento</th><th>Aprovação</th><th>Q2</th><th>Reagendado</th></tr>
                  </thead>
                  <tbody>
                    {pageRows.map((r) => (
                      <tr key={r.id} className="table-row border-b border-slate-100 last:border-0">
                        <td className="px-3 py-2.5">{r.time}</td>
                        <td className="px-3 py-2.5">
                          <b className="text-slate-900">{r.patientName}</b>
                          <br /><span className="text-xs text-slate-500">{r.unit?.name} · {r.professionalName}<br />Origem: {r.origin} · {r.specialty}</span>
                        </td>
                        <td className="px-3 py-2.5 text-center"><Dot s={r.clinicStatus} /></td>
                        <td className="px-3 py-2.5 text-center"><Dot s={r.anamnesisStatus} /></td>
                        <td className="px-3 py-2.5 text-center">
                          <button className="border border-slate-200 rounded-lg px-2 py-1 bg-white inline-flex items-center gap-1.5 hover:border-blue-300" onClick={() => setDetail(r)} aria-label={`Indicações de ${r.patientName}: ${r.indicationsDone} de ${r.indicationsTotal}`}>
                            <Dot s={r.q1Status} />{r.indicationsDone}/{r.indicationsTotal}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 text-center"><Btn row={r} field="q1Status" value={r.q1Status} fieldLabel="Q1" /></td>
                        <td className="px-3 py-2.5 text-center"><Btn row={r} field="indicatedFriend" value={r.indicatedFriend} fieldLabel="Indicou amigo" /></td>
                        <td className="px-3 py-2.5 text-center"><Btn row={r} field="installmentStatus" value={r.installmentStatus} fieldLabel="Parcelamento" /></td>
                        <td className="px-3 py-2.5 text-center">{r.q1Status === "Concluido" ? <Btn row={r} field="approvalStatus" value={r.approvalStatus} fieldLabel="Aprovação" /> : <Dot s={r.approvalStatus} />}</td>
                        <td className="px-3 py-2.5 text-center"><Btn row={r} field="q2Status" value={r.q2Status} fieldLabel="Q2" /></td>
                        <td className="px-3 py-2.5 text-center"><Btn row={r} field="rescheduled" value={r.rescheduled} fieldLabel="Reagendado" /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
                <span>{rows.length} {rows.length === 1 ? "registro" : "registros"} · 10 por página</span>
                <Pagination page={page} totalPages={Math.max(1, Math.ceil(rows.length / perPage))} onPage={setPage} />
              </div>
            </>
          )}
          <footer className="text-xs text-slate-500 flex justify-between mt-8">
            <span>Oraldents · Painel de Atendimento</span><span>Versão 0.0.1</span>
          </footer>
        </main>
      </div>
      {detail && (
        <Drawer
          title="Indicações e orçamentos"
          subtitle={`${detail.patientName} · ${detail.professionalName} · ${detail.unit?.name ?? ""} · ${todayBR()}`}
          onClose={() => setDetail(null)}
          footer={<button className="btn-primary w-full" onClick={() => setDetail(null)}>Fechar</button>}
        >
          <div className="overflow-x-auto rounded-2xl border border-slate-200/80">
            <table className="w-full text-sm min-w-[420px]">
              <thead className="table-head"><tr><th>Procedimento</th><th>Observação</th><th>Dente/Região</th><th>Valor</th></tr></thead>
              <tbody>
                <tr><td className="px-3 py-2.5 text-slate-500" colSpan={3}>Nenhum procedimento indicado.</td><td className="px-3 py-2.5">{brl(0)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="text-right font-semibold text-slate-900 mt-3">Total: {brl(0)}</p>
          <p className="text-sm text-slate-500 mt-2">Indicações concluídas: {detail.indicationsDone} de {detail.indicationsTotal}.</p>
        </Drawer>
      )}
    </div>
  );
}
