"use client";
import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Lê um parâmetro da URL (?sub=Bloco ou ?aba=Aba) e mantém o estado
 *  sincronizado com ela: abrir um link da barra lateral abre o módulo
 *  direto no bloco/aba, e trocar o bloco dentro da página atualiza a
 *  URL (recarregar mantém onde você estava). Reativo a navegação
 *  interna (Link): trocar de subaba não recarrega a página, o valor
 *  muda sozinho quando a URL muda. O setter usa router.replace, sem
 *  recarregar e sem empilhar histórico. Quem usa este hook precisa
 *  estar dentro de um <Suspense> (a página faz isso). */
export function usePageParam(key: "sub" | "aba", valid: string[]): [string | null, (v: string | null) => void] {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const raw = searchParams.get(key);
  const value = raw && valid.includes(raw) ? raw : null;

  const setValue = useCallback(
    (v: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (v) params.set(key, v);
      else params.delete(key);
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [key, pathname, router, searchParams],
  );

  return [value, setValue];
}
