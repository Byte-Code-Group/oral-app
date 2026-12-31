"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, GraduationCap, X } from "lucide-react";

/**
 * Tutorial guiado da plataforma: abre sozinho ao entrar (enquanto não
 * for desativado), navega junto com o usuário por todos os módulos
 * destacando a área de cada passo. "Pular por agora" fecha só nesta
 * sessão; "Desativar tutorial" ou concluir até o fim desliga de vez
 * neste navegador. O botão flutuante Tutorial reabre quando quiser.
 */
type Step = { route: string; selector?: string; title: string; text: string };

const STEPS: Step[] = [
  { route: "/oraldents/inicio", title: "Bem-vindo ao Oraldents",
    text: "Este tutorial mostra a plataforma inteira, navegando com você tela por tela. Ele abre sozinho ao entrar até você desativar. Use Próximo e Voltar, ou pule por agora." },
  { route: "/oraldents/inicio", selector: "aside",
    title: "Menu lateral",
    text: "Todos os módulos ficam aqui, agrupados. A setinha ao lado de cada módulo abre os blocos dele direto, sem precisar entrar e procurar." },
  { route: "/oraldents/inicio", selector: "header",
    title: "Busca e unidade",
    text: "No topo você busca qualquer módulo pelo nome e troca a unidade de atendimento. Tudo que você vê e lança é da unidade selecionada aqui." },
  { route: "/oraldents/inicio", selector: "main",
    title: "Dashboard",
    text: "A tela inicial resume o dia com números calculados de verdade: atendimentos de hoje, receita do mês, vencidos, aniversariantes, estoque baixo e retornos de lead. Clique num cartão para ir direto ao lugar." },
  { route: "/oraldents/clientes", selector: "main",
    title: "Clientes",
    text: "Cadastro direto em tabela: buscar seleciona, Novo Cliente cria. Abrindo o cliente você vê a ficha com histórico, débitos, documentos e pontos de fidelidade." },
  { route: "/oraldents/agenda", selector: "main",
    title: "Agenda",
    text: "Agendamentos por cadeira e profissional, com conflito de horário bloqueado (encaixe só quando você confirma), duração, reagendar e fluxo de status do atendimento." },
  { route: "/oraldents/documentos", selector: "main",
    title: "Documentos",
    text: "Atestado, receita e contrato são emitidos para o cliente, com profissional responsável, e enviados pelo WhatsApp ou e-mail com registro. Anexar guarda exame, radiografia e termo assinado no registro do cliente." },
  { route: "/oraldents/convenio", selector: "main",
    title: "Convênio",
    text: "Planos, contratos, mensalidades e relatórios do Dentalvidas/Oralvidas calculados do período, com impressão formatada e CSV. Relatório aqui é relatório de verdade, não cadastro vazio." },
  { route: "/oraldents/financeiro", selector: "main",
    title: "Financeiro",
    text: "Conta com saldo e extrato, parcelas com baixa e pagamento parcial vinculados à conta, carnê, recorrência, premiação calculada, fidelidade com pontos e cobranças vencidas." },
  { route: "/oraldents/captacao", selector: "main",
    title: "Captação e CRM",
    text: "Leads das redes sociais e do comércio, sem duplicar telefone, com próxima ação, retornos do dia e conversão do lead em cliente. No CRM, o funil e os painéis acompanham cada etapa." },
  { route: "/oraldents/relatorios", selector: "main",
    title: "Relatórios",
    text: "São 50 relatórios, cada um com seu recorte próprio: captação, agendamentos, tratamentos, financeiro, SMS e auditoria de ações. Todos imprimem em folha limpa e exportam CSV." },
  { route: "/oraldents/desempenho", selector: "main",
    title: "Desempenho",
    text: "Indicadores da rede e de cada unidade, com o mês filtrando de verdade. Número sem base aparece como traço, nunca como zero inventado." },
  { route: "/oraldents/nps", selector: "main",
    title: "NPS",
    text: "Pesquisa de satisfação dentro do sistema: campanha com link público para o cliente responder sem login, nota calculada das respostas e ranking de unidades e prestadores." },
  { route: "/oraldents/bi", selector: "main",
    title: "BI",
    text: "Indicadores de gestão com lançamento manual e indicador automático calculado do próprio ERP, gráfico de 12 meses, mapa estratégico e campeonatos entre unidades." },
  { route: "/oraldents/painel-atendimento", selector: "main",
    title: "Painel Atendimento",
    text: "O dia da recepção em bolinhas: sincroniza com a Agenda, marca concluído, falta, atraso e indicação. Tudo dentro do sistema, sem login externo." },
  { route: "/oraldents/estoque", selector: "main",
    title: "Estoque",
    text: "Produtos com seção e estoque mínimo, movimentação que altera o saldo, ajustes programados, fornecedores e Entrada XML lendo a nota do fornecedor." },
  { route: "/oraldents/nfe?sub=Configura%C3%A7%C3%A3o%20Fiscal", selector: "main",
    title: "Nota fiscal oficial",
    text: "Em Configuração Fiscal fica o checklist da nota válida. Com certificado e provedor configurados, a emissão oficial grava chave, protocolo e XML/PDF da nota autorizada." },
  { route: "/oraldents/configuracoes?aba=Rotinas%20Di%C3%A1rias&sub=Campanha%20S%20M%20S", selector: "main",
    title: "Campanha no WhatsApp",
    text: "Campanha com público, disparos e custo estimado por mensagem. Com o WhatsApp oficial configurado, o envio é automático por template aprovado, com status de entregue e lido." },
  { route: "/oraldents/configuracoes", selector: "main",
    title: "Configurações",
    text: "Clínica, prestadores, permissões por perfil, procedimentos, tabelas de preço, anamnese, comissões e modelos de mensagem. É aqui que a clínica se ajusta ao seu jeito de trabalhar." },
  { route: "/oraldents/assinaturas", selector: "main",
    title: "Assinaturas Digitais",
    text: "Assinatura desenhada ou digitada, com data e hash de integridade gravados, e folha imprimível com a assinatura. É assinatura eletrônica interna, não ICP-Brasil." },
  { route: "/oraldents/inicio", title: "Pronto, você viu tudo",
    text: "A trilha no topo de cada tela mostra onde você está e volta clicando. Se quiser rever, o botão Tutorial no canto da tela reabre este guia. Ao concluir, ele não abre mais sozinho." },
];

