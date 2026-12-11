"use client";
import { useEffect, useState } from "react";
import { ModuleIcon } from "@/components/icons";
import { usePageParam } from "@/lib/usePageParam";
import SectionHeader from "./SectionHeader";
import VoltarButton from "./VoltarButton";
import CrudTable from "./CrudTable";
import NovoClienteForm, { type ClientRow } from "./NovoClienteForm";
import SelecionarClienteModal from "./SelecionarClienteModal";

const CLIENT_COLS = [
  { key: "name", label: "Nome" },
  { key: "cpfCnpj", label: "CPF / CNPJ" },
  { key: "phone", label: "Telefone" },
  { key: "email", label: "E-mail" },
  { key: "city", label: "Cidade" },
];

/** Clientes é tabela direto: busca, criar, editar (lápis ou clique na
 *  linha) e excluir. Criar/editar abre a ficha completa no painel
 *  lateral. A subaba "Selecionar Cliente" abre a busca rápida. */
export default function ClientesHub({ userName }: { userName: string }) {
  const [formOpen, setFormOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [editClient, setEditClient] = useState<ClientRow | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sub, setSub] = usePageParam("sub", ["Cadastrar Novo Cliente", "Selecionar Cliente"]);

  // Subaba da sidebar abre direto na ação de cliente.
  useEffect(() => {
    if (sub === "Cadastrar Novo Cliente") { setEditClient(null); setFormOpen(true); }
    else if (sub === "Selecionar Cliente") setSearchOpen(true);
  }, [sub]);

  function closeAll() {
    setFormOpen(false);
    setSearchOpen(false);
    setEditClient(null);
    setSub(null);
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
          onEditRow={(row) => { setEditClient(row as ClientRow); setFormOpen(true); }}
        />
      </div>
      <VoltarButton />

      {formOpen && (
        <NovoClienteForm
          initial={editClient}
          userName={userName}
          onClose={closeAll}
          onSaved={() => { setRefreshKey((k) => k + 1); closeAll(); }}
        />
      )}
      {searchOpen && (
        <SelecionarClienteModal
          onClose={closeAll}
          onSelect={(c) => { setSearchOpen(false); setEditClient(c); setFormOpen(true); }}
        />
      )}
    </div>
  );
}
