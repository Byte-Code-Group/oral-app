
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function PdvLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const router = useRouter();
  async function submit(e: React.FormEvent) { e.preventDefault();
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
    if (r.ok) router.push("/pdv/painel"); else setErr("Usuário ou senha inválidos.");
  }
  return (<div className="min-h-screen bg-slate-200 flex items-center justify-center p-4"><div className="bg-white rounded p-6 w-full max-w-md shadow">
    <h1 className="text-center text-primary font-bold text-xl">Painel de VENDAS</h1><p className="text-center text-muted text-sm">Digite suas credenciais para iniciar a sessão</p>
    <form onSubmit={submit} className="mt-4">{err && <p className="text-red-600 text-sm mb-2">{err}</p>}
      <label className="text-sm block">Usuário<input className="input-box mt-1" value={u} onChange={(e) => setU(e.target.value)} required /></label>
      <label className="text-sm block mt-3">Senha<input type="password" className="input-box mt-1" value={p} onChange={(e) => setP(e.target.value)} required /></label>
      <label className="text-sm block mt-3">Selecione a base de dados<select className="input-box mt-1"><option>oraldents</option></select></label>
      <button className="btn-primary w-full mt-5">LOGIN</button>
      <p className="text-xs text-muted mt-3">Login de teste: gestao / Admin@123 · Web Dental | PdV</p>
    </form></div></div>);
}
