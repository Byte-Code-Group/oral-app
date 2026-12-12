
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { currentMonthName, currentYear } from "@/lib/utils";
export default function NpsUnidade() {
  const [unit, setUnit] = useState("OralDents - Arcos");
  const [month, setMonth] = useState(currentMonthName());
  const [year, setYear] = useState(String(currentYear()));
  const router = useRouter();
  return (<div className="min-h-screen bg-slate-200 flex items-center justify-center p-4"><div className="bg-white rounded p-6 w-full max-w-md shadow">
    <h1 className="text-blue-600 font-bold">Oraldents - NPS Net Promoter Score</h1><p className="mt-2 font-semibold">Selecione a unidade:</p>
    <label className="text-sm block mt-3">Escolha a unidade<input className="input-box mt-1" value={unit} onChange={(e) => setUnit(e.target.value)} list="nps-units" /><datalist id="nps-units"><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option></datalist></label>
    <div className="flex gap-2 mt-3"><select className="input-box" value={month} onChange={(e) => setMonth(e.target.value)}>{["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"].map((m) => <option key={m}>{m}</option>)}</select><select className="input-box" value={year} onChange={(e) => setYear(e.target.value)}>{[currentYear() - 2, currentYear() - 1, currentYear()].map((y) => <option key={y}>{y}</option>)}</select></div>
    <button className="btn-primary w-full mt-5" onClick={() => router.push("/nps/dashboard/todas")}>Selecionar unidade</button>
  </div></div>);
}
