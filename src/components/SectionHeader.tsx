import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Cabeçalho padrão das telas de módulo: breadcrumb, título com
 *  pastilha de ícone e subtítulo opcional. */
export default function SectionHeader({ title, icon, subtitle }: { title: string; icon?: React.ReactNode; subtitle?: string }) {
  return (
    <div className="mb-6 animate-fade-up">
      <nav aria-label="Você está aqui" className="flex items-center gap-1 text-small text-slate-500">
        <Link href="/oraldents/inicio" className="hover:text-blue-600 transition-colors">Dashboard</Link>
        <ChevronRight size={14} className="text-slate-300" aria-hidden="true" />
        <span className="text-slate-700 font-medium">{title}</span>
      </nav>
      <div className="flex items-center gap-3 mt-3">
        {icon && (
          <span className="icon-tile-solid w-11 h-11 shrink-0" aria-hidden="true">
            <span className="[&>svg]:!text-white flex items-center justify-center">{icon}</span>
          </span>
        )}
        <div className="min-w-0">
          <h1 className="page-title truncate">{title}</h1>
          {subtitle && <p className="text-small text-slate-500 mt-0.5 truncate">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
