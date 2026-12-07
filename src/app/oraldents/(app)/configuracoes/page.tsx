
"use client";
import { useState } from "react";
import CrudTable from "@/components/CrudTable";
const TABS: Record<string, { blocks: string[]; model: string; cols: { key: string; label: string }[]; fields: { key: string; label: string; type?: string }[] }> = {
  "Clínica": { blocks: ["Dados da Clínica","Unidades","Unidade/Contrato","Especialidades","Profissionais","Convênios","Convênio/Procedimentos","Motivos de Falta","Plano de Metas","Horário de Atendimento","Origens"], model: "specialties", cols: [{ key: "name", label: "Nome" }], fields: [{ key: "name", label: "Nome" }] },
  "Agenda": { blocks: ["Cadeiras","Agenda"], model: "chairs", cols: [{ key: "name", label: "Nome" }], fields: [{ key: "name", label: "Nome" }] },
  "Procedimentos": { blocks: ["Cadastro de Procedimentos","Itens de Procedimentos","Tabelas de Preços","Procedimentos por Cadeira","Procedimentos/Origens","Cadastro de Pacotes","Cadastro de Avaliações","Cadastro de Kits","Cadastro de Categorias de Procedimentos","Cadastro de Avaliações Odonto","Cadastro de Avaliações Orto","Cadastro de Avaliações Prótese","Cadastro de Avaliações Implante","Motivos de Desistência"], model: "procedures", cols: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço" }], fields: [{ key: "name", label: "Nome" }, { key: "category", label: "Categoria" }, { key: "price", label: "Preço", type: "number" }] },
  "Sistema": { blocks: ["Cadastro de Usuários","Cadastro de Perfis de Usuário","Usuário/Unidade","Troca de Unidade","Troca de Senha"], model: "users", cols: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }], fields: [{ key: "username", label: "Usuário" }, { key: "displayName", label: "Nome" }] },
  "Rotinas Diárias": { blocks: ["Campanha SMS","Modelos de Mensagem","Contextos"], model: "smsCampaigns", cols: [{ key: "name", label: "Nome" }, { key: "status", label: "Status" }], fields: [{ key: "name", label: "Nome" }, { key: "message", label: "Mensagem" }, { key: "status", label: "Status" }] },
};
const MODEL_BY_BLOCK: Record<string, string> = { "Especialidades": "specialties", "Profissionais": "professionals", "Cadeiras": "chairs", "Tabelas de Preços": "priceTables", "Cadastro de Pacotes": "packages", "Cadastro de Avaliações": "evaluations", "Cadastro de Avaliações Odonto": "evaluations", "Cadastro de Avaliações Orto": "evaluations", "Cadastro de Avaliações Prótese": "evaluations", "Cadastro de Avaliações Implante": "evaluations", "Convênios": "agreements", "Modelos de Mensagem": "messageTemplates", "Campanha SMS": "smsCampaigns" };
export default function ConfigPage() {
  const [tab, setTab] = useState("Clínica");
  const [block, setBlock] = useState<string | null>(null);
  const t = TABS[tab];
  const model = (block && MODEL_BY_BLOCK[block]) || t.model;
  return (
    <div className="bg-white rounded-lg p-6 min-h-[70vh]">
      <div className="flex justify-between items-center"><h1 className="text-2xl text-primary">Configurações</h1><a href="/oraldents/inicio" className="btn-ghost text-sm">Voltar para o Menu Inicial</a></div>
      <div className="flex gap-4 mt-4 border-b flex-wrap">{Object.keys(TABS).map((k) => (<button key={k} onClick={() => { setTab(k); setBlock(null); }} className={tab === k ? "pb-2 border-b-2 border-magenta text-primary font-semibold" : "pb-2 text-muted"}>{k}</button>))}</div>
      {block ? (<div className="mt-4"><button className="btn-ghost mb-4" onClick={() => setBlock(null)}>← Voltar</button><h2 className="text-lg text-primary mb-3">{block}</h2>
        {block === "Troca de Unidade" ? <p className="text-muted"><a href="/oraldents/selecionar-unidade" className="text-primary underline">Abrir seleção de unidade</a></p>
        : block === "Troca de Senha" ? <p className="text-muted">A troca de senha é feita pelo administrador em Cadastro de Usuários. A senha de teste é Admin@123 — troque após a instalação.</p>
        : block === "Dados da Clínica" ? <p className="text-muted">Clínica: Oraldents — dados cadastrados no seed. Edite em Unidades e Especialidades.</p>
        : <CrudTable model={model} columns={t.cols} createLabel="Novo" fields={t.fields} title={block} />}</div>)
      : (<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">{t.blocks.map((b) => (<button key={b} onClick={() => setBlock(b)} className="card p-5 text-left hover:border-magenta"><span className="text-primary">{b}</span></button>))}</div>)}
    </div>
  );
}
