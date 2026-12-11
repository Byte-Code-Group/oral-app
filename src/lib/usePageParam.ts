"use client";
import { useCallback, useEffect, useState } from "react";

/** Lê um parâmetro da URL (?sub=Bloco ou ?aba=Aba) e mantém o estado
 *  sincronizado com ela: abrir um link da barra lateral abre o módulo
 *  direto no bloco/aba, e trocar o bloco dentro da página atualiza a
 *  URL (recarregar mantém onde você estava). Sem useSearchParams, para
 *  não exigir Suspense nas páginas. */
export function usePageParam(key: "sub" | "aba", valid: string[]): [string | null, (v: string | null) => void] {
  const [value, setValueState] = useState<string | null>(null);

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get(key);
    if (v && valid.includes(v)) setValueState(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const setValue = useCallback(
    (v: string | null) => {
      setValueState(v);
      const url = new URL(window.location.href);
      if (v) url.searchParams.set(key, v);
      else url.searchParams.delete(key);
      window.history.replaceState(null, "", url);
    },
    [key],
  );

  return [value, setValue];
}
