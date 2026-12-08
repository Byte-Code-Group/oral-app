import Link from "next/link";

/** Botão "Voltar" padrão das telas de módulo: centralizado no fim da
 *  área de conteúdo, navy escuro, texto branco com seta em círculo. */
export default function VoltarButton({ href = "/oraldents/inicio", label = "Voltar" }: { href?: string; label?: string }) {
  return (
    <div className="flex justify-center mt-10">
      <Link
        href={href}
        className="flex items-center justify-center gap-2 text-white font-semibold"
        style={{ background: "#050B41", width: 135, height: 33, borderRadius: 10, fontSize: 18 }}
      >
        <span className="w-5 h-5 rounded-full border border-white flex items-center justify-center text-sm leading-none">‹</span>
        {label}
      </Link>
    </div>
  );
}
