"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import { CONVENIO_BLOCKS } from "@/lib/modules";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import { brl } from "@/lib/utils";
import CrudTable from "@/components/CrudTable";
import Pagination from "@/components/Pagination";
import { X } from "lucide-react";
import LoadError from "@/components/LoadError";
import { useSort } from "@/components/useSort";
import { SelectBusca } from "@/components/SelectBusca";

const AGR_COLS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }, { key: "value", label: "Valor" }];
const AGR_FIELDS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }, { key: "value", label: "Valor", type: "number" }];

/** Separação de blocos: cada bloco do módulo lista só os seus registros.
 *  "Convênios Planos" é o principal (os convênios antigos, sem bloco,
 *  aparecem nele). "Convênios Receber" não entra aqui: é a tela que
 *  agrega todos os convênios, então lê sem scope. */
const SCOPE_BY_BLOCK: Record<string, string> = {
  "Convênios Planos": "convenios-planos",
  "Contrato Oralvidas": "contrato-oralvidas",
  "Venda Contrato Oralvidas": "venda-contrato-oralvidas",
  "Mensalidades Dentalvidas": "mensalidades-dentalvidas",
  "Tratamentos Dentalvidas": "tratamentos-dentalvidas",
  "Tratamentos Orto Dentalvidas": "tratamentos-orto-dentalvidas",
  "Relatório Recebimentos Dentalvidas": "relatorio-recebimentos-dentalvidas",
  "Relatório Pagamentos Dentalvidas": "relatorio-pagamentos-dentalvidas",
  "Relatório Geral Dentalvidas": "relatorio-geral-dentalvidas",
  "Relatório Recebimento Mensalidades Dentalvidas Clinica": "relatorio-recebimento-mensalidades-dentalvidas-clinica",
  "Prospecção Dentalvidas": "prospeccao-dentalvidas",
  "Relatório Limpeza Bonificada Dentalvidas": "relatorio-limpeza-bonificada-dentalvidas",
  "Indicadores Plano Dentalvidas": "indicadores-plano-dentalvidas",
};

type AgrRow = { id: string; name: string; kind: string; status: string; value: unknown };

/** Convênios a receber: lista os convênios cadastrados com tipo, status e
 *  valor, com filtros que filtram de verdade. */
function ConveniosReceber({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<AgrRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fName, setFName] = useState("");
  const [fKind, setFKind] = useState("Todos");
  const [fStatus, setFStatus] = useState("Todos");
  const [page, setPage] = useState(1);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch("/api/crud/agreements?take=500");
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setLoadError(j.error || "Não foi possível carregar os convênios.");
        return;
      }
      setLoadError(null);
      setRows(j.rows || []);
    } catch {
      setLoadError("Falha de conexão ao carregar os convênios.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const kinds = [...new Set(rows.map((r) => r.kind).filter(Boolean))].sort();
  const statuses = [...new Set(rows.map((r) => r.status).filter(Boolean))].sort();
  const filtered = rows.filter((r) =>
    (!fName || r.name.toLowerCase().includes(fName.toLowerCase())) &&
    (fKind === "Todos" || r.kind === fKind) &&
    (fStatus === "Todos" || r.status === fStatus)
  );
  const perPage = 10;
  const { th, apply } = useSort(() => setPage(1));
  const pageRows = apply(filtered, (r, k) => r[k as keyof AgrRow]).slice((page - 1) * perPage, page * perPage);
  const total = filtered.reduce((acc, r) => acc + Number(r.value ?? 0), 0);

  return (
    <InlineBlock title="Convênios Receber" onBack={onClose}>
      <div className="filter-panel grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
        <label className="field-label">Convênio
          <input className="input-box mt-1.5" value={fName} onChange={(e) => { setFName(e.target.value); setPage(1); }} placeholder="Buscar pelo nome..." />
        </label>
        <label className="field-label">Tipo
          <SelectBusca className="input-box mt-1.5" value={fKind} onChange={(e) => { setFKind(e.target.value); setPage(1); }}>
            <option>Todos</option>
            {kinds.map((k) => <option key={k}>{k}</option>)}
          </SelectBusca>
        </label>
        <label className="field-label">Status
          <SelectBusca className="input-box mt-1.5" value={fStatus} onChange={(e) => { setFStatus(e.target.value); setPage(1); }}>
            <option>Todos</option>
            {statuses.map((st) => <option key={st}>{st}</option>)}
          </SelectBusca>
        </label>
        <button className="btn-ghost justify-self-start" onClick={() => { setFName(""); setFKind("Todos"); setFStatus("Todos"); setPage(1); }}>
          <X size={15} />Limpar
        </button>
      </div>

      {loading ? (
        <div className="skeleton" aria-label="Carregando">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton-row" />)}
        </div>
      ) : loadError ? (
        <div className="empty-state">
          <LoadError>{loadError}</LoadError>
          <button className="btn-ghost mt-3" onClick={load}>Tentar novamente</button>
        </div>
      ) : (
        <>
          <div className="table-wrap mt-4 ">
            <table className="data-table min-w-[560px]">
              <thead><tr>
                {th("name", "Convênio")}{th("kind", "Tipo")}{th("status", "Status")}{th("value", "Valor")}
              </tr></thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr><td colSpan={4} className="empty-cell">Nenhum convênio encontrado com esses filtros.</td></tr>
                ) : pageRows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{r.kind}</td>
                    <td>
                      <span className={`pill ${r.status === "Ativo" ? "pill-success" : "pill-neutral"}`}>{r.status}</span>
                    </td>
                    <td>{brl(Number(r.value ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between items-center mt-4 text-sm text-slate-500 flex-wrap gap-2">
            <span>{filtered.length} {filtered.length === 1 ? "convênio" : "convênios"} · 10 por página</span>
            <span className="font-semibold text-slate-900">Total {brl(total)}</span>
            <Pagination page={page} totalPages={Math.max(1, Math.ceil(filtered.length / perPage))} onPage={setPage} />
          </div>
        </>
      )}
    </InlineBlock>
  );
}

function ConvenioPage() {
  const [active, setActive] = usePageParam("sub", CONVENIO_BLOCKS);
  return (
    <div>
      <SectionHeader title="Convênio" icon={<ModuleIcon slug="convenio" size={20} />} />
      {active === "Convênios Receber" ? (
        <ConveniosReceber onClose={() => setActive(null)} />
      ) : active ? (
        <InlineBlock title={active} onBack={() => setActive(null)}>
          <CrudTable key={active} model="agreements" columns={AGR_COLS} createLabel="Novo Convênio" fields={AGR_FIELDS} scopeFilter={SCOPE_BY_BLOCK[active]} />
        </InlineBlock>
      ) : (
        <>
          <BlockHub blocks={CONVENIO_BLOCKS} onSelect={setActive} />
          <VoltarButton />
        </>
      )}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function ConvenioPageWrapper() {
  return (
    <Suspense>
      <ConvenioPage />
    </Suspense>
  );
}
