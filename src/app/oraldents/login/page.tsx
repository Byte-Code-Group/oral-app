
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password, remember }) });
    if (r.ok) router.push("/oraldents/selecionar-unidade");
    else { const j = await r.json().catch(() => ({})); setError(j.error || "Usuário ou senha inválidos."); }
  }
  return (
    <div className="flex min-h-screen">
      <div className="hidden md:block w-[40%] min-h-screen" style={{ background: "linear-gradient(160deg,#2b0a4d 0%,#6A1B6E 45%,#0ea5e9 110%), url(https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=1200&q=80) center/cover" }}>
        <div className="w-full h-full" style={{ background: "linear-gradient(160deg,rgba(43,10,77,0.85),rgba(106,27,110,0.55) 50%,rgba(14,165,233,0.35))" }} />
      </div>
      <div className="flex-1 bg-bgsoft flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-[400px]">
          <Logo />
          <h1 className="text-center text-primary mt-6" style={{ fontSize: 40 }}>Bem-vindo de volta!</h1>
          <p className="text-center text-primary mt-1" style={{ fontSize: 18 }}>Por favor, faça login na sua conta.</p>
          {error && <p className="mt-4 text-center text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2">{error}</p>}
          <label className="block mt-8 text-sm text-muted">Usuário*<input className="input-underline" value={username} onChange={(e) => setUsername(e.target.value)} required /></label>
          <label className="block mt-6 text-sm text-muted">Senha*<span className="flex items-center"><input type={show ? "text" : "password"} className="input-underline" value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="button" onClick={() => setShow(!show)} aria-label="Mostrar ou ocultar senha" className="text-muted -ml-6">{show ? "🙈" : "👁"}</button></span></label>
          <div className="flex justify-between items-center mt-6 text-sm">
            <label className="flex items-center gap-2 text-muted"><button type="button" role="switch" aria-checked={remember} onClick={() => setRemember(!remember)} className="w-10 h-5 rounded-full relative" style={{ background: remember ? "#6A1B6E" : "#C8C8C8" }}><span className="absolute top-0.5 w-4 h-4 bg-white rounded-full" style={{ left: remember ? 22 : 2 }} /></button>Lembrar de mim</label>
            <a href="#" onClick={(e) => { e.preventDefault(); alert("Fale com o administrador da clínica para redefinir sua senha."); }} className="text-muted">Esqueci minha senha</a>
          </div>
          <div className="text-center mt-8"><button type="submit" className="btn-primary" style={{ width: 230, height: 60 }}>ENTRAR</button></div>
          <p className="text-center text-muted text-sm mt-8">Siga-nos</p>
          <div className="flex justify-center gap-3 mt-2">
            <a aria-label="Facebook" href="https://www.facebook.com/codefysaas" target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">f</a>
            <a aria-label="Instagram" href="https://www.instagram.com/codefysaas/" target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">◎</a>
            <a aria-label="LinkedIn" href="https://www.linkedin.com/company/codefysaas" target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center">in</a>
          </div>
          <p className="text-center text-xs text-muted mt-6">Login de teste: gestao / Admin@123 — troque a senha após a instalação.</p>
        </form>
      </div>
    </div>
  );
}
