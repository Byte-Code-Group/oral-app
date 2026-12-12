"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";

export default function NpsLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) { e.preventDefault(); setErr(""); setLoading(true);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
      if (r.ok) { router.push("/nps/unidade"); return; }
      setErr("Usuário ou senha inválidos.");
    } catch { setErr("Falha de conexão. Verifique sua internet e tente novamente."); }
    setLoading(false);
  }
  return (
    <AuthShell title="Oraldents · NPS" subtitle="Net Promoter Score — entre para iniciar sua sessão.">
      <form onSubmit={submit} className="mt-8 space-y-5">
        {err && <p role="alert" className="alert alert-error">{err}</p>}
        <label className="field-label">Usuário
          <input className="input-box auth-input mt-1.5" value={u} onChange={(e) => setU(e.target.value)} required autoComplete="username" />
        </label>
        <label className="field-label">Senha
          <input type="password" className="input-box auth-input mt-1.5" value={p} onChange={(e) => setP(e.target.value)} required autoComplete="current-password" />
        </label>
        <label className="field-label">Módulo
          <select className="input-box auth-input mt-1.5"><option>Módulo de NPS</option></select>
        </label>
        <label className="field-label">Selecione a base de dados
          <select className="input-box auth-input mt-1.5"><option>Oraldents</option></select>
        </label>
        <button disabled={loading} className="btn-primary auth-submit">{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}
