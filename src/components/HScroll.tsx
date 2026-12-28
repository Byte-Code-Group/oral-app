"use client";
import { useEffect, useRef, useState } from "react";

const GAP = 16;

/** Colunas lado a lado, no máximo 3 por vez. Havendo mais, a barra fica presa
 *  no rodapé da janela: a nativa só apareceria no fim das colunas, e o Firefox
 *  a esconde quando está parada. */
export default function HScroll({ count, label, children }: { count: number; label: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ view: 0, max: 0 });
  const [x, setX] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => { setSize({ view: el.clientWidth, max: el.scrollWidth - el.clientWidth }); setX(el.scrollLeft); };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  const shown = Math.min(count, 3);
  const colWidth = `max(min(100%, 250px), calc((100% - ${GAP * (shown - 1)}px) / ${shown}))`;
  return (
    <>
      <div ref={box} onScroll={(e) => setX(e.currentTarget.scrollLeft)} className="hscroll grid grid-flow-col overflow-x-auto pb-1" style={{ gap: GAP, gridAutoColumns: colWidth }}>
        {children}
      </div>
      {size.max > 1 && (
        <div className="sticky bottom-0 z-10 bg-bgsoft py-2">
          <input
            type="range"
            className="hscroll-bar"
            aria-label={label}
            min={0}
            max={size.max}
            value={x}
            style={{ "--thumb": `${(size.view * size.view) / (size.view + size.max)}px` } as React.CSSProperties}
            onChange={(e) => { if (box.current) box.current.scrollLeft = Number(e.target.value); }}
            onKeyDown={(e) => {
              const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!dir) return;
              e.preventDefault(); // seta anda uma coluna, não 1px
              box.current?.scrollBy({ left: dir * ((box.current.firstElementChild?.clientWidth ?? 250) + GAP), behavior: "smooth" });
            }}
          />
        </div>
      )}
    </>
  );
}
