"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { toast } from "@/lib/toast";
import { SelectBusca } from "@/components/SelectBusca";
import { CampoSenha } from "@/components/CampoSenha";

export default function NpsLogin() {
  const [u, setU] = useState(""); const [p, setP] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  async function submit(e: React.FormEvent) { e.preventDefault(); setLoading(true);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
      if (r.ok) { router.push("/nps/unidade"); return; }
      toast("Usuário ou senha inválidos.", "err");
    } catch { toast("Falha de conexão. Verifique sua internet e tente novamente.", "err"); }
    setLoading(false);
  }
  return (
    <AuthShell title="Oraldents · NPS" subtitle="Net Promoter Score — entre para iniciar sua sessão.">
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="field-label">Usuário
          <input className="input-box auth-input mt-1.5" value={u} onChange={(e) => setU(e.target.value)} required autoComplete="username" />
        </label>
        <label className="field-label">Senha
          <CampoSenha className="input-box auth-input" value={p} onChange={(e) => setP(e.target.value)} required autoComplete="current-password" />
        </label>
        <label className="field-label">Módulo
          <SelectBusca className="input-box auth-input mt-1.5"><option>Módulo de NPS</option></SelectBusca>
        </label>
        <label className="field-label">Selecione a base de dados
          <SelectBusca className="input-box auth-input mt-1.5"><option>Oraldents</option></SelectBusca>
        </label>
        <button disabled={loading} className="btn-primary auth-submit">{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}
