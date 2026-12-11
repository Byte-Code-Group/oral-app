import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Botão "Voltar" padrão das telas de módulo: pílula discreta,
 *  centralizada no fim da área de conteúdo. */
export default function VoltarButton({ href = "/oraldents/inicio", label = "Voltar" }: { href?: string; label?: string }) {
  return (
    <div className="flex justify-center mt-8">
      <Link
        href={href}
        className="btn-ghost inline-flex items-center gap-2 !rounded-full !px-5 !py-2.5 shadow-sm"
      >
        <ArrowLeft size={16} className="text-blue-600" aria-hidden="true" />
        {label}
      </Link>
    </div>
  );
}
