
"use client";
import { useState } from "react";
type Prof = { id: string; name: string; cro: string; chair: string | null };
type Appt = { id: string; time: string; status: string; procedureName: string | null; client: { name: string } | null; professional: { name: string } | null };
const HOURS: string[] = [];
for (let h = 8; h < 20; h++) { HOURS.push(`${String(h).padStart(2, "0")}:00`); HOURS.push(`${String(h).padStart(2, "0")}:30`); }
const STATUS_COLOR: Record<string, string> = { "Agendado": "#f97316", "Atendido": "#16a34a", "Confirmado": "#166534", "Falta": "#dc2626", "Remarcado": "#eab308", "Retorno": "#991b1b" };
export default function AgendaClient({ professionals, appointments, clients, legend, unitName }: { professionals: Prof[]; appointments: Appt[]; clients: { id: string; name: string }[]; legend: [string, string][]; unitName: string }) {
  const [month, setMonth] = useState("dezembro 2026");
  const [showForm, setShowForm] = useState<string | null>(null);
  const [selected, setSelected] = useState<Appt | null>(null);
  const [clientId, setClientId] = useState(clients[0]?.id ?? "");
  const [profId, setProfId] = useState(professionals[0]?.id ?? "");
  const [status, setStatus] = useState("Agendado");
  async function create() {
    if (!showForm) return;
    await fetch("/api/crud/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: "2026-12-07T00:00:00", time: showForm, clientId, professionalId: profId, specialty: "Clínica Geral", procedureName: "Avaliação Clínica", durationMin: 30, status }) });
    alert("Agendamento criado."); setShowForm(null); location.reload();
  }
  async function changeStatus(id: string, s: string) {
    await fetch(`/api/crud/appointments?id=${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: s }) });
    location.reload();
  }
  return (
    <div>
      <div className="flex gap-2 flex-wrap mt-4 items-center">
        <span className="text-sm">Unidade: <b>{unitName}</b></span>
        <select className="input-box !w-56"><option>Profissionais: Todos</option>{professionals.map((p) => <option key={p.id}>{p.name}</option>)}</select>
        <select className="input-box !w-44"><option>Especialidade: Todas</option><option>Clínica Geral</option><option>Ortodontia</option><option>Implantodontia</option><option>Prótese</option></select>
        <select className="input-box !w-32"><option>Intervalo: 15 min</option><option>30 min</option></select>
        <button onClick={() => setMonth("novembro 2026")}>‹</button><span className="font-semibold">{month}</span><button onClick={() => setMonth("janeiro 2027")}>›</button>
        <button className="btn-ghost" onClick={() => setMonth("dezembro 2026")}>HOJE</button>
        <button className="btn-green" onClick={() => location.reload()}>Atualizar agenda</button>
        <button className="btn-ghost">Próximos</button>
      </div>
      <div className="overflow-x-auto mt-4">
        <table className="w-full text-sm border"><thead><tr><th className="p-2 text-left">Hora</th>{professionals.map((p) => <th key={p.id} className="p-2 text-left">{p.chair ?? "Consultório"} / CRO {p.cro}<br /><span className="text-muted font-normal">{p.name}</span></th>)}</tr></thead>
        <tbody>{HOURS.map((h) => (<tr key={h} className="border-t"><td className="p-2 font-semibold">{h}</td>{professionals.map((p) => {
          const ap = appointments.find((a) => a.time === h && a.professional?.name === p.name);
          return (<td key={p.id} className="p-1">{ap ? (<button className="w-full text-left rounded p-1 text-white text-xs" style={{ background: STATUS_COLOR[ap.status] ?? "#6A1B6E" }} onClick={() => setSelected(ap)}>{ap.client?.name ?? "Cliente"} — {ap.procedureName ?? ""} ({ap.status})</button>) : (<button className="w-full text-left rounded p-2 text-muted hover:bg-gray-100 text-xs" onClick={() => setShowForm(h)}>+ Agendar {h}</button>)}</td>);
        })}</tr>))}</tbody></table>
      </div>
      {showForm && (<div className="card p-4 mt-4"><h3 className="text-primary">Novo agendamento — {showForm}</h3><div className="flex gap-2 flex-wrap mt-2"><select className="input-box !w-64" value={clientId} onChange={(e) => setClientId(e.target.value)}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><select className="input-box !w-64" value={profId} onChange={(e) => setProfId(e.target.value)}>{professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><select className="input-box !w-40" value={status} onChange={(e) => setStatus(e.target.value)}>{["Agendado","Confirmado","Atendido","Falta","Remarcado","Retorno"].map((s) => <option key={s}>{s}</option>)}</select><button className="btn-green" onClick={create}>Salvar agendamento</button><button className="btn-ghost" onClick={() => setShowForm(null)}>Cancelar</button></div></div>)}
      {selected && (<div className="card p-4 mt-4"><h3 className="text-primary">Agendamento — {selected.client?.name} às {selected.time} ({selected.status})</h3><div className="flex gap-2 flex-wrap mt-2">{["Confirmado","Atendido","Remarcado","Falta"].map((s) => <button key={s} className="btn-primary text-sm" onClick={() => changeStatus(selected.id, s)}>{s === "Falta" ? "Marcar falta" : s}</button>)}<button className="btn-ghost" onClick={() => setSelected(null)}>Fechar</button></div></div>)}
      <div className="flex flex-wrap gap-3 mt-6 text-xs">{legend.map(([n, c]) => (<span key={n} className="flex items-center gap-1"><span className="w-3 h-3 rounded-full inline-block" style={{ background: c }} />{n}</span>))}</div>
    </div>
  );
}
