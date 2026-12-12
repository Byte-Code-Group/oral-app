"use client";
import { useState } from "react";
import { Home, Coins, Search, Printer } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";

const SECTIONS: Record<string, string[]> = {
  "Cadeira": ["Cadeiras"],
  "Captação": ["n. Ficha Rapida", "n. F. Rapida s/ Acao", "% Cadast/Ficha Rapida", "n. Cadastrados 30D", "% Cadastr/Med.Cadastr", "Cadastrados 30D / Cadeira", "n. Fidelizados", "% Orto Finaliz/Orto Efet.", "Finalizados de ORTO", "Cad. Sem Tratamento", "% Cadastro s/ Tratamen.", "Pacientes Unicos", "Pacientes Unicos - C.G.", "% Indicados / Cadastr"],
  "Captação IND": ["Cadastro Panfletagem Mês", "Pac Únicos"],
  "Clínica Geral": ["Tratamentos", "Trat. do Mês", "Efetivados n. de C.G.", "% Efet. C.G. sobre Orç.", "Media Parcelamento C.G."],
  "Prótese": ["Tratamentos", "Trat. do Mês", "Efetivados"],
  "Implante": ["Tratamentos", "Trat. do Mês", "Efetivados"],
  "Ortodontia": ["Tratamentos", "Trat. do Mês", "Efetivados", "Assinaturas"],
  "Agendas": ["Agendamentos", "Faltas", "Taxa de presença"],
  "Produtos": ["Vendas de produtos", "Ticket médio produto"],
  "Controles de Orto": ["Controles de orto", "Cancelamentos de orto"],
  "Sistema": ["Uso do Sistema", "USO Qualidade", "Uso do Caixa", "% de Cadeados Abertos"],
};
const UNIT_COLS = ["OralDents - Arcos", "OralDents - Bambui", "OralDents - Formiga", "OralDents - Piumhi"];
// Período padrão é o mês atual — nunca um mês fixo no código.
const NOW = new Date();
const CURRENT_PERIOD = `${String(NOW.getMonth() + 1).padStart(2, "0")}/${NOW.getFullYear()}`;

type KpiValues = Record<string, { total: string | number; units: Record<string, string | number> }>;

export default function DesempenhoPage() {
  const [tab, setTab] = useState("Geral");
  const [values, setValues] = useState<KpiValues | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set(["Cadeira|Cadeiras", "Captação|n. Cadastrados 30D", "Agendas|Agendamentos"]));
  const [colChecked, setColChecked] = useState<Set<string>>(new Set([CURRENT_PERIOD, ...UNIT_COLS]));

  function toggle(k: string) {
    setChecked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  }
  function toggleCol(c: string) {
    setColChecked((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  }

  async function filtrar() {
    setLoading(true); setError(null);
    try {
      const r = await fetch("/api/desempenho");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { setError(j.error || "Não foi possível calcular o desempenho. Tente novamente."); setLoading(false); return; }
      setValues(j.values || {});
    } catch { setError("Falha de conexão ao calcular o desempenho. Tente novamente."); }
    setLoading(false);
  }

  const cell = (sec: string, label: string, col: string) => {
    if (!values) return "";
    const v = values[`${sec}|${label}`];
    if (!v) return "0";
    if (col === CURRENT_PERIOD) return String(v.total);
    return String(v.units[col] ?? "0");
  };

  return (
    <div>
      <SectionHeader title="Desempenho" icon={<ModuleIcon slug="desempenho" size={20} />} />
      <div className="card p-5 sm:p-6">
        <div className="flex items-center gap-6 flex-wrap border-b pb-3">
          <button onClick={() => setTab("Geral")} className={`flex items-center gap-1.5 text-base ${tab === "Geral" ? "text-blue-600 font-semibold" : "text-gray-600"}`}>
            <span aria-hidden="true" className="inline-flex"><Home size={16} /></span> Geral
          </button>
          <button onClick={() => setTab("Financeiro")} className={`flex items-center gap-1.5 text-base ${tab === "Financeiro" ? "text-blue-600 font-semibold" : "text-gray-600"}`}>
            <span aria-hidden="true" className="inline-flex"><Coins size={16} /></span> Financeiro
          </button>
          <button onClick={() => setValues(null)} className="text-red-600 font-semibold text-base">Limpar dados</button>
        </div>

        <div className="flex gap-3 flex-wrap items-end mt-4">
          <label className="text-sm">Data Inicial* <input defaultValue={CURRENT_PERIOD} className="input-box !w-28" /></label>
          <label className="text-sm">Data Final* <input defaultValue={CURRENT_PERIOD} className="input-box !w-28" /></label>
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" defaultChecked /> Todas Unidades</label>
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" defaultChecked /> Todas Índices</label>
          <button className="btn-primary" onClick={filtrar} disabled={loading}><span className="inline-flex items-center gap-1.5"><Search size={15} />{loading ? "Calculando..." : "Filtrar"}</span></button>
          <button className="btn-ghost" onClick={() => window.print()}><span className="inline-flex items-center gap-1.5"><Printer size={15} />Imprimir</span></button>
          <span className="text-sm ml-2">Legenda: <span className="inline-block px-2 py-0.5 rounded text-xs" style={{ background: "#DBEAFE" }}>Calculado agora</span></span>
        </div>

        {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mt-4">{error}</p>}
        {tab === "Financeiro" && !values ? (
          <p className="text-slate-500 text-center py-16">Selecione o período e clique em Filtrar para calcular os indicadores financeiros.</p>
        ) : (
          <div className="overflow-x-auto mt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-gray-700" style={{ fontSize: 13 }}>
                  <th className="px-3 py-2 text-left w-10"></th>
                  <th className="px-3 py-2 text-left">Indicador</th>
                  <th className="px-3 py-2"><label className="flex items-center justify-center gap-1"><input type="checkbox" checked={colChecked.has(CURRENT_PERIOD)} onChange={() => toggleCol(CURRENT_PERIOD)} /> {CURRENT_PERIOD}</label></th>
                  {UNIT_COLS.map((u) => (
                    <th key={u} className="px-3 py-2"><label className="flex items-center justify-center gap-1"><input type="checkbox" checked={colChecked.has(u)} onChange={() => toggleCol(u)} /> {u}</label></th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(SECTIONS).map(([sec, kpis]) => (
                  <>
                    <tr key={sec} className="bg-gray-100">
                      <td colSpan={7} className="px-3 py-2 font-semibold text-blue-600">{sec}</td>
                    </tr>
                    {kpis.map((k) => {
                      const key = `${sec}|${k}`;
                      return (
                        <tr key={key} className="border-b">
                          <td className="px-3 py-2"><input type="checkbox" checked={checked.has(key)} onChange={() => toggle(key)} /></td>
                          <td className="px-3 py-2">{k}</td>
                          <td className="px-3 py-2 text-center">{cell(sec, k, CURRENT_PERIOD)}</td>
                          {UNIT_COLS.map((u) => <td key={u} className="px-3 py-2 text-center">{cell(sec, k, u)}</td>)}
                        </tr>
                      );
                    })}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="text-xs text-slate-500 mt-4">Os KPIs são calculados a partir dos dados do banco (unidades, cadeiras, clientes, agendamentos, leads, estoque e financeiro).</p>
      </div>
      <VoltarButton />
    </div>
  );
}
