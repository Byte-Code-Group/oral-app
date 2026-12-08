"use client";
import { BlockIcon } from "./icons";

export type HubBlock = { name: string; icon?: string; key?: string };

/** Hub genérico de blocos: cartões ≈157×162px, borda fina roxa, raio 12px,
 *  ícone rosa centralizado na metade superior, rótulo navy centralizado. */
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
            className="bg-white border border-primary rounded-[12px] flex flex-col items-center justify-center gap-3 hover:bg-lavender transition-colors px-2"
            style={{ width: 157, height: 162 }}
          >
            <span className="text-magenta leading-none" aria-hidden="true"><BlockIcon name={name} size={38} /></span>
            <span className="text-navy text-center leading-snug" style={{ fontSize: 16 }}>{name}</span>
          </button>
        );
      })}
    </div>
  );
}
