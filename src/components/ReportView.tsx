"use client";
import { useState } from "react";
import { Printer, FileDown, RefreshCw } from "lucide-react";

export const REPORT_COLUMNS: Record<string, { key: string; label: string }[]> = {
  leads: [
    { key: "name", label: "Nome" }, { key: "phone", label: "Telefone" }, { key: "origin", label: "Origem" },
    { key: "interest", label: "Interesse" }, { key: "status", label: "Status" }, { key: "createdAt", label: "Data" },
  ],
  appointments: [
    { key: "time", label: "Hora" }, { key: "status", label: "Status" }, { key: "procedureName", label: "Procedimento" },
    { key: "specialty", label: "Especialidade" }, { key: "date", label: "Data" },
  ],
  clients: [
    { key: "name", label: "Nome" }, { key: "cpfCnpj", label: "CPF / CNPJ" }, { key: "phone", label: "Telefone" },
    { key: "email", label: "E-mail" }, { key: "city", label: "Cidade" },
  ],
  financialTransactions: [
    { key: "description", label: "Descrição" }, { key: "kind", label: "Tipo" }, { key: "amount", label: "Valor" },
    { key: "payerPayee", label: "Cliente/Fornecedor" }, { key: "status", label: "Status" },
  ],
  smsCampaigns: [
    { key: "name", label: "Nome" }, { key: "message", label: "Mensagem" }, { key: "status", label: "Status" },
  ],
  users: [
    { key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" },
  ],
  stockProducts: [
    { key: "code", label: "Cód" }, { key: "name", label: "Nome" }, { key: "category", label: "Categoria" },
    { key: "quantity", label: "Qtd" }, { key: "price", label: "Preço" },
  ],
};

function fmt(v: unknown): string {
  if (v === null || v === undefined) return "";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(v).toLocaleDateString("pt-BR");
  if (typeof v === "object") { const d = v as { name?: string }; return d.name ?? JSON.stringify(v); }
  return String(v);
}

export default function ReportView({ block, model }: { block: string; model: string }) {
  const columns = REPORT_COLUMNS[model] ?? REPORT_COLUMNS.leads;
  const [tipoIndicacao, setTipoIndicacao] = useState("TODOS");
  const [de, setDe] = useState("2026-12-01");
  const [ate, setAte] = useState("2026-12-31");
  const [unidade, setUnidade] = useState("Todas Unidades");
  const [prestador, setPrestador] = useState("Todos Prestadores");
  const [prestadorLigou, setPrestadorLigou] = useState("Todos Prestadores");
  const [tipo, setTipo] = useState("Detalhar");
  const [leads, setLeads] = useState("TODOS");
  const [checked, setChecked] = useState<string[]>(columns.map((c) => c.key));
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const nowStr = new Date().toLocaleString("pt-BR");

  function toggleCol(k: string) {
    setChecked((cs) => cs.includes(k) ? cs.filter((c) => c !== k) : [...cs, k]);
  }

  async function gerar() {
    setLoading(true);
    try {
      const r = await fetch(`/api/crud/${model}?q=&page=1`);
      const j = await r.json().catch(() => ({ rows: [] }));
      setRows(j.rows || []);
    } catch { setRows([]); }
    setLoading(false);
    setDone(true);
  }

  function downloadXls() {
    const cols = columns.filter((c) => checked.includes(c.key));
    const header = cols.map((c) => c.label).join(";");
    const body = rows.map((r) => cols.map((c) => fmt(r[c.key]).replace(/;/g, ",")).join(";")).join("\n");
    const blob = new Blob([`${header}\n${body}`], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${block.replace(/\s+/g, "_")}.xls`;
    a.click();
  }

  const shownCols = columns.filter((c) => checked.includes(c.key));
  const filtrosAplicados = `Tipo indicação: ${tipoIndicacao} | De ${new Date(`${de}T00:00:00`).toLocaleDateString("pt-BR")} Até ${new Date(`${ate}T00:00:00`).toLocaleDateString("pt-BR")} | Unidade: ${unidade} | Prestador: ${prestador} | Prestador ligou: ${prestadorLigou} | Tipo: ${tipo} | Leads: ${leads}`;

  return (
    <div>
      <div className="flex gap-5 items-start">
        {/* painel de filtros */}
        <div className="w-[270px] shrink-0 bg-white border border-gray-200 rounded-lg p-4 space-y-3">
          <label className="block text-sm">Tipo indicação
            <select className="input-box mt-1" value={tipoIndicacao} onChange={(e) => setTipoIndicacao(e.target.value)}>
              <option>TODOS</option><option>Indicação</option><option>Google</option><option>Instagram</option><option>Facebook</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm">De <input type="date" className="input-box mt-1" value={de} onChange={(e) => setDe(e.target.value)} /></label>
            <label className="block text-sm">Até <input type="date" className="input-box mt-1" value={ate} onChange={(e) => setAte(e.target.value)} /></label>
          </div>
          <label className="block text-sm">Unidade
            <select className="input-box mt-1" value={unidade} onChange={(e) => setUnidade(e.target.value)}>
              <option>Todas Unidades</option><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option>
            </select>
          </label>
          <label className="block text-sm">Prestador
            <select className="input-box mt-1" value={prestador} onChange={(e) => setPrestador(e.target.value)}>
              <option>Todos Prestadores</option>
            </select>
          </label>
          <label className="block text-sm">Prestador ligou
            <select className="input-box mt-1" value={prestadorLigou} onChange={(e) => setPrestadorLigou(e.target.value)}>
              <option>Todos Prestadores</option>
            </select>
          </label>
          <label className="block text-sm">Tipo
            <select className="input-box mt-1" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option>Detalhar</option><option>Resumido</option>
            </select>
          </label>
          <label className="block text-sm">Leads
            <select className="input-box mt-1" value={leads} onChange={(e) => setLeads(e.target.value)}>
              <option>TODOS</option><option>Novos</option><option>Em atendimento</option><option>Agendados</option>
            </select>
          </label>
          <button onClick={gerar} disabled={loading} className="w-full h-11 rounded-md bg-blue-600 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
            <RefreshCw size={16} aria-hidden="true" /> {loading ? "Gerando..." : "Gerar"}
          </button>
        </div>

        {/* checklist de índices */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-slate-900 mb-2">Tipos de Índice:</h3>
          <div className="border border-gray-200 rounded-lg overflow-hidden max-h-[420px] overflow-y-auto">
            {columns.map((c, i) => (
              <label key={c.key} className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer ${i % 2 === 1 ? "bg-cyan-50" : "bg-white"}`}>
                <input type="checkbox" checked={checked.includes(c.key)} onChange={() => toggleCol(c.key)} />
                {c.label}
              </label>
            ))}
          </div>
          {!done && <p className="text-slate-500 mt-4">Ajuste os filtros e clique em Gerar para montar o relatório.</p>}
        </div>
      </div>

      {done && (
        <div className="mt-8">
          <div className="flex justify-center">
            <button onClick={gerar} className="px-6 h-11 rounded-md bg-blue-600 text-white font-bold inline-flex items-center gap-2"><RefreshCw size={16} />ATUALIZAR PÁGINA</button>
          </div>
          <div className="border border-gray-300 rounded-md text-center py-3 mt-6">
            <span className="font-bold" style={{ fontSize: 24 }}>RELATÓRIO {block.toUpperCase()}</span>
          </div>
          <div className="border border-gray-300 rounded-md p-3 mt-3">
            <strong>FILTROS APLICADOS</strong>
            <p className="text-sm text-gray-700 mt-1">{filtrosAplicados}</p>
          </div>
          <div className="flex justify-end items-center gap-3 mt-3 text-sm flex-wrap">
            <span>Impresso em {nowStr}</span>
            <span>Impresso por Gestao</span>
            <button onClick={() => window.print()} className="btn-ghost inline-flex items-center gap-1.5"><Printer size={15} />Imprimir</button>
            <button onClick={downloadXls} className="btn-ghost inline-flex items-center gap-1.5"><FileDown size={15} />Download XLS</button>
          </div>
          <fieldset className="border border-gray-300 rounded-md p-3 mt-3">
            <legend className="px-2 text-sm font-semibold">Legenda de Cores</legend>
            <div className="flex gap-4 flex-wrap text-xs text-gray-700">
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block bg-blue-100 border border-blue-300" /> Novo</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block bg-green-100 border border-green-300" /> Ativo</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block bg-yellow-100 border border-yellow-300" /> Pendente</span>
              <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block bg-red-100 border border-red-300" /> Cancelado</span>
            </div>
          </fieldset>
          {rows.length === 0 ? (
            <p className="text-slate-500 text-center py-8">Nenhum item encontrado para os filtros aplicados.</p>
          ) : (
            <div className="overflow-x-auto mt-4">
              <table className="w-full text-sm">
                <thead><tr className="bg-slate-200">{shownCols.map((c) => <th key={c.key} className="px-3 py-2 text-left font-semibold text-slate-900">{c.label}</th>)}</tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className={`border-b ${i % 2 === 1 ? "bg-slate-50" : ""}`}>
                      {shownCols.map((c) => <td key={c.key} className="px-3 py-2">{fmt(r[c.key])}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex justify-center mt-6">
            <button onClick={gerar} className="px-6 h-11 rounded-md bg-blue-600 text-white font-bold inline-flex items-center gap-2"><RefreshCw size={16} />ATUALIZAR PÁGINA</button>
          </div>
          <div className="flex justify-between text-xs text-slate-500 mt-6 flex-wrap gap-2">
            <span>Carregou em 1 segundo(s)</span>
            <span>Memória Utilizada: 4096 Kb</span>
          </div>
        </div>
      )}
    </div>
  );
}
