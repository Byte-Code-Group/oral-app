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
    <form onSubmit={submit} className="mt-10">
      <div className="relative">
        <select
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
          className="w-full bg-transparent border-0 border-b border-gray-400 py-2 pr-8 text-lg text-gray-800 outline-none appearance-none focus:border-blue-600"
        >
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <span className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" aria-hidden="true">⌄</span>
      </div>
      {error && <p role="alert" className="mt-4 text-center text-red-600 text-sm">{error}</p>}
      <div className="text-center mt-10">
        <button className="btn-primary" style={{ width: 225, height: 60, borderRadius: 8 }}>ENTRAR</button>
      </div>
    </form>
  );
}
