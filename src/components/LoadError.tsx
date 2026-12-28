"use client";
import { useEffect } from "react";
import { toast } from "@/lib/toast";

/** Falha ao carregar: avisa no toast e deixa a frase na tela, para a lista
 *  vazia não parecer "sem registros" depois que o toast some. */
export default function LoadError({ children }: { children: string }) {
  useEffect(() => { toast(children, "err"); }, [children]);
  return <p className="text-sm text-red-700 mb-4">{children}</p>;
}
