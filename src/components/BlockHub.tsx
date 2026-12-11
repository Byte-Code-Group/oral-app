"use client";
import { ArrowUpRight } from "lucide-react";
import { BlockIcon } from "./icons";

export type HubBlock = { name: string; icon?: string; key?: string };

/** Grade de blocos de um módulo: cartões com pastilha de ícone,
 *  título curto e seta que aparece no hover. Responsiva
 *  (2 colunas no celular → até 6 no desktop largo) e com entrada
 *  em cascata. */
export default function BlockHub({ blocks, onSelect }: { blocks: (string | HubBlock)[]; onSelect: (name: string) => void }) {
  return (
    <div className="stagger grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
      {blocks.map((b, i) => {
        const name = typeof b === "string" ? b : b.name;
        const key = (typeof b === "string" ? undefined : b.key) ?? `${name}-${i}`;
        return (
          <button
            key={key}
            onClick={() => onSelect(name)}
            className="card card-hover group relative flex flex-col items-start gap-3 p-4 text-left min-h-[132px]"
          >
            <span className="flex w-full items-start justify-between">
              <span className="icon-tile w-11 h-11 transition-transform duration-200 group-hover:scale-110" aria-hidden="true">
                <BlockIcon name={name} size={22} />
              </span>
              <ArrowUpRight size={16} className="text-blue-600 opacity-0 -translate-x-1 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0" aria-hidden="true" />
            </span>
            <span className="text-slate-800 text-[14px] leading-snug font-medium">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
