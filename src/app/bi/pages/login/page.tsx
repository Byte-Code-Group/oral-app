"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { currentMonthName, currentYear } from "@/lib/utils";

export default function BiLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [unit, setUnit] = useState("");
  const [err, setErr] = useState(""); const [loading, setLoading] = useState(false);
  const router = useRouter();
  const ready = u && p && unit;
  async function submit(e: React.FormEvent) { e.preventDefault(); setErr(""); setLoading(true);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
      if (r.ok) { router.push("/bi/dashboard"); return; }
      setErr("Usuário ou senha inválidos.");
    } catch { setErr("Falha de conexão. Verifique sua internet e tente novamente."); }
    setLoading(false);
  }
  return (
    <AuthShell title="Oraldents · B.I" subtitle="Entre para iniciar sua sessão.">
      <form onSubmit={submit} className="mt-8 space-y-5">
        {err && <p role="alert" className="alert alert-error">{err}</p>}
        <label className="field-label">Usuário
          <input className="input-box auth-input mt-1.5" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" />
        </label>
        <label className="field-label">Senha
          <input type="password" className="input-box auth-input mt-1.5" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field-label">Mês
            <select className="input-box auth-input mt-1.5" defaultValue={currentMonthName()}>{["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((m) => <option key={m}>{m}</option>)}</select>
          </label>
          <label className="field-label">Ano
            <select className="input-box auth-input mt-1.5" defaultValue={String(currentYear())}>{[currentYear(), currentYear() - 1, currentYear() - 2].map((y) => <option key={y}>{y}</option>)}</select>
          </label>
        </div>
        <label className="field-label">Unidade
          <select className="input-box auth-input mt-1.5" value={unit} onChange={(e) => setUnit(e.target.value)}><option value="">Selecione a unidade</option><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option><option>Todas Unidades</option></select>
        </label>
        <button className="btn-primary auth-submit" disabled={!ready || loading}>{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}
