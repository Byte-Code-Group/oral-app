"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, MapPin, Menu, Search } from "lucide-react";
import { MODULES } from "@/lib/modules";
import { ModuleIcon } from "@/components/icons";

/** Topbar do app: hamburger, busca rápida de módulos, PT, seletor de
 *  unidade e avatar do usuário com popup (conta/sair). */

export type TopbarUnit = { id: string; name: string };

export default function Topbar({ userName, units, currentUnitId, onMenu }: { userName: string; units: TopbarUnit[]; currentUnitId: string | null; onMenu: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [unitOpen, setUnitOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const currentUnit = units.find((u) => u.id === currentUnitId) ?? units[0];
  const results = q.trim()
    ? MODULES.filter((m) => m.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8)
    : [];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setSearchOpen(false); setUnitOpen(false); setUserOpen(false); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function openModule(slug: string, href?: string) {
    router.push(href ?? `/oraldents/${slug}`);
    setQ("");
    setSearchOpen(false);
    searchRef.current?.blur();
  }

  async function switchUnit(id: string) {
    if (switching || id === currentUnitId) { setUnitOpen(false); return; }
    setSwitching(true);
    try {
      await fetch("/api/auth/select-unit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unitId: id }) });
      window.location.reload();
    } catch { setSwitching(false); }
  }

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 h-[68px] flex items-center gap-3 px-4 sm:px-6 shrink-0">
      <button
        onClick={onMenu}
        aria-label="Abrir ou fechar menu"
        title="Menu"
        className="w-10 h-10 rounded-xl text-slate-600 hover:bg-slate-100 flex items-center justify-center shrink-0"
      >
        <Menu size={22} />
      </button>

      <div className="relative flex-1 max-w-md">
        <div className="relative">
          <input
            ref={searchRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSearchOpen(true); }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 150)}
            placeholder="Buscar módulo..."
            aria-label="Buscar módulo"
            className="w-full h-10 rounded-xl px-3 pl-10 text-sm bg-slate-100 text-slate-800 placeholder-slate-400 outline-none border border-transparent focus:bg-white focus:border-blue-600"
          />
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true"><Search size={17} /></span>
        </div>
        {searchOpen && q.trim() !== "" && (
          <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
            {results.length === 0 ? (
              <div className="px-4 py-3 text-sm text-slate-500">Nenhum módulo encontrado.</div>
            ) : results.map((m) => (
              <button
                key={m.slug}
                onMouseDown={(e) => { e.preventDefault(); openModule(m.slug, m.href); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-blue-50 text-left"
              >
                <span className="text-blue-600 inline-flex" aria-hidden="true"><ModuleIcon slug={m.slug} size={18} /></span>
                <span className="flex-1 min-w-0">
                  <span className="block text-sm text-slate-800 truncate">{m.name}</span>
                  <span className="block text-xs text-slate-500 truncate">{m.desc}</span>
                </span>
                {m.newTab && <span className="text-slate-400 text-sm" aria-hidden="true">↗</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1" />

      <span className="hidden sm:flex items-center gap-1 text-sm text-slate-600 shrink-0"><span aria-hidden="true">🇧🇷</span> PT <span className="text-[10px]">▾</span></span>

      <div className="relative shrink-0">
        <button
          onClick={() => { setUnitOpen((v) => !v); setUserOpen(false); }}
          aria-label="Trocar de unidade"
          title="Trocar de unidade"
          className="flex items-center gap-2 h-10 px-3 rounded-xl text-sm text-slate-700 hover:bg-slate-100 max-w-[220px]"
        >
          <span className="text-blue-600 inline-flex shrink-0" aria-hidden="true"><MapPin size={17} /></span>
          <span className="truncate hidden md:inline">{currentUnit?.name ?? "OralDents - Arcos"}</span>
          <span className="text-slate-400 inline-flex" aria-hidden="true"><ChevronDown size={15} /></span>
        </button>
        {unitOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setUnitOpen(false)} aria-hidden="true" />
            <div className="absolute right-0 mt-2 w-[280px] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50">
              <div className="px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Trocar de unidade</div>
              {units.length === 0 && <div className="px-4 pb-3 text-sm text-slate-500">Nenhuma unidade cadastrada.</div>}
              {units.map((u) => (
                <button
                  key={u.id}
                  onClick={() => switchUnit(u.id)}
                  className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left hover:bg-blue-50 ${u.id === currentUnitId ? "text-blue-700 font-medium" : "text-slate-700"}`}
                >
                  <span className="flex-1 truncate">{u.name}</span>
                  {u.id === currentUnitId && <Check size={16} aria-hidden="true" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="relative shrink-0">
        <button
          onClick={() => { setUserOpen((v) => !v); setUnitOpen(false); }}
          aria-label="Conta do usuário"
          title={userName}
          className="flex items-center gap-2.5 rounded-xl hover:bg-slate-100 p-1.5"
        >
          <span className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-base">{userName.charAt(0).toUpperCase()}</span>
          <span className="hidden lg:block text-sm text-slate-800 max-w-[120px] truncate">{userName}</span>
        </button>
        {userOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setUserOpen(false)} aria-hidden="true" />
            <div className="absolute right-0 mt-2 w-[250px] bg-white text-slate-800 border border-slate-200 rounded-2xl p-5 shadow-2xl z-50 flex flex-col items-center">
              <button onClick={() => setUserOpen(false)} aria-label="Fechar" className="absolute top-3 right-3 w-7 h-7 rounded-full border border-slate-300 text-slate-500 flex items-center justify-center text-base leading-none">×</button>
              <span className="w-[70px] h-[70px] rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-[28px] mt-2">{userName.charAt(0).toUpperCase()}</span>
              <div className="text-lg mt-3 text-slate-900">{userName}</div>
              <div className="text-[15px] text-slate-500">Oraldents</div>
              <Link href="/oraldents/configuracoes?aba=Sistema" onClick={() => setUserOpen(false)} className="mt-4 w-[190px] h-[45px] bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-semibold hover:bg-blue-700">Gerenciar sua conta</Link>
              <form action="/api/auth/logout" method="post" className="mt-3">
                <button className="flex items-center gap-2 text-slate-700 text-base">
                  <span className="text-blue-600 text-lg" aria-hidden="true">⇥</span> Sair
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
