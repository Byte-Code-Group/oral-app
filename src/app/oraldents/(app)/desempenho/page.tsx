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
const FINANCEIRO_SECTIONS: Record<string, string[]> = {
  "Financeiro": ["Receitas do mês", "Despesas do mês", "Saldo do mês", "Lançamentos do mês", "Parcelas a receber", "Parcelas a pagar"],
};
const UNIT_COLS = ["OralDents - Arcos", "OralDents - Bambui", "OralDents - Formiga", "OralDents - Piumhi"];
// Período padrão é o mês atual — nunca um mês fixo no código.
const NOW = new Date();
const CURRENT_PERIOD = `${String(NOW.getMonth() + 1).padStart(2, "0")}/${NOW.getFullYear()}`;
const CURRENT_MONTH_INPUT = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, "0")}`;

type KpiValues = Record<string, { total: string | number; units: Record<string, string | number> }>;

export default function DesempenhoPage() {
  const [tab, setTab] = useState("Geral");
  const [values, setValues] = useState<KpiValues | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set(["Cadeira|Cadeiras", "Captação|n. Cadastrados 30D", "Agendas|Agendamentos"]));
  const [colChecked, setColChecked] = useState<Set<string>>(new Set([CURRENT_PERIOD, ...UNIT_COLS]));
  const [mes, setMes] = useState(CURRENT_MONTH_INPUT);
  const [onlyChecked, setOnlyChecked] = useState(false);

  function toggle(k: string) {
    setChecked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  }
  function toggleCol(c: string) {
    setColChecked((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  }

  async function filtrar() {
    setLoading(true); setError(null);
    try {
      const r = await fetch(`/api/desempenho?mes=${mes}`);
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
        <div className="flex items-center gap-3 flex-wrap">
          <div className="tab-group" role="tablist" aria-label="Tipo de desempenho">
            <button onClick={() => setTab("Geral")} role="tab" aria-selected={tab === "Geral"} className={`tab-pill ${tab === "Geral" ? "active" : ""}`}>
              <Home size={15} aria-hidden="true" /> Geral
            </button>
            <button onClick={() => setTab("Financeiro")} role="tab" aria-selected={tab === "Financeiro"} className={`tab-pill ${tab === "Financeiro" ? "active" : ""}`}>
              <Coins size={15} aria-hidden="true" /> Financeiro
            </button>
          </div>
          <span className="flex-1" />
          <button onClick={() => setValues(null)} className="btn-ghost !text-red-600 hover:!bg-red-50 hover:!border-red-200">Limpar dados</button>
        </div>

        <div className="flex gap-3 flex-wrap items-end mt-4">
          <label className="text-sm font-medium text-slate-700">Mês <input type="month" value={mes} onChange={(e) => setMes(e.target.value)} className="input-box !w-44 mt-1" /></label>
          <label className="flex items-center gap-1.5 text-sm pb-2"><input type="checkbox" checked={onlyChecked} onChange={(e) => setOnlyChecked(e.target.checked)} /> Mostrar só indicadores marcados</label>
          <button className="btn-primary" onClick={filtrar} disabled={loading}><span className="inline-flex items-center gap-1.5"><Search size={15} />{loading ? "Calculando..." : "Filtrar"}</span></button>
          <button className="btn-ghost" onClick={() => window.print()}><span className="inline-flex items-center gap-1.5"><Printer size={15} />Imprimir</span></button>
          <span className="text-sm text-slate-500">Legenda: <span className="pill pill-info">Calculado agora</span></span>
        </div>

        {error && <p role="alert" className="alert alert-error mt-4">{error}</p>}
        {!values ? (
          <p className="empty-state">Selecione o mês e clique em Filtrar para calcular os indicadores{tab === "Financeiro" ? " financeiros" : ""}.</p>
        ) : (
          <div className="table-wrap mt-6 ">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th className="w-10"></th>
                  <th>Indicador</th>
                  {colChecked.has(CURRENT_PERIOD) && <th>{CURRENT_PERIOD}</th>}
                  {UNIT_COLS.filter((u) => colChecked.has(u)).map((u) => <th key={u}>{u}</th>)}
                </tr>
              </thead>
              <tbody>
                {Object.entries(tab === "Financeiro" ? FINANCEIRO_SECTIONS : SECTIONS).map(([sec, kpis]) => {
                  const visible = kpis.filter((k) => !onlyChecked || checked.has(`${sec}|${k}`));
                  if (visible.length === 0) return null;
                  return (
                    <>
                      <tr key={sec} className="bg-blue-50/70">
                        <td colSpan={7} className="!py-2 font-semibold !text-blue-700">{sec}</td>
                      </tr>
                      {visible.map((k) => {
                        const key = `${sec}|${k}`;
                        return (
                          <tr key={key}>
                            <td><input type="checkbox" checked={checked.has(key)} onChange={() => toggle(key)} aria-label={`Marcar indicador ${k}`} /></td>
                            <td>{k}</td>
                            {colChecked.has(CURRENT_PERIOD) && <td className="text-center">{cell(sec, k, CURRENT_PERIOD)}</td>}
                            {UNIT_COLS.filter((u) => colChecked.has(u)).map((u) => <td key={u} className="text-center">{cell(sec, k, u)}</td>)}
                          </tr>
                        );
                      })}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex gap-4 flex-wrap mt-3 text-sm text-slate-600">
          <span className="font-medium">Colunas:</span>
          {[CURRENT_PERIOD, ...UNIT_COLS].map((c) => (
            <label key={c} className="flex items-center gap-1.5">
              <input type="checkbox" checked={colChecked.has(c)} onChange={() => toggleCol(c)} /> {c}
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-4">Os KPIs são calculados a partir dos dados do banco (unidades, cadeiras, clientes, agendamentos, leads, estoque e financeiro).</p>
      </div>
      <VoltarButton />
    </div>
  );
}
