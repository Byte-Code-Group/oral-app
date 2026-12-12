"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { currentMonthName, currentYear } from "@/lib/utils";

export default function NpsUnidade() {
  const [unit, setUnit] = useState("OralDents - Arcos");
  const [month, setMonth] = useState(currentMonthName());
  const [year, setYear] = useState(String(currentYear()));
  const router = useRouter();
  return (
    <AuthShell title="Oraldents · NPS" subtitle="Selecione a unidade e o período.">
      <div className="mt-8 space-y-5">
        <label className="field-label">Escolha a unidade
          <input className="input-box auth-input mt-1.5" value={unit} onChange={(e) => setUnit(e.target.value)} list="nps-units" />
          <datalist id="nps-units"><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option></datalist>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field-label">Mês
            <select className="input-box auth-input mt-1.5" value={month} onChange={(e) => setMonth(e.target.value)}>{["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((m) => <option key={m}>{m}</option>)}</select>
          </label>
          <label className="field-label">Ano
            <select className="input-box auth-input mt-1.5" value={year} onChange={(e) => setYear(e.target.value)}>{[currentYear() - 2, currentYear() - 1, currentYear()].map((y) => <option key={y}>{y}</option>)}</select>
          </label>
        </div>
        <button className="btn-primary auth-submit" onClick={() => router.push("/nps/dashboard/todas")}>Selecionar unidade</button>
      </div>
    </AuthShell>
  );
}
