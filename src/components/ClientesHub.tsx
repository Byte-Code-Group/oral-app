"use client";
import { useState } from "react";
import { ModuleIcon } from "@/components/icons";
import SectionHeader from "./SectionHeader";
import VoltarButton from "./VoltarButton";
import NovoClienteForm, { type ClientRow } from "./NovoClienteForm";
import SelecionarClienteModal from "./SelecionarClienteModal";

function PersonIcon({ variant }: { variant: "plus" | "search" }) {
  return (
    <svg width="52" height="52" viewBox="0 0 52 52" fill="none" aria-hidden="true">
      <circle cx="22" cy="15" r="8" stroke="#2563EB" strokeWidth="2.5" />
      <path d="M6 44c0-9 7-15 16-15s16 6 16 15" stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round" />
      {variant === "plus" ? (
        <g stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round">
          <path d="M44 8v12" /><path d="M38 14h12" />
        </g>
      ) : (
        <g stroke="#2563EB" strokeWidth="2.5" strokeLinecap="round">
          <circle cx="41" cy="37" r="7" /><path d="M46 42l5 5" />
        </g>
      )}
    </svg>
  );
}

export default function ClientesHub({ userName }: { userName: string }) {
  const [view, setView] = useState<"hub" | "novo" | "selecionar">("hub");
  const [editClient, setEditClient] = useState<ClientRow | null>(null);

  function saved() {
    setView("hub");
    setEditClient(null);
  }

  return (
    <div>
      <SectionHeader title="Clientes" icon={<ModuleIcon slug="clientes" size={20} />} />
      <div className="flex gap-5 flex-wrap">
        <button
          onClick={() => setView("novo")}
          className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center gap-3 hover:bg-blue-50 hover:border-blue-200 transition-colors"
          style={{ width: 160, height: 160 }}
        >
          <PersonIcon variant="plus" />
          <span className="text-slate-900 text-center leading-snug" style={{ fontSize: 16 }}>Cadastrar<br />Novo Cliente</span>
        </button>
        <button
          onClick={() => setView("selecionar")}
          className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center gap-3 hover:bg-blue-50 hover:border-blue-200 transition-colors"
          style={{ width: 160, height: 160 }}
        >
          <PersonIcon variant="search" />
          <span className="text-slate-900 text-center leading-snug" style={{ fontSize: 16 }}>Selecionar<br />Cliente</span>
        </button>
      </div>
      <VoltarButton />

      {view === "novo" && (
        <NovoClienteForm
          initial={editClient}
          userName={userName}
          onClose={() => { setEditClient(null); setView("hub"); }}
          onSaved={saved}
        />
      )}
      {view === "selecionar" && (
        <SelecionarClienteModal
          onClose={() => setView("hub")}
          onSelect={(c) => { setEditClient(c); setView("novo"); }}
        />
      )}
    </div>
  );
}
