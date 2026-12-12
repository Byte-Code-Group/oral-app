"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [forgot, setForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password, remember }) });
      if (r.ok) { router.push("/oraldents/selecionar-unidade"); return; }
      const j = await r.json().catch(() => ({})); setError(j.error || "Usuário ou senha inválidos.");
    } catch {
      setError("Falha de conexão. Verifique sua internet e tente novamente.");
    }
    setLoading(false);
  }
  return (
    <AuthShell title="Bem-vindo de volta!" subtitle="Por favor, faça login na sua conta.">
      <form onSubmit={submit} className="mt-8 space-y-5">
        {error && <p role="alert" className="alert alert-error">{error}</p>}
        <label className="field-label">Usuário <span className="text-red-600">*</span>
          <input className="input-box auth-input mt-1.5" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
        </label>
        <label className="field-label">Senha <span className="text-red-600">*</span>
          <span className="relative block mt-1.5">
            <input type={show ? "text" : "password"} className="input-box auth-input !pr-11" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
            <button type="button" onClick={() => setShow(!show)} aria-label="Mostrar ou ocultar senha" title={show ? "Ocultar senha" : "Mostrar senha"} className="btn-icon btn-icon-sm absolute right-1.5 top-1/2 -translate-y-1/2">
              {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </span>
        </label>
        <div className="flex justify-between items-center gap-3 text-sm">
          <label className="flex items-center gap-2.5 text-slate-600 cursor-pointer">
            <button type="button" role="switch" aria-checked={remember} aria-label="Lembrar de mim" onClick={() => setRemember(!remember)} className="switch" />
            Lembrar de mim
          </label>
          <button type="button" onClick={() => setForgot((v) => !v)} className="text-slate-500 hover:text-blue-600 font-medium">Esqueci minha senha</button>
        </div>
        {forgot && <p role="status" className="alert alert-info">Fale com o administrador da clínica para redefinir sua senha.</p>}
        <button type="submit" disabled={loading} className="btn-primary auth-submit">{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}
