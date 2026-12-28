"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "./SectionHeader";
import VoltarButton from "./VoltarButton";
import CrudTable from "./CrudTable";
import ClienteDetalhes from "./ClienteDetalhes";
import NovoClienteForm, { type ClientRow } from "./NovoClienteForm";
import { toast } from "@/lib/toast";

const CLIENT_COLS = [
  { key: "name", label: "Nome" },
  { key: "cpfCnpj", label: "CPF / CNPJ" },
  { key: "phone", label: "Telefone" },
  { key: "email", label: "E-mail" },
  { key: "city", label: "Cidade" },
];

/** Clientes é tabela direto: a busca da própria tabela seleciona o
 *  cliente (nome, CPF, e-mail ou telefone) e o botão "Novo Cliente"
 *  cadastra. Clicar na linha mostra os
 *  dados; criar/editar abre a ficha completa no painel lateral. */
export default function ClientesHub({ userName }: { userName: string }) {
  const searchParams = useSearchParams();
  const [formOpen, setFormOpen] = useState(false);
  // Ação rápida do dashboard: /oraldents/clientes?novo=1 já abre a ficha.
  useEffect(() => {
    if (searchParams.get("novo") === "1") { setEditClient(null); setFormOpen(true); }
  }, [searchParams]);
  const [editClient, setEditClient] = useState<ClientRow | null>(null);
  const [viewClient, setViewClient] = useState<ClientRow | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  function closeForm() {
    setFormOpen(false);
    setEditClient(null);
  }

  return (
    <div>
      <SectionHeader title="Clientes" icon={<ModuleIcon slug="clientes" size={20} />} subtitle="Busque, cadastre, edite ou exclua um cliente." />
      <div className="card p-5 sm:p-6 animate-fade-up">
        <CrudTable
          model="clients"
          columns={CLIENT_COLS}
          createLabel="Novo Cliente"
          refreshKey={refreshKey}
          onCreate={() => { setEditClient(null); setFormOpen(true); }}
          onViewRow={(row) => setViewClient(row as ClientRow)}
          onEditRow={(row) => { setEditClient(row as ClientRow); setFormOpen(true); }}
        />
      </div>
      <VoltarButton />

      {viewClient && (
        <ClienteDetalhes
          client={viewClient}
          onClose={() => setViewClient(null)}
          onEdit={() => { setEditClient(viewClient); setViewClient(null); setFormOpen(true); }}
        />
      )}
      {formOpen && (
        <NovoClienteForm
          initial={editClient}
          userName={userName}
          onClose={closeForm}
          onSaved={() => {
            setRefreshKey((k) => k + 1);
            toast(editClient ? "Cliente atualizado." : "Cliente cadastrado.");
            closeForm();
          }}
        />
      )}
    </div>
  );
}
