"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Aba e bloco abertos, lidos da URL (?aba=Aba&sub=Bloco): o link da
 *  barra lateral funciona mesmo repetido. A aba vai junto com o bloco
 *  porque há blocos de mesmo nome em abas diferentes. */
export function useTabBlock(tabs: Record<string, string[]>): [string, string | null, (tab: string, block?: string | null) => void] {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const names = Object.keys(tabs);
  const aba = sp.get("aba");
  const sub = sp.get("sub");
  const tab = names.find((t) => t === aba) ?? names.find((t) => sub && tabs[t].includes(sub)) ?? names[0];
  const block = sub && tabs[tab].includes(sub) ? sub : null;
  const open = (t: string, b?: string | null) =>
    router.replace(`${pathname}?${new URLSearchParams(b ? { aba: t, sub: b } : { aba: t })}`, { scroll: false });
  return [tab, block, open];
}
