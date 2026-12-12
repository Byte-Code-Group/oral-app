
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import { currentMonthName, currentYear } from "@/lib/utils";
export default function BiLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [unit, setUnit] = useState("");
  const [err, setErr] = useState(""); const router = useRouter();
  const ready = u && p && unit;
  async function submit(e: React.FormEvent) { e.preventDefault();
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
      if (r.ok) router.push("/bi/dashboard"); else setErr("Usuário ou senha inválidos.");
    } catch { setErr("Falha de conexão. Verifique sua internet e tente novamente."); }
  }
  return (<div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center p-4"><div className="bg-white rounded-xl p-6 w-full max-w-md shadow-sm border border-slate-200">
    <Logo size={44} />
    <h1 className="text-blue-600 font-bold text-xl mt-3">Oraldents | B.I</h1><p className="mt-1 font-semibold">Entre para iniciar sua sessão</p>
    <form onSubmit={submit} className="mt-4">{err && <p className="text-red-600 text-sm mb-2">{err}</p>}
      <label className="text-sm block">Usuário<input className="input-box mt-1" value={u} onChange={(e) => setU(e.target.value)} /></label>
      <label className="text-sm block mt-3">Password<input type="password" className="input-box mt-1" value={p} onChange={(e) => setP(e.target.value)} /></label>
      <div className="flex gap-2 mt-3"><select className="input-box" defaultValue={currentMonthName()}>{["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((m) => <option key={m}>{m}</option>)}</select><select className="input-box" defaultValue={String(currentYear())}>{[currentYear(), currentYear() - 1, currentYear() - 2].map((y) => <option key={y}>{y}</option>)}</select></div>
      <select className="input-box mt-3" value={unit} onChange={(e) => setUnit(e.target.value)}><option value="">Selecione a unidade</option><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option><option>Todas Unidades</option></select>
      <button className="btn-primary w-full mt-5" disabled={!ready}>Entrar</button>
    </form></div></div>);
}
