"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";
import Drawer from "@/components/Drawer";
import ModuleShell from "@/components/ModuleShell";
import Pagination from "@/components/Pagination";
import { brl, todayBR } from "@/lib/utils";
import { fmtTime24 } from "@/lib/masks";
import { toast } from "@/lib/toast";
import { useSort } from "@/components/useSort";
import { SelectBusca } from "@/components/SelectBusca";

type Row = { id: string; time: string; patientName: string; professionalName: string; origin: string; specialty: string; clinicStatus: string; anamnesisStatus: string; indicationsDone: number; indicationsTotal: number; q1Status: string; indicatedFriend: string; installmentStatus: string; approvalStatus: string; q2Status: string; rescheduled: string; unit: { name: string } | null };

const DOT: Record<string, string> = { "Pendente": "#94A3B8", "Concluido": "#059669", "Faltou": "#DC2626", "Cancelado": "#0F172A", "Atraso superior ao tempo limite": "#CA8A04", "Indicação sem agendamento": "#D97706" };
const LABEL: Record<string, string> = { "Concluido": "Concluído" };
const NEXT: Record<string, string> = { "Pendente": "Concluido", "Concluido": "Pendente", "Faltou": "Pendente", "Cancelado": "Pendente" };
const COLS = [["time", "Hora"], ["patientName", "Paciente"], ["clinicStatus", "Clínica"], ["anamnesisStatus", "Anamnese"], ["indications", "Indicações"], ["q1Status", "Q1"], ["indicatedFriend", "Indicou amigo"], ["installmentStatus", "Parcelamento"], ["approvalStatus", "Aprovação"], ["q2Status", "Q2"], ["rescheduled", "Reagendado"]];
const label = (s: string) => LABEL[s] ?? s;

/** Painel de Atendimento (PdV) no padrão visual do ERP: azul com branco,
 *  detalhes no painel lateral, paginação de verdade. */
