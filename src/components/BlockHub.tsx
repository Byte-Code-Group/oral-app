"use client";
import { BlockIcon } from "./icons";

export type HubBlock = { name: string; icon?: string; key?: string };

/** Hub genérico de blocos: cartões brancos ≈157×162px, borda sutil,
 *  raio generoso, ícone azul centralizado na metade superior,
 *  rótulo slate centralizado. */
export default function BlockHub({ blocks, onSelect }: { blocks: (string | HubBlock)[]; onSelect: (name: string) => void }) {
  return (
    <div className="flex flex-wrap gap-6">
      {blocks.map((b, i) => {
        const name = typeof b === "string" ? b : b.name;
        const key = (typeof b === "string" ? undefined : b.key) ?? `${name}-${i}`;
        return (
          <button
            key={key}
            onClick={() => onSelect(name)}
            className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center gap-3 hover:bg-blue-50 hover:border-blue-200 transition-colors px-2"
            style={{ width: 157, height: 162 }}
          >
            <span className="text-blue-600 leading-none" aria-hidden="true"><BlockIcon name={name} size={38} /></span>
            <span className="text-slate-900 text-center leading-snug" style={{ fontSize: 16 }}>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
