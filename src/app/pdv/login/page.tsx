
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
export default function PdvLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const router = useRouter();
  async function submit(e: React.FormEvent) { e.preventDefault();
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
      if (r.ok) router.push("/pdv/painel"); else setErr("Usuário ou senha inválidos.");
    } catch { setErr("Falha de conexão. Verifique sua internet e tente novamente."); }
  }
  return (<div className="min-h-screen bg-[#F4F7FC] flex items-center justify-center p-4"><div className="bg-white rounded-xl p-6 w-full max-w-md shadow-sm border border-slate-200">
    <Logo size={44} />
    <h1 className="text-center text-blue-600 font-bold text-xl mt-3">Painel de VENDAS</h1><p className="text-center text-slate-500 text-sm">Digite suas credenciais para iniciar a sessão</p>
    <form onSubmit={submit} className="mt-4">{err && <p className="text-red-600 text-sm mb-2">{err}</p>}
      <label className="text-sm block">Usuário<input className="input-box mt-1" value={u} onChange={(e) => setU(e.target.value)} required /></label>
      <label className="text-sm block mt-3">Senha<input type="password" className="input-box mt-1" value={p} onChange={(e) => setP(e.target.value)} required /></label>
      <label className="text-sm block mt-3">Selecione a base de dados<select className="input-box mt-1"><option>oraldents</option></select></label>
      <button className="btn-primary w-full mt-5">LOGIN</button>
    </form></div></div>);
}
