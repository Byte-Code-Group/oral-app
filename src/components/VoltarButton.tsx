import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Botão "Voltar" padrão das telas de módulo: centralizado no fim da
 *  área de conteúdo, azul, texto branco com seta. */
export default function VoltarButton({ href = "/oraldents/inicio", label = "Voltar" }: { href?: string; label?: string }) {
  return (
    <div className="flex justify-center mt-10">
      <Link
        href={href}
        className="flex items-center justify-center gap-2 text-white font-semibold bg-blue-600 hover:bg-blue-700 transition-colors"
        style={{ width: 135, height: 33, borderRadius: 10, fontSize: 18 }}
      >
        <span className="w-5 h-5 rounded-full border border-white flex items-center justify-center leading-none"><ArrowLeft size={13} /></span>
        {label}
      </Link>
    </div>
  );
}
