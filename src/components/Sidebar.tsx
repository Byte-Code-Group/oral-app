"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, ChevronLeft, Search } from "lucide-react";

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

  if (!open) {
    return (
      <aside className="w-[85px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0 items-center">
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          title="Abrir menu"
          className="mt-8 w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow hover:bg-blue-700"
        >
          <Menu size={20} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="w-[330px] shrink-0 bg-white text-slate-800 border-r border-slate-200 flex flex-col h-screen sticky top-0 relative">
      <button
        onClick={() => setOpen(false)}
        aria-label="Fechar menu"
        title="Fechar menu"
        className="absolute -right-5 top-7 w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg z-10 hover:bg-blue-700"
      >
        <ChevronLeft size={22} />
      </button>

      <div className="px-8 pt-10 text-[28px] font-light leading-none text-slate-900">Oraldents</div>

      <div className="px-8 mt-10">
        <div className="text-lg mb-2 text-slate-700">Unidades</div>
        <div className="relative">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Qual a unidade desejada?"
            className="w-full h-[45px] rounded-xl px-3 pr-10 text-slate-800 placeholder-slate-400 text-base outline-none bg-white border border-slate-300 focus:border-blue-600"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"><Search size={18} /></span>
        </div>
        {q.trim() !== "" && (
          <div className="bg-white text-slate-800 rounded-xl mt-2 shadow-lg border border-slate-200 overflow-hidden">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-sm text-slate-500">Nenhuma unidade encontrada.</div>
            ) : filtered.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-3 py-2.5 hover:bg-blue-50">
                <button onClick={() => switchUnit(u.id)} className="text-left text-base flex-1">{u.name}</button>
                <button onClick={() => toggleFav(u.id)} aria-label="Favoritar unidade" title="Favoritar unidade" className={favs.includes(u.id) ? "text-yellow-500 text-xl leading-none" : "text-slate-300 text-xl leading-none"}>★</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="px-8 mt-9">
        <div className="text-lg text-slate-700"><span className="mr-2" aria-hidden="true">☆</span>Unidades favoritas</div>
        {favUnits.length === 0 ? (
          <div className="text-[15px] text-slate-500 mt-1 leading-snug">Selecione até três<br />unidades favoritas</div>
        ) : (
          <ul className="mt-2 space-y-1">
            {favUnits.map((u) => (
              <li key={u.id} className="flex items-center justify-between">
                <button onClick={() => switchUnit(u.id)} className="text-[15px] text-slate-600 text-left hover:text-blue-600">{u.name}</button>
                <button onClick={() => toggleFav(u.id)} aria-label="Remover dos favoritos" className="text-yellow-400 text-lg leading-none">★</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <a href="https://centraldofranqueado.com.br/" target="_blank" rel="noreferrer" className="px-8 mt-9 text-lg flex items-center gap-3 text-slate-700 hover:text-blue-600">
        <span className="inline-flex w-6 h-6 items-center justify-center" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z" strokeLinejoin="round" /></svg>
        </span>
        Central de Atendimento
      </a>

      <div className="mt-auto px-8 pb-6 pt-10 relative">
        <button onClick={() => setShowUser(!showUser)} className="flex items-center gap-4 w-full text-left">
          <span className="w-[70px] h-[70px] rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[28px] shrink-0">{userName.charAt(0).toUpperCase()}</span>
          <span>
            <span className="block text-lg leading-tight text-slate-900">{userName}</span>
            <span className="block text-[15px] text-slate-500 leading-tight mt-0.5">Oraldents</span>
          </span>
        </button>
        {showUser && (
          <div className="absolute left-full bottom-6 ml-3 w-[250px] h-[280px] bg-white text-slate-800 border border-slate-200 rounded-2xl p-5 shadow-2xl z-20 flex flex-col items-center">
            <button onClick={() => setShowUser(false)} aria-label="Fechar" className="absolute top-3 right-3 w-7 h-7 rounded-full border border-slate-300 text-slate-500 flex items-center justify-center text-base leading-none">×</button>
            <span className="w-[70px] h-[70px] rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[28px] mt-2">{userName.charAt(0).toUpperCase()}</span>
            <div className="text-lg mt-3 text-slate-900">{userName}</div>
            <div className="text-[15px] text-slate-500">Oraldents</div>
            <Link href="/oraldents/configuracoes?aba=Sistema" className="mt-4 w-[190px] h-[45px] bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-semibold hover:bg-blue-700">Gerenciar sua conta</Link>
            <form action="/api/auth/logout" method="post" className="mt-3">
              <button className="flex items-center gap-2 text-slate-700 text-base">
                <span className="text-blue-600 text-lg" aria-hidden="true">⇥</span> Sair
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
