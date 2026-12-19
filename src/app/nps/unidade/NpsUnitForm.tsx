"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { currentMonth, currentYear } from "@/lib/utils";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/** Escolha de unidade e período do NPS. A unidade grava o mesmo cookie
 *  do ERP (/api/auth/select-unit); o período vai na URL do dashboard. */
export default function NpsUnitForm({ units, currentUnitId }: { units: { id: string; name: string }[]; currentUnitId: string | null }) {
  const [unitId, setUnitId] = useState(currentUnitId && units.some((u) => u.id === currentUnitId) ? currentUnitId : units[0]?.id ?? "");
  const [month, setMonth] = useState(currentMonth());
  const [year, setYear] = useState(currentYear());
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSaving(true);
    try {
      const r = await fetch("/api/auth/select-unit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unitId }) });
      if (!r.ok) throw new Error("unit");
      router.push(`/nps/dashboard?mes=${month}&ano=${year}`);
    } catch {
      setError("Não foi possível selecionar a unidade. Tente novamente.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      {error && <p role="alert" className="alert alert-error">{error}</p>}
      <label className="field-label">Escolha a unidade
        <select className="input-box auth-input mt-1.5" value={unitId} onChange={(e) => setUnitId(e.target.value)} required>
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field-label">Mês
          <select className="input-box auth-input mt-1.5" value={month} onChange={(e) => setMonth(Number(e.target.value))}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
        </label>
        <label className="field-label">Ano
          <select className="input-box auth-input mt-1.5" value={year} onChange={(e) => setYear(Number(e.target.value))}>{[currentYear() - 2, currentYear() - 1, currentYear()].map((y) => <option key={y} value={y}>{y}</option>)}</select>
        </label>
      </div>
      <button className="btn-primary auth-submit" disabled={saving || !unitId}>{saving ? "Abrindo..." : "Selecionar unidade"}</button>
    </form>
  );
}
