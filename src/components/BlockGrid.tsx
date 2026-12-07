
"use client";
import { useState } from "react";
export default function BlockGrid({ blocks, children }: { blocks: string[]; children: (block: string) => React.ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  if (active) return (<div><button className="btn-ghost mb-4" onClick={() => setActive(null)}>← Voltar</button><h2 className="text-lg text-primary mb-3">{active}</h2>{children(active)}</div>);
  return (<div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">{blocks.map((b) => (<button key={b} onClick={() => setActive(b)} className="card p-5 text-left hover:border-magenta"><span className="text-magenta text-xl mr-2">▦</span><span className="text-primary">{b}</span></button>))}</div>);
}
