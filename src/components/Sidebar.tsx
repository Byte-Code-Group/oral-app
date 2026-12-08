"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

export type SidebarUnit = { id: string; name: string };

const FAV_KEY = "oral-fav-units";

export default function Sidebar({ unitName, userName, units }: { unitName: string; userName: string; units: SidebarUnit[] }) {
  const [open, setOpen] = useState(true);
  const [showUser, setShowUser] = useState(false);
  const [q, setQ] = useState("");
  const [favs, setFavs] = useState<string[]>([]);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    try { setFavs(JSON.parse(localStorage.getItem(FAV_KEY) || "[]")); } catch { setFavs([]); }
  }, []);

  function saveFavs(next: string[]) {
    setFavs(next);
    try { localStorage.setItem(FAV_KEY, JSON.stringify(next)); } catch { /* sem armazenamento */ }
  }

  function toggleFav(id: string) {
    if (favs.includes(id)) saveFavs(favs.filter((f) => f !== id));
    else if (favs.length >= 3) alert("Selecione até três unidades favoritas.");
    else saveFavs([...favs, id]);
  }

  async function switchUnit(id: string) {
    if (switching) return;
    setSwitching(true);
    try {
      await fetch("/api/auth/select-unit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unitId: id }) });
      window.location.reload();
    } catch { setSwitching(false); }
  }

  const filtered = q.trim()
    ? units.filter((u) => u.name.toLowerCase().includes(q.trim().toLowerCase()))
    : [];
  const favUnits = units.filter((u) => favs.includes(u.id));

  if (!open) return <button onClick={() => setOpen(true)} className="bg-primary text-white px-4 py-2.5 rounded-lg m-3 text-base">☰ Abrir menu</button>;

  return (
    <aside className="w-72 shrink-0 bg-primary text-white flex flex-col min-h-screen">
      <div className="px-6 pt-6 text-[28px] font-light leading-none">Oraldents</div>

      <div className="px-6 mt-8">
        <div className="text-lg mb-2">Unidades</div>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Qual a unidade desejada?"
          className="w-full rounded-lg px-3 py-3 text-gray-800 text-base outline-none border-2 border-[#4a0e4e] focus:border-magenta"
        />
        {q.trim() !== "" && (
          <div className="bg-white text-gray-800 rounded-lg mt-2 shadow-lg overflow-hidden">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-sm text-muted">Nenhuma unidade encontrada.</div>
            ) : filtered.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-3 py-2.5 hover:bg-gray-100">
                <button onClick={() => switchUnit(u.id)} className="text-left text-base flex-1">{u.name}</button>
                <button onClick={() => toggleFav(u.id)} aria-label="Favoritar unidade" title="Favoritar unidade" className={favs.includes(u.id) ? "text-yellow-500 text-xl leading-none" : "text-gray-300 text-xl leading-none"}>★</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-6 mt-7">
        <div className="text-lg"><span className="text-yellow-400 mr-1">★</span> Unidades favoritas</div>
        {favUnits.length === 0 ? (
          <div className="text-[15px] text-white/80 mt-1">Selecione até três unidades favoritas</div>
        ) : (
          <ul className="mt-2 space-y-1">
            {favUnits.map((u) => (
              <li key={u.id} className="flex items-center justify-between">
                <button onClick={() => switchUnit(u.id)} className="text-[15px] text-white/90 text-left hover:underline">{u.name}</button>
                <button onClick={() => toggleFav(u.id)} aria-label="Remover dos favoritos" className="text-yellow-400 text-lg leading-none">★</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <a href="https://centraldofranqueado.com.br/" target="_blank" rel="noreferrer" className="px-6 mt-7 text-lg underline">Central de Atendimento</a>
      <Link href="/oraldents/inicio" className="px-6 mt-5 text-lg">Menu inicial</Link>
      <button onClick={() => setOpen(false)} className="px-6 mt-7 text-lg text-left text-white/90">Fechar menu</button>

      <div className="mt-auto px-6 pb-5 pt-10 relative">
        <button onClick={() => setShowUser(!showUser)} className="flex items-center gap-3 w-full text-left">
          <span className="w-11 h-11 rounded-full bg-magenta flex items-center justify-center font-bold text-lg shrink-0">{userName.charAt(0).toUpperCase()}</span>
          <span>
            <span className="block text-lg leading-tight">{userName}</span>
            <span className="block text-[15px] text-white/80 leading-tight">Oraldents</span>
          </span>
        </button>
        {showUser && (
          <div className="absolute bottom-24 left-6 right-6 bg-primaryDark border border-magenta rounded-lg p-4 shadow-xl">
            <div className="flex items-center gap-2">
              <span className="w-10 h-10 rounded-full bg-magenta flex items-center justify-center">{userName.charAt(0).toUpperCase()}</span>
              <div><div>{userName}</div><div className="text-xs text-white/80">Oraldents</div></div>
            </div>
            <Link href="/oraldents/configuracoes?aba=Sistema" className="block mt-3 text-sm bg-white text-primary rounded px-3 py-2 text-center">Gerenciar sua conta</Link>
            <form action="/api/auth/logout" method="post" className="mt-2"><button className="w-full text-sm bg-white text-primary rounded px-3 py-2">Sair</button></form>
            <form action="/api/auth/logout" method="post" className="mt-1"><button className="w-full text-xs text-white/80 py-1">Sair da sessão</button></form>
          </div>
        )}
        <div className="text-[13px] text-white/80 mt-3">Você está em: {unitName}</div>
      </div>
    </aside>
  );
}
