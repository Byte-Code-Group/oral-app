"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { Home, Coins, Search, Printer } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import { toast } from "@/lib/toast";
import { useSort } from "@/components/useSort";
import MonthInput from "@/components/MonthInput";
import { printSheet } from "@/lib/print";

const LEAD_ORIGENS = ["3S", "Facebook", "Google", "Indicação (Cap. Interna)", "Instagram", "Panfletagem", "Parceria (Urna)", "Projeto empresa (Convênio)", "Projeto Escola", "Site", "W3V"];
const SECTIONS: Record<string, string[]> = {
  "Estrutura": ["Cadeiras (saldo atual)", "Clientes cadastrados (saldo atual)", "Contratos/convênios ativos (saldo atual)", "Produtos abaixo do mínimo (saldo atual)", "Valor em estoque (saldo atual)"],
  "Captação": ["Leads captados no mês", "Leads novos sem ação (saldo atual)", "Leads convertidos no mês", "% Conversão de leads do mês", "Clientes novos no mês", "Clientes novos por cadeira no mês", "Clientes com convênio (saldo atual)", "% Clientes indicados no mês", "Pacientes únicos atendidos no mês"],
  "Captação por origem": LEAD_ORIGENS.map((o) => `Leads ${o} no mês`),
  "Clínica Geral": ["Agendamentos no mês", "Atendidos no mês", "% Efetivação no mês", "Cancelamentos no mês"],
  "Prótese": ["Agendamentos no mês", "Atendidos no mês", "% Efetivação no mês", "Cancelamentos no mês"],
  "Implante": ["Agendamentos no mês", "Atendidos no mês", "% Efetivação no mês", "Cancelamentos no mês"],
  "Ortodontia": ["Agendamentos no mês", "Atendidos no mês", "% Efetivação no mês", "Cancelamentos no mês"],
  "Agendas": ["Agendamentos no mês", "Atendidos no mês", "Faltas no mês", "Cancelamentos no mês", "Taxa de presença no mês", "Retornos vencidos (saldo atual)"],
  "Produtos": ["Saídas de estoque no mês", "Entradas de estoque no mês"],
  "Sistema": ["Ações registradas no mês (auditoria)", "Lançamentos financeiros no mês"],
};
const FINANCEIRO_SECTIONS: Record<string, string[]> = {
  "Financeiro": ["Receitas pagas no mês", "Despesas pagas no mês", "Saldo do mês", "Ticket médio no mês", "Parcelas a receber (saldo atual)", "Parcelas a pagar (saldo atual)", "A receber vencido (saldo atual)", "% Inadimplência (saldo atual)", "Valor médio da parcela a receber no mês"],
};
// Coluna do total; o rótulo mostrado é o mês calculado (mm/aaaa).
const TOTAL_COL = "__total";
// Período padrão é o mês atual — nunca um mês fixo no código.
const NOW = new Date();
const CURRENT_MONTH_INPUT = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, "0")}`;

type KpiValues = Record<string, { total: string | number; units: Record<string, string | number> }>;

export default function DesempenhoPage() {
  const [tab, setTab] = useState("Geral");
  const [values, setValues] = useState<KpiValues | null>(null);
  const [loading, setLoading] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set(["Captação|Leads captados no mês", "Captação|Clientes novos no mês", "Agendas|Agendamentos no mês"]));
  // Unidades vêm da API (todas as cadastradas); desmarcadas ficam em hiddenCols.
  const [unitCols, setUnitCols] = useState<string[]>([]);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const [mes, setMes] = useState(CURRENT_MONTH_INPUT);
  const [calcMes, setCalcMes] = useState(CURRENT_MONTH_INPUT);
  const periodLabel = `${calcMes.slice(5, 7)}/${calcMes.slice(0, 4)}`;
  const shown = (c: string) => !hiddenCols.has(c);
  const [onlyChecked, setOnlyChecked] = useState(false);

  useEffect(() => { filtrar(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  function toggle(k: string) {
    setChecked((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  }
  function toggleCol(c: string) {
    setHiddenCols((s) => { const n = new Set(s); if (n.has(c)) n.delete(c); else n.add(c); return n; });
  }

  async function filtrar() {
    if (!mes) { toast("Informe o mês em mm/aaaa, como 12/2026.", "err"); return; }
    setLoading(true);
    try {
      const r = await fetch(`/api/desempenho?mes=${mes}`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { toast(j.error || "Não foi possível calcular o desempenho. Tente novamente.", "err"); setLoading(false); return; }
      setValues(j.values || {});
      setUnitCols(Array.isArray(j.units) ? j.units : []);
      setCalcMes(mes);
    } catch { toast("Falha de conexão ao calcular o desempenho. Tente novamente.", "err"); }
    setLoading(false);
  }

  const { th, apply } = useSort();
  const sheetRef = useRef<HTMLDivElement>(null);
  const cell = (sec: string, label: string, col: string) => {
    if (!values) return "";
    const v = values[`${sec}|${label}`];
    if (!v) return "0";
    if (col === TOTAL_COL) return String(v.total);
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
          <label className="text-sm font-medium text-slate-700">Mês <span className="block !w-44 mt-1"><MonthInput value={mes} onChange={setMes} label="Mês" /></span></label>
          <label className="flex items-center gap-1.5 text-sm pb-2"><input type="checkbox" checked={onlyChecked} onChange={(e) => setOnlyChecked(e.target.checked)} /> Mostrar só indicadores marcados</label>
          <button className="btn-primary" onClick={filtrar} disabled={loading}><span className="inline-flex items-center gap-1.5"><Search size={15} />{loading ? "Calculando..." : "Filtrar"}</span></button>
          <button className="btn-ghost" onClick={() => printSheet(sheetRef.current, `Desempenho ${periodLabel}`)} disabled={!values}><span className="inline-flex items-center gap-1.5"><Printer size={15} />Imprimir</span></button>
          <span className="text-sm text-slate-500">Legenda: <span className="pill pill-info">Calculado agora</span></span>
        </div>

        {!values ? (
          <p className="empty-state">Selecione o mês e clique em Filtrar para calcular os indicadores{tab === "Financeiro" ? " financeiros" : ""}.</p>
        ) : (
          <div ref={sheetRef} className="print-area mt-6">
          <h2 className="print-title text-lg font-bold text-slate-900 mb-1">Desempenho {tab} — {periodLabel}</h2>
          <p className="print-meta text-xs text-slate-500 mb-3">Indicadores do mês escolhido; os marcados (saldo atual) são a posição de hoje. Calculado do banco. Gerado em {new Date().toLocaleString("pt-BR")}.</p>
          <div className="table-wrap">
            <table className="data-table min-w-[720px]">
              <thead>
                <tr>
                  <th className="w-10"></th>
                  {th("indicador", "Indicador")}
                  {shown(TOTAL_COL) && th(TOTAL_COL, periodLabel)}
                  {unitCols.filter(shown).map((u) => th(u, u))}
                </tr>
              </thead>
              <tbody>
                {Object.entries(tab === "Financeiro" ? FINANCEIRO_SECTIONS : SECTIONS).map(([sec, kpis]) => {
                  // Ordena dentro de cada grupo; os valores vêm formatados ("12,5%", "R$ 1.204,11").
                  const visible = apply(kpis.filter((k) => !onlyChecked || checked.has(`${sec}|${k}`)), (k, col) => (col === "indicador" ? k : cell(sec, k, col).replace(/[R$%.\s]/g, "").replace(",", ".")));
                  if (visible.length === 0) return null;
                  return (
                    <Fragment key={sec}>
                      <tr className="bg-blue-50/70">
                        <td colSpan={3 + unitCols.length} className="!py-2 font-semibold !text-blue-700">{sec}</td>
                      </tr>
                      {visible.map((k) => {
                        const key = `${sec}|${k}`;
                        return (
                          <tr key={key}>
                            <td><input type="checkbox" checked={checked.has(key)} onChange={() => toggle(key)} aria-label={`Marcar indicador ${k}`} /></td>
                            <td>{k}</td>
                            {shown(TOTAL_COL) && <td className="text-center">{cell(sec, k, TOTAL_COL)}</td>}
                            {unitCols.filter(shown).map((u) => <td key={u} className="text-center">{cell(sec, k, u)}</td>)}
                          </tr>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          </div>
        )}
        <div className="flex gap-4 flex-wrap mt-3 text-sm text-slate-600">
          <span className="font-medium">Colunas:</span>
          {[TOTAL_COL, ...unitCols].map((c) => (
            <label key={c} className="flex items-center gap-1.5">
              <input type="checkbox" checked={shown(c)} onChange={() => toggleCol(c)} /> {c === TOTAL_COL ? `Total ${periodLabel}` : c}
            </label>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-4">Todo indicador “no mês” filtra pelo mês escolhido (agenda pela data, captação pelo cadastro, financeiro pelo pagamento). Indicador “(saldo atual)” é a posição de hoje, independente do mês.</p>
      </div>
      <VoltarButton />
    </div>
  );
}
