
"use client";
import { useState } from "react";
import Link from "next/link";
export default function Sidebar({ unitName, userName }: { unitName: string; userName: string }) {
  const [open, setOpen] = useState(true);
  const [showUser, setShowUser] = useState(false);
  const [q, setQ] = useState("");
  if (!open) return <button onClick={() => setOpen(true)} className="bg-primary text-white px-3 py-2 rounded m-2 text-sm">Abrir menu</button>;
  return (
    <aside className="w-64 shrink-0 bg-primary text-white flex flex-col min-h-screen">
      <div className="p-4 text-xl font-light">Oraldents</div>
      <div className="px-4"><div className="text-sm opacity-80 mb-1">Unidades</div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qual a unidade desejada?" className="w-full rounded px-2 py-1.5 text-gray-800 text-sm" />
        {q && <div className="text-xs mt-1 opacity-80">Buscando por “{q}” nas unidades…</div>}
      </div>
      <div className="px-4 mt-4 text-sm"><span className="text-yellow-300">★</span> Unidades favoritas
        <div className="text-xs opacity-80 mt-1">Selecione até três unidades favoritas</div>
      </div>
      <a href="https://centraldofranqueado.com.br/" target="_blank" rel="noreferrer" className="px-4 mt-4 text-sm underline">Central de Atendimento</a>
      <Link href="/oraldents/inicio" className="px-4 mt-2 text-sm">Menu inicial</Link>
      <button onClick={() => setOpen(false)} className="px-4 mt-4 text-sm text-left opacity-80">Fechar menu</button>
      <div className="mt-auto p-4 relative">
        <button onClick={() => setShowUser(!showUser)} className="flex items-center gap-2 w-full text-left">
          <span className="w-9 h-9 rounded-full bg-magenta flex items-center justify-center font-bold">G</span>
          <span><span className="block text-sm">{userName}</span><span className="block text-xs opacity-80">Oraldents</span></span>
        </button>
        {showUser && (
          <div className="absolute bottom-20 left-4 right-4 bg-primaryDark border border-magenta rounded-lg p-4 shadow">
            <div className="flex items-center gap-2"><span className="w-10 h-10 rounded-full bg-magenta flex items-center justify-center">G</span><div><div>{userName}</div><div className="text-xs opacity-80">Oraldents</div></div></div>
            <Link href="/oraldents/configuracoes?aba=Sistema" className="block mt-3 text-sm bg-white text-primary rounded px-3 py-1.5 text-center">Gerenciar sua conta</Link>
            <form action="/api/auth/logout" method="post" className="mt-2"><button className="w-full text-sm bg-white text-primary rounded px-3 py-1.5">Sair</button></form>
            <form action="/api/auth/logout" method="post" className="mt-1"><button className="w-full text-xs opacity-80">Sair da sessão</button></form>
          </div>
        )}
        <div className="text-xs opacity-70 mt-2">Você está em: {unitName}</div>
      </div>
    </aside>
  );
}