const OFF_KEY = "oral-tutorial-desativado";
const SKIP_KEY = "oral-tutorial-pulado-sessao";

export default function Tutorial() {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const navigating = useRef(false);

  // Abre sozinho ao entrar, enquanto não for desativado.
  useEffect(() => {
    try {
      if (localStorage.getItem(OFF_KEY) === "1") return;
      if (sessionStorage.getItem(SKIP_KEY) === "1") return;
    } catch { /* navegador sem storage: abre mesmo assim */ }
    const t = setTimeout(() => setOpen(true), 900);
    return () => clearTimeout(t);
  }, []);

  const current = STEPS[step];

  // Navega junto com o usuário até a tela do passo.
  useEffect(() => {
    if (!open) return;
    const target = current.route;
    const here = pathname + (typeof window !== "undefined" ? window.location.search : "");
    if (here !== target && !navigating.current) {
      navigating.current = true;
      router.push(target);
      setTimeout(() => { navigating.current = false; }, 600);
    }
  }, [open, step, current.route, pathname, router]);

  // Localiza e destaca a área do passo (espera a tela carregar).
  useEffect(() => {
    if (!open) return;
    setRect(null);
    if (!current.selector) return;
    let tries = 0;
    const find = () => {
      const el = document.querySelector(current.selector!);
      if (el) {
        el.scrollIntoView({ block: "nearest", behavior: "smooth" });
        setRect(el.getBoundingClientRect());
        return true;
      }
      return false;
    };
    if (find()) return;
    const iv = setInterval(() => { tries++; if (find() || tries > 20) clearInterval(iv); }, 250);
    const onResize = () => find();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    return () => { clearInterval(iv); window.removeEventListener("resize", onResize); window.removeEventListener("scroll", onResize, true); };
  }, [open, step, current.selector, pathname]);

  const disable = useCallback(() => {
    try { localStorage.setItem(OFF_KEY, "1"); } catch { /* segue sem persistir */ }
    setOpen(false);
  }, []);
  const skip = useCallback(() => {
    try { sessionStorage.setItem(SKIP_KEY, "1"); } catch { /* segue */ }
    setOpen(false);
  }, []);
  const restart = useCallback(() => { setStep(0); setOpen(true); }, []);
  const next = useCallback(() => {
    if (step >= STEPS.length - 1) disable();
    else setStep(step + 1);
  }, [step, disable]);

  if (!open) {
    return (
      <button type="button" onClick={restart} title="Abrir o tutorial guiado"
        className="btn-ghost fixed bottom-5 right-5 z-40 shadow-lg">
        <GraduationCap size={16} />Tutorial
      </button>
    );
  }

  const last = step === STEPS.length - 1;
  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  // Cartão do passo: perto da área destacada no desktop, embaixo no celular.
  const cardStyle: React.CSSProperties = rect && window.innerWidth >= 768
    ? {
        left: Math.min(Math.max(rect.left, 16), window.innerWidth - 396),
        top: rect.bottom + 320 < window.innerHeight ? rect.bottom + 14 : Math.max(16, rect.top - 320),
      }
    : { left: 16, right: 16, bottom: 16 };

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Tutorial guiado">
      {rect ? (
        <div aria-hidden="true" className="absolute rounded-card border-2 border-[var(--brand)] transition-all duration-300 pointer-events-none"
          style={{
            left: rect.left - 6, top: rect.top - 6,
            width: rect.width + 12, height: rect.height + 12,
            boxShadow: "0 0 0 9999px rgba(8, 20, 48, 0.55)",
          }} />
      ) : (
        <div aria-hidden="true" className="absolute inset-0 bg-[rgba(8,20,48,0.55)]" />
      )}
      <div className="card absolute w-auto sm:w-[380px] p-5 animate-fade-up" style={cardStyle}>
        <div className="flex items-start justify-between gap-3">
          <span className="pill bg-[var(--brand-soft)] text-[var(--brand-strong)]">
            Passo {step + 1} de {STEPS.length}
          </span>
          <button type="button" onClick={skip} title="Pular por agora" aria-label="Pular tutorial por agora"
            className="btn-icon btn-icon-sm -mt-1 -mr-1"><X size={16} /></button>
        </div>
        <div className="h-1.5 rounded-full bg-slate-100 mt-3 overflow-hidden" aria-hidden="true">
          <div className="h-full bg-[var(--brand)] rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
        <h2 className="card-title mt-4">{current.title}</h2>
        <p className="text-sm text-slate-600 leading-relaxed mt-1.5">{current.text}</p>
        <div className="flex items-center gap-2 mt-5">
          <button type="button" className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>
            <ArrowLeft size={15} />Voltar
          </button>
          <button type="button" className="btn-primary flex-1" onClick={next}>
            {last ? "Concluir e desativar" : "Próximo"}{!last && <ArrowRight size={15} />}
          </button>
        </div>
        <div className="flex items-center justify-between mt-3 text-xs">
          <button type="button" className="text-slate-500 hover:text-slate-700 underline underline-offset-2" onClick={skip}>
            Pular por agora
          </button>
          <button type="button" className="text-slate-500 hover:text-red-600 underline underline-offset-2" onClick={disable}>
            Desativar tutorial
          </button>
        </div>
      </div>
    </div>
  );
}
