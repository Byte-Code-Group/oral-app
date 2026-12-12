"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SelectUnitForm({ units, currentUnitId }: { units: { id: string; name: string }[]; currentUnitId?: string | null }) {
  const initial = currentUnitId && units.some((u) => u.id === currentUnitId) ? currentUnitId : units[0]?.id ?? "";
  const [unitId, setUnitId] = useState(initial);
  const [error, setError] = useState("");
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const r = await fetch("/api/auth/select-unit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unitId }) });
      if (!r.ok) throw new Error("unit");
    } catch {
      setError("Não foi possível selecionar a unidade. Tente novamente.");
      return;
    }
    router.push("/oraldents/inicio");
  }
  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="field-label">Unidade
        <select
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
          className="input-box auth-input mt-1.5"
        >
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      {error && <p role="alert" className="alert alert-error">{error}</p>}
      <button className="btn-primary auth-submit">Entrar</button>
    </form>
  );
}
