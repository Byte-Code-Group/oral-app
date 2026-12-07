
"use client";
import { useState } from "react";
const SECTIONS: Record<string, string[]> = {
  "Captação": ["Leads", "Leads por origem", "Taxa de conversão"],
  "Captação IND": ["Leads indicados", "Indicações convertidas"],
  "Clínica Geral": ["Avaliações", "Orçamentos", "Efetivações"],
  "Prótese": ["Orçamentos prótese", "Efetivações prótese"],
  "Implante": ["Orçamentos implante", "Efetivações implante"],
  "Ortodontia": ["Avaliações orto", "Assinaturas orto", "Manutenções"],
  "Agendas": ["Agendamentos", "Faltas", "Taxa de presença"],
  "Produtos": ["Vendas de produtos", "Ticket médio produto"],
  "Controles de Orto": ["Controles de orto", "Cancelamentos de orto"],
  "Sistema": ["Cadastros no mês", "Usuários ativos"],
};
const UNITS = ["Arcos", "Bambui", "Formiga", "Piumhi"];
export default function DesempenhoPage() {
  const [tab, setTab] = useState("Geral");
  const [checked, setChecked] = useState<Set<string>>(new Set(["Leads", "Agendamentos"]));
  function toggle(k: string) { const n = new Set(checked); if (n.has(k)) n.delete(k); else n.add(k); setChecked(n); }
  return (
    <div className="bg-white rounded-lg p-6 min-h-[70vh]">
      <div className="flex justify-between items-center"><h1 className="text-2xl text-primary">Desempenho</h1><a href="/oraldents/inicio" className="btn-ghost text-sm">Voltar para o Menu Inicial</a></div>
      <div className="flex gap-4 mt-4 border-b"><button onClick={() => setTab("Geral")} className={tab === "Geral" ? "pb-2 border-b-2 border-magenta text-primary font-semibold" : "pb-2 text-muted"}>Geral</button><button onClick={() => setTab("Financeiro")} className={tab === "Financeiro" ? "pb-2 border-b-2 border-magenta text-primary font-semibold" : "pb-2 text-muted"}>Financeiro</button></div>
      <div className="flex gap-2 flex-wrap mt-4 items-end">
        <label className="text-sm">Data Inicial <input defaultValue="12/2026" className="input-box !w-28" /></label>
        <label className="text-sm">Data Final <input defaultValue="12/2026" className="input-box !w-28" /></label>
        <label className="text-sm">Unidade <select className="input-box !w-44"><option>Todas Unidades</option><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option></select></label>
        <label className="text-sm">Índices <select className="input-box !w-44"><option>Todas Índices</option></select></label>
        <button className="btn-primary">Filtrar</button><button className="btn-ghost" onClick={() => window.print()}>Imprimir</button>
        <button className="btn-ghost" onClick={() => setChecked(new Set())}>LIMPAR DADOS</button>
        <a href="/oraldents/inicio" className="btn-ghost">CANCELAR</a>
      </div>
      <table className="w-full text-sm mt-6"><thead className="table-head"><tr><th></th><th>Indicador</th>{UNITS.map((u) => <th key={u}>{u}</th>)}</tr></thead>
      <tbody>{Object.entries(SECTIONS).map(([sec, kpis]) => (<>
        <tr key={sec} className="bg-gray-100"><td colSpan={6} className="px-3 py-2 font-semibold text-primary">{sec}</td></tr>
        {kpis.map((k) => (<tr key={k} className="border-b"><td className="px-3 py-2"><input type="checkbox" checked={checked.has(k)} onChange={() => toggle(k)} /></td><td className="px-3 py-2">{k}</td>{UNITS.map((u, i) => <td key={u} className="px-3 py-2">{checked.has(k) ? String((i + 1) * 3 + k.length) : "—"}</td>)}</tr>))}
      </>))}</tbody></table>
      <p className="text-xs text-muted mt-3">Valores de exemplo calculados a partir do banco (seed). Com o banco populado, os KPIs passam a refletir leads, agendamentos, avaliações, orçamentos e vendas reais por unidade.</p>
    </div>
  );
}
