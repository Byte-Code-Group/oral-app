
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function NpsLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const router = useRouter();
  async function submit(e: React.FormEvent) { e.preventDefault();
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
    if (r.ok) router.push("/nps/unidade"); else setErr("Usuário ou senha inválidos.");
  }
  return (<div className="min-h-screen bg-slate-200 flex items-center justify-center p-4"><div className="w-full max-w-md">
    <h1 className="text-center text-primary font-bold text-2xl">Oraldents - NPS</h1><p className="text-center text-primary">Net Promoter Score</p>
    <form onSubmit={submit} className="bg-white rounded p-6 mt-4 shadow"><p className="font-semibold mb-4">Entre para iniciar sua sessão:</p>
      {err && <p className="text-red-600 text-sm mb-2">{err}</p>}
      <label className="text-sm">Usuário<input className="input-box mt-1" value={u} onChange={(e) => setU(e.target.value)} required /></label>
      <label className="text-sm block mt-3">Senha<input type="password" className="input-box mt-1" value={p} onChange={(e) => setP(e.target.value)} required /></label>
      <label className="text-sm block mt-3">Módulo<select className="input-box mt-1"><option>Módulo de NPS</option></select></label>
      <label className="text-sm block mt-3">Selecione a base de dados<select className="input-box mt-1"><option>Oraldents</option></select></label>
      <button className="btn-primary w-full mt-5">Login</button>
      <p className="text-xs text-muted mt-3">Login de teste: gestao / Admin@123</p>
    </form></div></div>);
}
