"use client";
import { Suspense } from "react";
import { useState } from "react";
import { usePageParam } from "@/lib/usePageParam";
import { ModuleIcon } from "@/components/icons";
import { CONVENIO_BLOCKS } from "@/lib/modules";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import { brl } from "@/lib/utils";
import CrudTable from "@/components/CrudTable";
import { daysAgoBR, todayBR } from "@/lib/utils";

const AGR_COLS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }, { key: "value", label: "Valor" }];
const AGR_FIELDS = [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }, { key: "status", label: "Status" }, { key: "value", label: "Valor", type: "number" }];

const RECEBER_TABS = ["Atualizar", "Tratamentos à Enviar", "Manutenções à Enviar", "Parcelas de Convênio"];

type AgrRow = { id: string; name: string; kind: string; status: string; value: unknown };

function ConveniosReceber({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState("Atualizar");
  const [rows, setRows] = useState<AgrRow[]>([]);
  const [done, setDone] = useState(false);
  const [selAllReceber, setSelAllReceber] = useState(false);
  const [selAllCancelar, setSelAllCancelar] = useState(false);

  async function filtrar() {
    const r = await fetch("/api/crud/agreements?q=&page=1");
    const j = await r.json().catch(() => ({ rows: [] }));
    setRows(j.rows || []);
    setDone(true);
  }

  return (
    <InlineBlock title="Convênios Receber" onBack={onClose}>
      <div className="flex gap-6 border-b flex-wrap">
        {RECEBER_TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={tab === t ? "pb-2 border-b-2 border-blue-600 text-blue-600 font-semibold" : "pb-2 text-slate-500"}>{t}</button>
        ))}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 2xl:grid-cols-8 gap-3 mt-4 items-end text-sm">
        <label className="block font-medium text-slate-700">Início<input defaultValue={daysAgoBR(30)} className="input-box mt-1 w-full" /></label>
        <label className="block font-medium text-slate-700">Fim<input defaultValue={todayBR()} className="input-box mt-1 w-full" /></label>
        <label className="block font-medium text-slate-700">Convênio<select className="input-box mt-1 w-full"><option>Todos</option><option>Dentalvidas</option><option>Oralvidas</option></select></label>
        <label className="block font-medium text-slate-700">Tp Tratamento<select className="input-box mt-1 w-full"><option>Todos</option><option>Clínica Geral</option><option>Ortodontia</option></select></label>
        <label className="block font-medium text-slate-700">Filial<select className="input-box mt-1 w-full"><option>OralDents - Arcos</option><option>OralDents - Bambui</option><option>OralDents - Formiga</option><option>OralDents - Piumhi</option></select></label>
        <label className="block font-medium text-slate-700">Paciente<select className="input-box mt-1 w-full"><option>Todos</option></select></label>
        <label className="block font-medium text-slate-700">Data Ação<input defaultValue={todayBR()} className="input-box mt-1 w-full" /></label>
        <button className="btn-primary text-sm w-full" onClick={filtrar}>Filtrar</button>
      </div>
      <div className="flex gap-6 mt-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={selAllReceber} onChange={(e) => setSelAllReceber(e.target.checked)} /> Seleciona Todos a Receber</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={selAllCancelar} onChange={(e) => setSelAllCancelar(e.target.checked)} /> Seleciona Todos a Cancelar</label>
      </div>
      {!done ? (
        <p className="text-slate-500 text-center py-10">Aplique os filtros e clique em Filtrar.</p>
      ) : rows.length === 0 ? (
        <p className="text-slate-500 text-center py-10">Nenhum registro encontrado no período.</p>
      ) : (
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-sm">
            <thead className="table-head"><tr>
              <th>Receber</th><th>Unidade</th><th>Envio</th><th>Convênio</th><th>Tp Tratamento</th>
              <th>Paciente/Tratamento/Tipo</th><th>Inter./Região</th><th>Valor Proc.</th><th>Receber Pac</th>
              <th>Receber Convênio</th><th>Glosa</th><th>Tipo</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b">
                  <td className="px-3 py-2"><input type="checkbox" checked={selAllReceber} readOnly /></td>
                  <td className="px-3 py-2">OralDents - Arcos</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">{r.name}</td>
                  <td className="px-3 py-2">{r.kind}</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">{brl(Number(r.value ?? 0))}</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">{brl(Number(r.value ?? 0))}</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">{r.kind}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
          <CrudTable model="agreements" columns={AGR_COLS} createLabel="Novo Convênio" fields={AGR_FIELDS} />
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
