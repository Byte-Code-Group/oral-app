"use client";
import { ArrowUpRight } from "lucide-react";
import { BlockIcon } from "./icons";

export type HubBlock = { name: string; icon?: string; key?: string };

/** Grade de blocos de um módulo: cartões todos da mesma altura
 *  (auto-rows-fr + h-full), ícone sempre no topo e título reservando
 *  2 linhas — nome curto e nome longo alinham igual. Responsiva
 *  (2 colunas no celular → até 6 no desktop largo), gap único e
 *  entrada em cascata. */
export default function BlockHub({ blocks, onSelect }: { blocks: (string | HubBlock)[]; onSelect: (name: string) => void }) {
  return (
    <div className="stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 auto-rows-fr">
      {blocks.map((b, i) => {
        const name = typeof b === "string" ? b : b.name;
        const key = (typeof b === "string" ? undefined : b.key) ?? `${name}-${i}`;
        return (
          <button
            key={key}
            onClick={() => onSelect(name)}
            className="card card-hover group relative flex h-full min-h-[136px] flex-col items-start gap-3 p-5 text-left"
          >
            <span className="flex w-full shrink-0 items-start justify-between">
              <span className="icon-tile w-11 h-11 shrink-0 transition-transform duration-200 group-hover:scale-110" aria-hidden="true">
                <BlockIcon name={name} size={22} />
              </span>
              <ArrowUpRight size={16} className="shrink-0 text-blue-600 opacity-0 -translate-x-1 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0" aria-hidden="true" />
            </span>
            <span className="block min-h-[2.5rem] text-slate-800 text-sm leading-5 font-medium">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
