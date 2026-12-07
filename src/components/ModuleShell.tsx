
import Link from "next/link";
export default function ModuleShell({ title, children, backHref = "/oraldents/inicio" }: { title: string; children: React.ReactNode; backHref?: string }) {
  return (
    <div className="bg-white rounded-lg p-6 min-h-[70vh]">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl text-primary">{title}</h1>
        <Link href={backHref} className="btn-ghost text-sm">Voltar para o Menu Inicial</Link>
      </div>
      {children}
    </div>
  );
}
