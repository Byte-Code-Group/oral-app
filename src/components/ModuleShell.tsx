import Link from "next/link";
export default function ModuleShell({ title, children, backHref = "/oraldents/inicio" }: { title: string; children: React.ReactNode; backHref?: string }) {
  return (
    <div className="bg-white rounded-xl p-8 md:p-10 min-h-[80vh]">
      <div className="flex items-start justify-between gap-4 mb-8">
        <h1 className="text-4xl font-light text-primary">{title}</h1>
        <Link href={backHref} className="btn-ghost text-base px-5 py-2.5 whitespace-nowrap">Voltar para o Menu Inicial</Link>
      </div>
      {children}
    </div>
  );
}
