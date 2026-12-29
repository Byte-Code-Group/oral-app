"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { currentMonth, currentYear } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { SelectBusca } from "@/components/SelectBusca";
import { CampoSenha } from "@/components/CampoSenha";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** Login do BI: mesmo login do ERP; a unidade escolhida grava o cookie de
 *  unidade e o período vai na URL do dashboard (?mes&ano). */
export default function BiLoginForm({ units }: { units: { id: string; name: string }[] }) {
  const [u, setU] = useState(""); const [p, setP] = useState(""); const [unit, setUnit] = useState("");
  const [month, setMonth] = useState(currentMonth()); const [year, setYear] = useState(currentYear());
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const ready = u && p && unit;
  async function submit(e: React.FormEvent) { e.preventDefault(); setLoading(true);
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) });
      if (r.ok) {
        const s = await fetch("/api/auth/select-unit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unitId: unit }) });
        if (!s.ok) { toast((await s.json().catch(() => ({}))).error || "Não foi possível selecionar a unidade. Tente novamente.", "err"); setLoading(false); return; }
        router.push(`/bi/dashboard?mes=${month}&ano=${year}`); return;
      }
      toast("Usuário ou senha inválidos.", "err");
    } catch { toast("Falha de conexão. Verifique sua internet e tente novamente.", "err"); }
    setLoading(false);
  }
  return (
    <AuthShell title="Oraldents · B.I" subtitle="Entre para iniciar sua sessão.">
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="field-label">Usuário
          <input className="input-box auth-input mt-1.5" value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" />
        </label>
        <label className="field-label">Senha
          <CampoSenha className="input-box auth-input" value={p} onChange={(e) => setP(e.target.value)} autoComplete="current-password" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field-label">Mês
            <SelectBusca className="input-box auth-input mt-1.5" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</SelectBusca>
          </label>
          <label className="field-label">Ano
            <SelectBusca className="input-box auth-input mt-1.5" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[currentYear(), currentYear() - 1, currentYear() - 2].map((y) => <option key={y} value={y}>{y}</option>)}</SelectBusca>
          </label>
        </div>
        <label className="field-label">Unidade
          <SelectBusca className="input-box auth-input mt-1.5" value={unit} onChange={(e) => setUnit(e.target.value)}><option value="">Selecione a unidade</option>{units.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</SelectBusca>
        </label>
        <button className="btn-primary auth-submit" disabled={!ready || loading}>{loading ? "Entrando..." : "Entrar"}</button>
      </form>
    </AuthShell>
  );
}
