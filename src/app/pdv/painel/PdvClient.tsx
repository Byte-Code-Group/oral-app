
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
type Row = { id: string; time: string; patientName: string; professionalName: string; origin: string; specialty: string; clinicStatus: string; anamnesisStatus: string; indicationsDone: number; indicationsTotal: number; q1Status: string; indicatedFriend: string; installmentStatus: string; approvalStatus: string; q2Status: string; rescheduled: string; unit: { name: string } | null };
const DOT: Record<string, string> = { "Pendente": "#9ca3af", "Concluido": "#16a34a", "Faltou": "#dc2626", "Cancelado": "#111827", "Atraso superior ao tempo limite": "#eab308", "Indicação sem agendamento": "#f97316" };
const NEXT: Record<string, string> = { "Pendente": "Concluido", "Concluido": "Pendente", "Faltou": "Pendente", "Cancelado": "Pendente" };
export default function PdvClient({ rows, units, periodo, title, selectedUnit }: { rows: Row[]; units: { id: string; name: string }[]; periodo: string; title: string; selectedUnit: string }) {
  const router = useRouter();
  const [modal, setModal] = useState<Row | null>(null);
  const [control, setControl] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function toggle(id: string, field: string, current: string) {
    const value = NEXT[current] ?? "Concluido";
    setError(null);
    try {
      const r = await fetch("/api/pdv/status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, field, value }) });
      if (!r.ok) throw new Error("status");
    } catch {
      setError("Não foi possível salvar a alteração. O status continua como estava — tente novamente.");
      return;
    }
    router.refresh();
  }
  function Dot({ s }: { s: string }) { return <span className="inline-block w-3 h-3 rounded-full" style={{ background: DOT[s] ?? "#9ca3af" }} title={s} />; }
  function Btn({ row, field, value }: { row: Row; field: string; value: string }) {
    return <button className="w-8 h-8 border rounded flex items-center justify-center bg-white" onClick={() => toggle(row.id, field, value)} title={`${field}: ${value} — clique para alternar`}><Dot s={value} /></button>;
  }
  return (
    <div className="min-h-screen bg-slate-200">
      <header className="bg-white px-4 py-3 flex flex-wrap gap-3 items-center justify-between shadow"><span className="font-bold text-blue-600">Painel de Vendas</span>
        <select className="input-box !w-72" value={selectedUnit} onChange={(e) => router.push(e.target.value ? `/pdv/painel?unidade=${encodeURIComponent(e.target.value)}&periodo=${periodo}` : "/pdv/painel")}>
          <option value="">Todas as unidades</option>{units.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}
        </select>
        <span className="text-sm">Gestao · <a href="/pdv/login" className="text-blue-600 underline">Sair do sistema</a> · <button onClick={() => setControl(!control)} aria-label="Controle">⚙</button></span>
      </header>
      <div className="flex">
        <aside className="w-56 bg-gray-800 text-white min-h-screen p-4 text-sm shrink-0"><div className="text-xs uppercase opacity-60">MENU</div>
          <details open><summary className="cursor-pointer py-1">Painel</summary><div className="pl-3"><a href="/pdv/painel" className="block py-0.5">Todas as Unidades</a><a href="/pdv/painel" className="block py-0.5">Unidades Selecionadas</a></div></details>
          <details><summary className="cursor-pointer py-1">DashBoard</summary><div className="pl-3"><a href="/pdv/painel" className="block py-0.5">Todas as Unidades</a><a href="/pdv/painel" className="block py-0.5">Unidades Selecionadas</a></div></details>
        </aside>
        <main className="flex-1 p-4">
          {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">{error}</p>}
          <h1 className="text-xl">{title}</h1>
          <div className="flex gap-2 mt-3"><button onClick={() => router.push(`/pdv/painel?periodo=Manhã${selectedUnit ? `&unidade=${encodeURIComponent(selectedUnit)}` : ""}`)} className={periodo === "Manhã" ? "bg-blue-600 text-white px-4 py-1.5 rounded" : "bg-white px-4 py-1.5 rounded border"}>Manhã</button><button onClick={() => router.push(`/pdv/painel?periodo=Tarde${selectedUnit ? `&unidade=${encodeURIComponent(selectedUnit)}` : ""}`)} className={periodo === "Tarde" ? "bg-blue-600 text-white px-4 py-1.5 rounded" : "bg-white px-4 py-1.5 rounded border"}>Tarde</button></div>
          <p className="text-xs text-slate-500 mt-2">Legenda: <span className="text-gray-500">● Pendente</span> <span className="text-green-600">● Concluido</span> <span className="text-red-600">● Faltou</span> <span>● Cancelado</span> <span className="text-yellow-600">● Atraso superior ao tempo limite</span> <span className="text-orange-500">● Indicação sem agendamento</span></p>
          {rows.length === 0 ? <p className="bg-white rounded p-6 mt-4 text-slate-500">Não há agendamentos para esta unidade!</p> : (
          <div className="overflow-x-auto bg-white rounded mt-3"><table className="w-full text-sm"><thead><tr className="bg-blue-600 text-white"><th className="p-2 text-left">Hora</th><th className="p-2 text-left">Paciente</th><th className="p-2">Clínica</th><th className="p-2">Anamnese</th><th className="p-2">Indicações</th><th className="p-2">Q1</th><th className="p-2">Indicou Amigo</th><th className="p-2">Parcelamento</th><th className="p-2">Aprovação</th><th className="p-2">Q2</th><th className="p-2">Reagendado</th></tr></thead>
          <tbody>{rows.map((r) => (<tr key={r.id} className="border-b"><td className="p-2">{r.time}</td>
            <td className="p-2"><b>{r.patientName}</b><br /><span className="text-xs text-slate-500">{r.unit?.name} · {r.professionalName}<br />Origem: {r.origin} · {r.specialty}</span></td>
            <td className="p-2 text-center"><Dot s={r.clinicStatus} /></td><td className="p-2 text-center"><Dot s={r.anamnesisStatus} /></td>
            <td className="p-2 text-center"><button className="border rounded px-2 py-1 bg-white" onClick={() => setModal(r)}><Dot s={r.q1Status} /> {r.indicationsDone}/{r.indicationsTotal}</button></td>
            <td className="p-2 text-center"><Btn row={r} field="q1Status" value={r.q1Status} /></td>
            <td className="p-2 text-center"><Btn row={r} field="indicatedFriend" value={r.indicatedFriend} /></td>
            <td className="p-2 text-center"><Btn row={r} field="installmentStatus" value={r.installmentStatus} /></td>
            <td className="p-2 text-center">{r.q1Status === "Concluido" ? <Btn row={r} field="approvalStatus" value={r.approvalStatus} /> : <Dot s={r.approvalStatus} />}</td>
            <td className="p-2 text-center"><Btn row={r} field="q2Status" value={r.q2Status} /></td>
            <td className="p-2 text-center"><Btn row={r} field="rescheduled" value={r.rescheduled} /></td>
          </tr>))}</tbody></table>
          <div className="flex justify-between p-3 text-sm text-slate-500"><span>Página 1/1 - Registros Encontrados: {rows.length}</span><span><button className="btn-ghost">Anterior</button> 1 <button className="btn-ghost">Próximo</button></span></div></div>)}
        </main>
        {control && (<aside className="w-72 bg-gray-800 text-white p-4 text-sm"><h3 className="font-semibold">Recent Activity</h3><p className="text-xs opacity-80 mt-2">Langdon&apos;s Birthday — Will be 23 on April 24th</p><h3 className="font-semibold mt-4">Tasks Progress</h3><p className="text-xs mt-1">Custom Template Design 70%</p><div className="bg-gray-600 h-2 rounded mt-1"><div className="bg-red-500 h-2 rounded" style={{ width: "70%" }} /></div><h3 className="font-semibold mt-4">General Settings</h3><label className="text-xs flex gap-2 mt-2"><input type="checkbox" defaultChecked /> Report panel usage</label><p className="text-xs opacity-70 mt-1">Some information about this general settings option</p></aside>)}
      </div>
      <footer className="text-xs text-slate-500 flex justify-between px-4 py-2"><span>Web Dental | PdV Painel de Vendas</span><span>Versão 0.0.1</span></footer>
      {modal && (<div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50"><div className="bg-white rounded p-6 w-full max-w-lg"><div className="flex justify-between"><h2 className="font-bold">INDICAÇÕES E ORÇAMENTOS</h2><button onClick={() => setModal(null)}>×</button></div><p className="text-sm text-slate-500 mt-1">{modal.professionalName} - {modal.unit?.name} - {todayBR()}</p>
        <table className="w-full text-sm mt-4"><thead className="table-head"><tr><th>Procedimento</th><th>Observação</th><th>Dente/Região</th><th>Valor</th></tr></thead><tbody><tr><td className="px-3 py-2">Nenhum procedimento!</td><td className="px-3 py-2">—</td><td className="px-3 py-2">—</td><td className="px-3 py-2">R$ 0,00</td></tr></tbody></table>
        <p className="text-right font-semibold mt-2">Total: R$ 0,00</p><button className="btn-primary mt-4" onClick={() => setModal(null)}>Fechar</button></div></div>)}
    </div>
  );
}
function todayBR() { return new Date().toLocaleDateString("pt-BR"); }
