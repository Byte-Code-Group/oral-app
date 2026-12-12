"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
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
    <div className="flex min-h-screen">
      <div className="hidden md:block w-[40%] min-h-screen" style={{ background: "linear-gradient(160deg,#1E3A8A 0%,#2563EB 45%,#0ea5e9 110%), url(https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=1200&q=80) center/cover" }}>
        <div className="w-full h-full" style={{ background: "linear-gradient(160deg,rgba(30,58,138,0.85),rgba(37,99,235,0.55) 50%,rgba(14,165,233,0.35))" }} />
      </div>
      <div className="flex-1 bg-bgsoft flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-[400px]">
          <Logo />
          <h1 className="text-center text-blue-600 font-light mt-6" style={{ fontSize: 36 }}>Bem-vindo de volta!</h1>
          <p className="text-center text-blue-600 mt-1" style={{ fontSize: 18 }}>Por favor, faça login na sua conta.</p>
          {error && <p className="mt-4 text-center text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2">{error}</p>}
          <label className="block mt-8 text-sm text-slate-500">Usuário*<input className="input-underline" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
          <label className="block mt-6 text-sm text-slate-500">Senha*<span className="flex items-center"><input type={show ? "text" : "password"} className="input-underline" value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="button" onClick={() => setShow(!show)} aria-label="Mostrar ou ocultar senha" className="text-slate-500 -ml-6">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></span></label>
          <div className="flex justify-between items-center mt-6 text-sm">
            <label className="flex items-center gap-2 text-slate-500"><button type="button" role="switch" aria-checked={remember} onClick={() => setRemember(!remember)} className="w-10 h-5 rounded-full relative" style={{ background: remember ? "#2563EB" : "#9A9B9E" }}><span className="absolute top-0.5 w-4 h-4 bg-white rounded-full" style={{ left: remember ? 22 : 2 }} /></button>Lembrar de mim</label>
            <button type="button" onClick={() => setForgot((v) => !v)} className="text-slate-500 hover:text-blue-600">Esqueci minha senha</button>
          </div>
          {forgot && <p role="status" className="mt-4 text-center text-slate-600 text-sm bg-blue-50 border border-blue-200 rounded p-2">Fale com o administrador da clínica para redefinir sua senha.</p>}
          <div className="text-center mt-8"><button type="submit" disabled={loading} className="btn-primary disabled:opacity-70" style={{ width: 225, height: 60, borderRadius: 8 }}>{loading ? "Carregando..." : "ENTRAR"}</button></div>
        </form>
      </div>
    </div>
  );
}
