
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
export default function SelectUnitForm({ units }: { units: { id: string; name: string }[] }) {
  const [unitId, setUnitId] = useState(units[0]?.id ?? "");
  const router = useRouter();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/auth/select-unit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unitId }) });
    router.push("/oraldents/inicio");
  }
  return (
    <form onSubmit={submit} className="mt-6">
      <select className="input-box" value={unitId} onChange={(e) => setUnitId(e.target.value)}>
        {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
      </select>
      <button className="btn-primary w-full mt-6">ENTRAR</button>
    </form>
  );
}
