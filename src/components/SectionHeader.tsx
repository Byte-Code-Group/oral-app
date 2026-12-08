"use client";
import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import Link from "next/link";

/** Cabeçalho padrão das telas de módulo: breadcrumb + título navy negrito
 *  com underline rosa e ícone da seção, PT e "Você está em" à direita. */
export default function SectionHeader({ title, icon, unitName }: { title: string; icon?: React.ReactNode; unitName?: string }) {
  const [unit, setUnit] = useState(unitName ?? "OralDents - Arcos");
  useEffect(() => {
    if (unitName) return;
    fetch("/api/auth/unit").then((r) => r.json()).then((j) => { if (j?.name) setUnit(j.name); }).catch(() => {});
  }, [unitName]);
  return (
    <div className="mb-6">
      <div className="flex items-start justify-between gap-4">
        <Link href="/oraldents/inicio" className="text-[13px] text-gray-500 hover:text-primary">← Menu Inicial › {title}</Link>
        <div className="flex items-start gap-4 shrink-0">
          <span className="text-[13px] text-gray-700 flex items-center gap-1 pt-0.5"><span aria-hidden="true">🇧🇷</span> PT <span className="text-[10px]">▾</span></span>
          <span className="flex items-start gap-1">
            <span className="text-magenta leading-none pt-0.5 inline-flex" aria-hidden="true"><MapPin size={13} /></span>
            <span>
              <span className="block text-[11px] text-gray-500">Você está em:</span>
              <span className="block text-[13px] text-gray-800">{unit}</span>
            </span>
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 mt-3">
        {icon && <span className="text-magenta text-xl leading-none" aria-hidden="true">{icon}</span>}
        <h1 className="text-navy font-bold border-b-2 border-magenta pb-1" style={{ fontSize: 18 }}>{title}</h1>
      </div>
    </div>
  );
}
