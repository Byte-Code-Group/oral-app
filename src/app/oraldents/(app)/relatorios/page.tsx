"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ModuleIcon } from "@/components/icons";
import { RELATORIOS_TABS as TABS } from "@/lib/modules";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import InlineBlock from "@/components/InlineBlock";
import ReportView from "@/components/ReportView";

const MODEL_BY_TAB: Record<string, string> = {
  "Captação": "leads",
  "Agendamentos": "appointments",
  "Orç/Tratamentos": "clients",
  "Financeiro": "financialTransactions",
  "Telefonia/SMS": "smsCampaigns",
  "SMS": "smsCampaigns",
  "Autorizações": "users",
  "Estoque": "stockProducts",
};

function RelatoriosPage() {
  const [tab, setTab] = useState("Captação");
  const [block, setBlock] = useState<string | null>(null);

  const sp = useSearchParams();
  // Subaba da sidebar (?aba=Aba ou ?sub=Bloco) abre direto no lugar certo.
  useEffect(() => {
    const aba = sp.get("aba");
    const sub = sp.get("sub");
    if (aba && TABS[aba]) { setTab(aba); setBlock(null); return; }
    if (sub) {
      const found = Object.entries(TABS).find(([, blocks]) => blocks.includes(sub));
      if (found) { setTab(found[0]); setBlock(sub); }
    }
  }, [sp]);

  return (
    <div>
      <SectionHeader title="Relatórios" icon={<ModuleIcon slug="relatorios" size={20} />} />
      <div className="tab-group flex-wrap">
        {Object.keys(TABS).map((k) => (
          <button key={k} onClick={() => { setTab(k); setBlock(null); }}
            className={`tab-pill ${tab === k ? "active" : ""}`}>
            {k}
          </button>
        ))}
      </div>
      {block ? (
        <div className="mt-6">
          <InlineBlock title={block} onBack={() => setBlock(null)}>
            <ReportView block={block} model={MODEL_BY_TAB[tab]} />
          </InlineBlock>
          <VoltarButton />
        </div>
      ) : (
        <div className="mt-6">
          <BlockHub blocks={TABS[tab]} onSelect={setBlock} />
          <VoltarButton />
        </div>
      )}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function RelatoriosPageWrapper() {
  return (
    <Suspense>
      <RelatoriosPage />
    </Suspense>
  );
}
