"use client";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Casca única dos sistemas separados (NPS, BI, Painel de
 *  Atendimento): mesmo topo azul, mesmo menu lateral e mesmo
 *  título de página do ERP. */
export default function ModuleShell({ headerTitle, headerCenter, headerRight, asideTop, nav, title, footer, children }: {
  headerTitle: string;
  headerCenter?: React.ReactNode;
  headerRight?: React.ReactNode;
  asideTop?: React.ReactNode;
  nav: React.ReactNode;
  title: string;
  footer: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-bgsoft">
      <header className="shell-header px-4 sm:px-6 min-h-[60px] py-2 flex flex-wrap gap-x-4 gap-y-2 items-center justify-between">
        <span className="font-semibold text-base">{headerTitle}</span>
        {headerCenter}
        {headerRight}
      </header>
      <div className="flex flex-col lg:flex-row">
        <aside className="lg:w-64 lg:min-h-screen bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 p-4 shrink-0">
          {asideTop}
          <Link href="/oraldents/inicio" className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700">
            <ArrowLeft size={15} aria-hidden="true" />Voltar ao ERP
          </Link>
          <nav className="mt-2 block max-h-[360px] overflow-y-auto pr-1 lg:max-h-none lg:overflow-visible lg:pr-0" aria-label="Navegação do módulo">
            {nav}
          </nav>
        </aside>
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 animate-fade-up">
          <div className="mx-auto w-full max-w-[1440px]">
            <h1 className="page-title mb-5">{title}</h1>
            {children}
            <footer className="text-xs text-slate-500 mt-8">{footer}</footer>
          </div>
        </main>
      </div>
    </div>
  );
}