export default function PdvClient({ rows, units, periodo, title, selectedUnit }: { rows: Row[]; units: { id: string; name: string }[]; periodo: string; title: string; selectedUnit: string }) {
  const router = useRouter();
  const [detail, setDetail] = useState<Row | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 10;
  const { th, apply } = useSort(() => setPage(1));
  const pageRows = apply(rows, (r, k) => (k === "indications" ? r.indicationsDone : r[k as keyof Row])).slice((page - 1) * perPage, page * perPage);

  async function toggle(id: string, field: string, current: string) {
    const value = NEXT[current] ?? "Concluido";
    try {
      const r = await fetch("/api/pdv/status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, field, value }) });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        toast(j.error || "Não foi possível salvar a alteração. O status continua como estava — tente novamente.", "err");
        return;
      }
    } catch {
      toast("Falha de conexão ao salvar a alteração. O status continua como estava — tente novamente.", "err");
      return;
    }
    toast(`Status atualizado para ${label(value)}.`);
    router.refresh();
  }

  function Dot({ s }: { s: string }) {
    return <span className="inline-block w-3 h-3 rounded-full" style={{ background: DOT[s] ?? "#94A3B8" }} title={label(s)} aria-label={label(s)} />;
  }
  function Btn({ row, field, value, fieldLabel }: { row: Row; field: string; value: string; fieldLabel: string }) {
    return (
      <button
        className="btn-icon btn-icon-box"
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
    <>
      <ModuleShell
        headerTitle="Painel de Atendimento"
        title={title}
        headerCenter={(
          <SelectBusca
            className="input-box !w-72 max-w-full !text-slate-800"
            value={selectedUnit}
            aria-label="Unidade"
            onChange={(e) => router.push(e.target.value ? `/pdv/painel?unidade=${encodeURIComponent(e.target.value)}&periodo=${periodo}` : `/pdv/painel?periodo=${periodo}`)}
          >
            <option value="">Todas as unidades</option>
            {units.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}
          </SelectBusca>
        )}
        headerRight={(
          <span className="text-sm flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5"><User size={16} aria-hidden="true" />Gestao</span>
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="inline-flex items-center gap-1.5 hover:underline"><LogOut size={16} aria-hidden="true" />Sair</button>
            </form>
          </span>
        )}
        nav={(
          <>
            <div className="side-nav-group">Painel</div>
            <Link href="/pdv/painel" className="side-nav-item active" aria-current="page">Atendimentos do dia</Link>
            <Link href="/pdv/painel" className="side-nav-item">Todas as unidades</Link>
          </>
        )}
        footer="Oraldents · Painel de Atendimento · Versão 0.0.1"
      >
        <div className="tab-group" role="tablist" aria-label="Período">
          {["Manhã", "Tarde"].map((p) => (
            <Link key={p} href={periodHref(p)} role="tab" aria-selected={periodo === p} className={`tab-pill ${periodo === p ? "active" : ""}`}>{p}</Link>
          ))}
        </div>
          <p className="text-xs text-slate-500 mt-4 flex flex-wrap gap-x-3 gap-y-1 items-center">
            <span>Legenda:</span>
            {Object.keys(DOT).map((s) => (
              <span key={s} className="inline-flex items-center gap-1"><Dot s={s} />{label(s)}</span>
            ))}
          </p>
          {rows.length === 0 ? (
            <div className="card empty-state mt-4">Não há agendamentos para esta unidade neste período.</div>
          ) : (
            <>
              <div className="table-wrap mt-4">
                <table className="data-table min-w-[900px]">
                  <thead>
                    <tr>{COLS.map(([k, l]) => th(k, l))}</tr>
                  </thead>
                  <tbody>
                    {pageRows.map((r) => (
                      <tr key={r.id}>
                        <td className="tabular-nums">{fmtTime24(r.time)}</td>
                        <td>
                          <b className="text-slate-900">{r.patientName}</b>
                          <br /><span className="text-xs text-slate-500">{r.unit?.name} · {r.professionalName}<br />Origem: {r.origin} · {r.specialty}</span>
                        </td>
                        <td className="text-center"><Dot s={r.clinicStatus} /></td>
                        <td className="text-center"><Dot s={r.anamnesisStatus} /></td>
                        <td className="text-center">
                          <button className="btn-icon btn-icon-box !w-auto px-2.5 gap-1.5 text-sm font-medium text-slate-700" onClick={() => setDetail(r)} aria-label={`Indicações de ${r.patientName}: ${r.indicationsDone} de ${r.indicationsTotal}`}>
                            <Dot s={r.q1Status} />{r.indicationsDone}/{r.indicationsTotal}
                          </button>
                        </td>
                        <td className="text-center"><Btn row={r} field="q1Status" value={r.q1Status} fieldLabel="Q1" /></td>
                        <td className="text-center"><Btn row={r} field="indicatedFriend" value={r.indicatedFriend} fieldLabel="Indicou amigo" /></td>
                        <td className="text-center"><Btn row={r} field="installmentStatus" value={r.installmentStatus} fieldLabel="Parcelamento" /></td>
                        <td className="text-center">{r.q1Status === "Concluido" ? <Btn row={r} field="approvalStatus" value={r.approvalStatus} fieldLabel="Aprovação" /> : <Dot s={r.approvalStatus} />}</td>
                        <td className="text-center"><Btn row={r} field="q2Status" value={r.q2Status} fieldLabel="Q2" /></td>
                        <td className="text-center"><Btn row={r} field="rescheduled" value={r.rescheduled} fieldLabel="Reagendado" /></td>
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
      </ModuleShell>
      {detail && (
        <Drawer
          title="Indicações e orçamentos"
          subtitle={`${detail.patientName} · ${detail.professionalName} · ${detail.unit?.name ?? ""} · ${todayBR()}`}
          onClose={() => setDetail(null)}
          footer={<button className="btn-primary w-full" onClick={() => setDetail(null)}>Fechar</button>}
        >
          <div className="table-wrap">
            <table className="data-table min-w-[420px]">
              <thead><tr><th>Procedimento</th><th>Observação</th><th>Dente/Região</th><th>Valor</th></tr></thead>
              <tbody>
                <tr><td className="empty-cell !text-left" colSpan={3}>Nenhum procedimento indicado.</td><td>{brl(0)}</td></tr>
              </tbody>
            </table>
          </div>
          <p className="text-right font-semibold text-slate-900 mt-3">Total: {brl(0)}</p>
          <p className="text-sm text-slate-500 mt-2">Indicações concluídas: {detail.indicationsDone} de {detail.indicationsTotal}.</p>
        </Drawer>
      )}
    </>
  );
}
