import Link from "next/link";

/** Cabeçalho padrão das telas de módulo: breadcrumb + título slate negrito
 *  com ícone azul da seção. Unidade e idioma ficam na topbar. */
export default function SectionHeader({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-6">
      <Link href="/oraldents/inicio" className="text-[13px] text-slate-500 hover:text-blue-600">← Dashboard › {title}</Link>
      <div className="flex items-center gap-2 mt-3">
        {icon && <span className="text-blue-600 text-xl leading-none" aria-hidden="true">{icon}</span>}
        <h1 className="text-slate-900 font-bold" style={{ fontSize: 18 }}>{title}</h1>
      </div>
    </div>
  );
}
