import Logo from "./Logo";

/** Casca única das telas de acesso (login principal, NPS, BI, Painel
 *  e seleção de unidade): painel azul da marca à esquerda no desktop,
 *  formulário no mesmo desenho em todas. */
export default function AuthShell({ title, subtitle, children }: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-bgsoft">
      <div className="auth-hero hidden md:flex w-[40%] min-h-screen flex-col justify-between p-10 text-white" aria-hidden="true">
        <span className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-control bg-blue-600 flex items-center justify-center font-semibold text-xl">O</span>
          <span className="leading-tight">
            <span className="block text-xl font-semibold">Oraldents</span>
            <span className="block text-small text-blue-200/70">Gestão odontológica</span>
          </span>
        </span>
        <span className="max-w-md">
          <span className="block text-[44px] lg:text-[52px] font-semibold leading-[1.02] tracking-[-0.035em]">A clínica inteira em um só lugar.</span>
          <span className="block text-base text-blue-100/75 mt-5 max-w-sm leading-relaxed">Agenda, clientes, financeiro e indicadores com a mesma cara, em qualquer unidade.</span>
        </span>
        <span className="text-small text-blue-200/50">Oraldents · v0.1.0</span>
      </div>
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-[400px] animate-fade-up">
          <div className="md:hidden mb-2">
            <Logo size={48} />
          </div>
          <h1 className="page-title text-center md:text-left mt-4">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500 text-center md:text-left mt-1">{subtitle}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
