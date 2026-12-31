"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, FastForward, GraduationCap, X } from "lucide-react";
import {
  ASSINATURAS_BLOCKS, BI_BLOCKS, CAPTACAO_BLOCKS, CONFIG_TABS, CONVENIO_BLOCKS,
  CRM_BLOCKS, DOCUMENTOS_BLOCKS, ESTOQUE_BLOCKS, FINANCEIRO_BLOCKS, NFE_BLOCKS,
  NPS_BLOCKS, PAINEL_BLOCKS, RELATORIOS_TABS,
} from "@/lib/modules";

/**
 * Tutorial guiado da plataforma: abre sozinho ao entrar (enquanto não
 * for desativado) e passa por TODOS os submódulos, um passo por bloco,
 * navegando junto com o usuário até a tela de cada um e explicando o
 * que aquele bloco faz. "Pular módulo" salta para o próximo módulo;
 * "Pular por agora" fecha só nesta sessão; "Desativar tutorial" ou
 * concluir até o fim desliga de vez neste navegador. O botão
 * flutuante Tutorial reabre quando quiser.
 */
type Step = { route: string; selector?: string; module: string; title: string; text: string };

/** Explicação concreta de cada bloco, chave "slug:Bloco" (config e
 *  relatórios incluem a aba, para nomes repetidos não se misturarem). */
const DESC: Record<string, string> = {
  // Documentos
  "documentos:Atestados": "Emitir atestado para o cliente, com profissional responsável e dias de afastamento, e enviar pelo WhatsApp ou e-mail com registro do envio.",
  "documentos:Receitas": "Emitir receita para o cliente a partir de modelo ou texto padrão, imprimir e enviar; o profissional responsável assina o documento.",
  "documentos:Imprime Documentos": "Central de imprimir e enviar: busca qualquer documento emitido ou anexado, abre a folha formatada e imprime, baixa ou envia ao cliente.",
  "documentos:Anexar Documentos": "Guardar arquivo do cliente no registro dele: foto de RG, exame, radiografia ou PDF de termo assinado, arrastando e soltando o arquivo.",
  "documentos:Contratos": "Emitir contrato de tratamento para o cliente, enviar para leitura e acompanhar até a assinatura e o arquivamento.",
  // Convênio
  "convenio:Convênios Receber": "Parcelas de convênio em aberto e contratos com vencimento, atraso e total a receber do plano.",
  "convenio:Convênios Planos": "Os convênios cadastrados e os planos dentro de cada um, com as regras de cobertura de cada plano.",
  "convenio:Contrato Oralvidas": "Contratos Oralvidas firmados, com cliente, valor e vencimento de cada contrato.",
  "convenio:Venda Contrato Oralvidas": "Vender um contrato novo: informa cliente, valor e parcelas, e o sistema gera as parcelas mensais automaticamente.",
  "convenio:Mensalidades Dentalvidas": "Mensalidades dos assinantes Dentalvidas: gerar o mês de todo mundo de uma vez, sem duplicar, e baixar total ou parcial.",
  "convenio:Tratamentos Dentalvidas": "Tratamentos de clientes Dentalvidas no mês, com preço de tabela, para conferir o que o plano cobre e o que foi feito.",
  "convenio:Tratamentos Orto Dentalvidas": "O mesmo acompanhamento, só dos tratamentos de ortodontia dos clientes Dentalvidas no mês.",
  "convenio:Relatório Recebimentos Dentalvidas": "Quanto o Dentalvidas pagou à clínica no período, calculado das baixas, com total, impressão em folha limpa e CSV.",
  "convenio:Relatório Pagamentos Dentalvidas": "Pagamentos do plano calculados do mês, com KPIs, total, impressão formatada e exportação em CSV.",
  "convenio:Relatório Geral Dentalvidas": "Visão geral do Dentalvidas no período: recebimentos, pagamentos e saldo do plano num relatório só.",
  "convenio:Relatório Recebimento Mensalidades Dentalvidas Clinica": "Mensalidades Dentalvidas recebidas pela clínica no mês, separadas do que o plano repassa.",
  "convenio:Prospecção Dentalvidas": "Leads interessados no plano: acompanhar a prospecção e converter quem fechar em cliente e contrato.",
  "convenio:Relatório Limpeza Bonificada Dentalvidas": "Limpezas e profilaxias bonificadas do plano no período — procedimento de limpeza com cobrança zerada para o cliente.",
  "convenio:Indicadores Plano Dentalvidas": "Indicadores do plano calculados: assinantes, mensalidades, tratamentos e evolução dos últimos 6 meses em gráfico de barras.",
  // Financeiro
  "financeiro:Conta Corrente Clinica": "Conta da clínica com saldo calculado dos lançamentos pagos, extrato unificado com saldo corrido e transferência entre contas.",
  "financeiro:Conta Corrente Crédito Cliente": "Créditos que os clientes têm com a clínica: saldo a favor do cliente para usar em tratamento futuro.",
  "financeiro:Conta Corrente Cliente": "Parcelas e débitos de cada cliente, com baixa total ou parcial vinculada à conta que recebeu.",
  "financeiro:Conta Corrente Prestador": "Valores a pagar e pagos a cada prestador, com vencimento e baixa registrada.",
  "financeiro:Pagamento Premiação": "Premiação calculada por prestador — atendidos vezes preço vezes percentual editável — gerando a despesa com trava contra duplicidade.",
  "financeiro:Cobranças Recorrência": "Cobrança que se repete: gera as parcelas dos próximos meses de uma vez e permite cancelar as futuras.",
  "financeiro:Vendas Pag Todos": "Vendas recebidas por todos os meios, com conta, categoria, baixa e estorno quando precisar desfazer.",
  "financeiro:Cartão Fidelidade": "Pontos de fidelidade dos clientes: creditar, resgatar com trava de saldo e ranking de quem mais acumulou.",
  "financeiro:Cobranças": "Cobranças em aberto e vencidas, com carnê de parcelas, baixa em gaveta informando data e conta, e vencidas destacadas.",
  "financeiro:Mensalidade Contrato Oralvidas": "Mensalidades dos contratos Oralvidas: gerar o mês, baixar e acompanhar quem está em dia ou atrasado.",
  "financeiro:Cobranças Dentalvidas": "Cobranças ligadas ao Dentalvidas, com baixa e controle do que o plano ou o paciente ainda deve.",
  "financeiro:Cobranças Dentalvidas Pacientes Não Cobrados": "Pacientes Dentalvidas com mensalidade vencida que ainda não foram cobrados, com histórico de tentativas de cobrança.",
  "financeiro:Recebimento Mensalidade Dentalvidas": "Recebimento das mensalidades Dentalvidas: baixar o que entrou e conferir o total do período.",
  "financeiro:Boletos": "Boletos gerados a partir das parcelas, separados das outras cobranças, com vencimento e status de pagamento.",
  "financeiro:Dashboard Financeiro": "Resumo financeiro com fluxo de caixa dos próximos 30 dias, a receber, a pagar e saldo das contas.",
  // Captação e CRM
  "captacao:Cadastrar Leads Redes Sociais": "Cadastrar lead que veio das redes sociais, sem duplicar telefone, com próxima ação e conversão em cliente.",
  "captacao:Cadastrar Leads Comércio": "Cadastrar lead vindo do comércio e de parcerias locais, com origem registrada para medir o que funciona.",
  "crm:Dashboard": "Funil comercial do CRM: quantos leads em cada etapa e onde estão parando.",
  "crm:Cadastro Leads": "Lista de leads do CRM com busca, etapa, próxima ação e conversão em cliente.",
  "crm:Painéis": "Painéis em kanban: arrastar o lead de etapa em etapa até fechar ou descartar.",
  // Estoque
  "estoque:Cadastro Fornecedor": "Fornecedores da clínica, usados na entrada de material e no cadastro do produto.",
  "estoque:Controle Estoque": "Saldo de cada produto por seção, com alerta do que caiu abaixo do estoque mínimo.",
  "estoque:Cadastro Produto": "Produtos e materiais com seção, estoque mínimo, fornecedor e fabricante em seletor.",
  "estoque:Ajustes Programados": "Ajuste de saldo agendado para uma data: fica programado e você aplica quando chegar o dia.",
  "estoque:Entrada X M L": "Lê o XML da nota do fornecedor, mostra a prévia editável dos itens e lança a entrada no estoque criando o produto se faltar.",
  "estoque:Grupo Taxas": "Grupos de taxas aplicados aos produtos, para padronizar o percentual sem digitar item a item.",
  // NF-e
  "nfe:Configuração Fiscal": "Dados fiscais da unidade e checklist da nota válida: CNPJ, inscrição municipal, código de serviço, ambiente e o que falta para emitir oficial.",
  "nfe:Nota Fiscal Serviço da Matriz": "Notas de serviço da matriz: registro interno e emissão oficial NFS-e com chave, protocolo e XML/PDF quando autorizada.",
  "nfe:Nota Fiscal Produto": "Notas de venda de produto, com emissão oficial NF-e modelo 55 separada das notas de serviço.",
  "nfe:Planos N F Disponíveis": "Planos de nota fiscal disponíveis para a unidade, para escolher o que se aplica antes de emitir.",
  "nfe:Nota Fiscal Serviço Avulsa": "Nota de serviço avulsa, fora da rotina da matriz, com o mesmo fluxo de emissão oficial.",
  // BI
  "bi:Indicadores": "Indicadores de gestão com filtro de mês, grupo e categoria: lançar valor manual ou usar o automático calculado do próprio ERP.",
  "bi:Painel Supervisora": "Painel calculado para a supervisora acompanhar as unidades sem montar planilha.",
  "bi:Mapa Estratégico": "Mapa estratégico por percentual médio da meta de cada perspectiva, mostrando onde a clínica está perto ou longe do alvo.",
  "bi:Campeonatos": "Ranking completo entre unidades nos indicadores lançados, para comparar o desempenho de cada clínica.",
  // NPS
  "nps:Dashboard": "Nota NPS calculada das respostas de verdade — promotores 9 e 10 menos detratores 0 a 6 — da unidade atual ou de todas, com ranking.",
  "nps:Campanhas": "Campanhas de pesquisa: criar, disparar para os atendidos no mês e copiar o link público que o cliente responde sem login.",
  "nps:Responder Pesquisa": "Registrar resposta manualmente, por exemplo de ligação do CRC, com nota de 0 a 10 clicável e prestador em seletor.",
  "nps:Relatórios": "Relatórios do NPS: notas, disparos, participantes por unidade, retorno mensal e rankings de unidade e prestador, com impressão.",
  // Painel
  "painel-atendimento:Atendimentos do Dia": "O dia da recepção em bolinhas: sincroniza com a Agenda e marca concluído, falta, atraso, cancelado e indicação.",
  // Assinaturas
  "assinaturas:Gestão de Documentos": "Documentos aguardando assinatura e já assinados, com desenho ou digitação da assinatura e hash de integridade gravado.",
  "assinaturas:Configurações": "Modelos e ajustes das assinaturas digitais, incluindo o texto que gera o documento para assinar.",
  // Configurações — Clínica
  "configuracoes:Clínica:Unidade Atendimento": "Dados da unidade de atendimento, incluindo a cidade, usados em documentos e relatórios.",
  "configuracoes:Clínica:Tabelas Auxiliares": "Tabelas auxiliares que alimentam os seletores do sistema, para ninguém digitar opção na mão.",
  "configuracoes:Clínica:Anamnese": "Perguntas da anamnese com botão Aplicar, que gera o documento preenchido para o cliente.",
  "configuracoes:Clínica:Alíquota Impostos Retenção NF": "Alíquota de imposto da nota fiscal em percentual de verdade, lida automaticamente na emissão.",
  "configuracoes:Clínica:Prestadores": "Prestadores com especialidade, CRO, cadeira e usuário vinculado, usados na agenda e nos documentos.",
  "configuracoes:Clínica:Permissões": "Perfis de acesso por módulo em caixas de seleção e usuários com perfil e unidades — o menu mostra só o que o perfil pode ver.",
  "configuracoes:Clínica:Gastos Protéticos": "Gastos com protético lançados como despesa no Financeiro, sem redigitar.",
  "configuracoes:Clínica:Assinatura Responsável Unidade": "Assinatura do responsável pela unidade, aplicada nos documentos emitidos.",
  "configuracoes:Clínica:Painel Comissões": "Comissões calculadas por prestador, gerando a despesa a pagar direto do painel.",
  "configuracoes:Clínica:Questionários": "Questionários e triagens com perguntas próprias e Aplicar gerando documento preenchido.",
  "configuracoes:Clínica:Assinatura Responsável Técnico": "Assinatura do responsável técnico da clínica, usada onde a norma exige.",
  // Configurações — Agenda
  "configuracoes:Agenda:Cadeiras": "Cadeiras da clínica com horário de funcionamento, usadas no conflito de agendamento.",
  "configuracoes:Agenda:Agenda": "Ajustes da agenda da unidade, sem deixar agendamento órfão ao mudar a configuração.",
  // Configurações — Procedimentos
  "configuracoes:Procedimentos:Símbolos Gráficos": "Símbolos gráficos do odontograma com seletor visual, para marcar o dente sem decorar código.",
  "configuracoes:Procedimentos:Procedimentos Genéricos": "Procedimentos genéricos com bônus e opção de desativar sem apagar o histórico.",
  "configuracoes:Procedimentos:Combos Intervenções": "Combos de procedimentos com os itens dentro e a economia em relação ao preço avulso.",
  "configuracoes:Procedimentos:Símbolos Diagrama": "Símbolos do diagrama usados na ficha e no plano de tratamento.",
  "configuracoes:Procedimentos:Tabela Intervenções": "Tabela de intervenções com preços, aplicada no procedimento com um clique.",
  "configuracoes:Procedimentos:Convênios Planos": "Planos de convênio vistos pelo lado da configuração de procedimentos e preços.",
  "configuracoes:Procedimentos:Clubes": "Clubes e pacotes com itens incluídos e economia calculada para o cliente.",
  "configuracoes:Procedimentos:Tabela Protéticos": "Tabela de preços de protéticos, base dos gastos protéticos lançados no Financeiro.",
  "configuracoes:Procedimentos:Tabela Radiologias": "Tabela de radiologias com preços, para lançar exame sem digitar valor.",
  "configuracoes:Procedimentos:Componentes Implante": "Componentes de implante cadastrados para montar o tratamento de implante completo.",
  "configuracoes:Procedimentos:Tabela Materiais": "Materiais por categoria, com seção, estoque mínimo, fornecedor e fabricante.",
  "configuracoes:Procedimentos:Tabela Implantes": "Tabela de implantes com preços por tipo, aplicada no orçamento do cliente.",
  "configuracoes:Procedimentos:Cadastro Bloqueios Dentalvidas": "Bloqueios do Dentalvidas cadastrados, com contagem de quantos clientes estão bloqueados.",
  "configuracoes:Procedimentos:Grupo Taxas Procedimentos Genéricos": "Grupo de taxas dos procedimentos genéricos, aplicado de uma vez nos itens do grupo.",
  // Configurações — Sistema
  "configuracoes:Sistema:Opções Sistema": "Opções do sistema que antes eram duplicata: categorias de despesa, fabricantes e atalhos.",
  "configuracoes:Sistema:Triagem": "Triagem com perguntas próprias e Aplicar gerando o documento do cliente.",
  "configuracoes:Sistema:Medicamentos": "Medicamentos cadastrados para usar na receita sem digitar nome e posologia toda vez.",
  "configuracoes:Sistema:Restrições Terapêuticas": "Restrições terapêuticas vinculáveis ao cliente, virando alerta na ficha dele.",
  "configuracoes:Sistema:Doenças": "Doenças cadastradas para vincular ao cliente como alerta de saúde na ficha.",
  // Configurações — Rotinas Diárias
  "configuracoes:Rotinas Diárias:Campanha S M S": "Campanha com público, disparos registrados e custo estimado; com o WhatsApp oficial configurado, envia automático por template aprovado.",
  "configuracoes:Rotinas Diárias:Modelos de Mensagem": "Modelos de mensagem com variáveis como nome do cliente e prévia antes de usar na campanha.",
  "configuracoes:Rotinas Diárias:Contextos": "Contextos das rotinas diárias, para organizar campanha e modelo por situação de uso.",
  // Relatórios — Captação
  "relatorios:Captação:Controle Leads": "Leads do período por origem e etapa, para saber de onde veio cada contato e o que virou cliente.",
  "relatorios:Captação:Beeviral": "Indicações pelo Beeviral: quem indicou, quem chegou e o que converteu.",
  // Relatórios — Agendamentos
  "relatorios:Agendamentos:Marcação Cliente": "Marcações feitas por cliente no período, para enxergar quem agenda e quem some.",
  "relatorios:Agendamentos:Efetivações Agendamento CRC": "Agendamentos efetivados pelo CRC, medindo o trabalho da central de relacionamento.",
  "relatorios:Agendamentos:Localizar Agendamento": "Localizar um agendamento específico por cliente, profissional ou período.",
  "relatorios:Agendamentos:Novos Clientes": "Clientes novos que entraram no período, com a origem de cada um.",
  "relatorios:Agendamentos:Clientes Sem Agenda": "Clientes cadastrados sem nenhum agendamento, lista pronta para chamar de volta.",
  "relatorios:Agendamentos:Tempo Atendimento": "Tempo médio de atendimento por profissional e procedimento, do início ao fim da consulta.",
  "relatorios:Agendamentos:Agendamentos CRC": "Agendamentos feitos pelo CRC no período, separados dos marcados na recepção.",
  "relatorios:Agendamentos:Radiografias Não Realizadas": "Radiografias pedidas e não realizadas, para cobrar o exame que ficou pendente.",
  "relatorios:Agendamentos:Agendamentos Confirmados Pelo Bot": "Agendamentos confirmados pelo bot de mensagens, separados da confirmação humana.",
  // Relatórios — Orç/Tratamentos
  "relatorios:Orç/Tratamentos:Comparativo Tabelas": "Comparativo entre tabelas de preço, mostrando a diferença do mesmo procedimento em cada tabela.",
  "relatorios:Orç/Tratamentos:Tratamentos Ativos": "Tratamentos em andamento, com cliente, profissional e etapa atual.",
  "relatorios:Orç/Tratamentos:Indicações": "Indicações recebidas e quem indicou, para agradecer e medir a boca a boca.",
  "relatorios:Orç/Tratamentos:Controle Índices": "Índices de controle do período reunidos, para acompanhar a meta sem abrir dez telas.",
  "relatorios:Orç/Tratamentos:Clientes Cadastrados": "Clientes cadastrados no período, com data de entrada e origem.",
  "relatorios:Orç/Tratamentos:Tratamentos Concluídos": "Tratamentos concluídos no período, base para pós-venda e pesquisa de satisfação.",
  "relatorios:Orç/Tratamentos:Controle Retornos": "Retornos previstos e vencidos, para chamar quem precisa voltar à clínica.",
  "relatorios:Orç/Tratamentos:Radiografias Não Realizadas": "Radiografias do plano de tratamento que ainda não foram feitas, pelo lado do tratamento.",
  "relatorios:Orç/Tratamentos:Procedimentos Genéricos": "Procedimentos genéricos realizados no período e quanto geraram.",
  "relatorios:Orç/Tratamentos:Controle Efetivações": "Efetivações de orçamento em tratamento, medindo quantos orçamentos viraram venda.",
  "relatorios:Orç/Tratamentos:Orçamentos Especialidade": "Orçamentos por especialidade, para ver onde a clínica vende mais e onde trava.",
  "relatorios:Orç/Tratamentos:Consolidado do Dia": "Consolidado do dia pelo lado clínico: atendimentos, tratamentos e produção do dia.",
  "relatorios:Orç/Tratamentos:Gastos Protéticos": "Gastos protéticos do período por prestador e laboratório.",
  "relatorios:Orç/Tratamentos:Gastos Radiológicos": "Gastos com radiologia do período, separados dos outros custos clínicos.",
  "relatorios:Orç/Tratamentos:Projeto Escola Empresa": "Atendimentos do projeto escola/empresa, com os participantes do período.",
  "relatorios:Orç/Tratamentos:Indicações Dentistas": "Indicações feitas por dentistas parceiros e o que cada uma gerou.",
  "relatorios:Orç/Tratamentos:Finalização Automática Tratamentos": "Tratamentos finalizados automaticamente pela regra do sistema, para conferir antes de encerrar.",
  "relatorios:Orç/Tratamentos:Aniversário Clientes": "Aniversariantes do período, lista pronta para mensagem de parabéns e campanha.",
  // Relatórios — Financeiro
  "relatorios:Financeiro:Painel Lucro Anual": "Lucro mês a mês do ano em gráfico, com receita, despesa e resultado acumulado.",
  "relatorios:Financeiro:Fatura Versus Despesas Franqueadora": "Fatura comparada às despesas com a franqueadora, para ver o custo da franquia no resultado.",
  "relatorios:Financeiro:Clientes em Débito": "Clientes com débito em aberto, com valor e tempo de atraso de cada um.",
  "relatorios:Financeiro:Consolidado do Dia": "Consolidado financeiro do dia: entradas, saídas e saldo do caixa.",
  "relatorios:Financeiro:Controle Débito": "Controle de débitos por cliente e vencimento, para organizar a cobrança.",
  "relatorios:Financeiro:Fatura Versus Despesas": "Fatura do período contra as despesas, mostrando se a operação se pagou.",
  "relatorios:Financeiro:Venda Contratos O D C": "Vendas de contratos ODC no período, com valor e vendedor.",
  "relatorios:Financeiro:Centro Custos": "Despesas agrupadas por centro de custo, para saber onde o dinheiro está indo.",
  "relatorios:Financeiro:Controle Cancelamentos": "Cancelamentos do período e o valor perdido com cada um.",
  "relatorios:Financeiro:Cartão Fidelidade": "Pontos de fidelidade emitidos e resgatados no período, por cliente.",
  "relatorios:Financeiro:Previsão Créditos": "Previsão de créditos a receber nos próximos vencimentos, para planejar o caixa.",
  "relatorios:Financeiro:Cobranças Vencidas": "Cobranças vencidas e não pagas, ordenadas para a cobrança começar pela mais antiga.",
  "relatorios:Financeiro:Controle Cheque Sem Fundo": "Cheques devolvidos sem fundo e o que ainda falta recuperar de cada um.",
  "relatorios:Financeiro:Venda Contrato Oralvidas": "Vendas de contrato Oralvidas no período, com parcelas geradas de cada venda.",
  "relatorios:Financeiro:Cobranças Dentalvidas por Motivo de Rejeição": "Cobranças Dentalvidas rejeitadas agrupadas pelo motivo, para corrigir a causa da rejeição.",
  "relatorios:Financeiro:Nota Negócios Dentalvidas": "Notas de negócios do Dentalvidas no período, para conferência com o plano.",
  // Relatórios — Telefonia/SMS, SMS, Autorizações, Estoque
  "relatorios:Telefonia/SMS:Telefones Inválidos": "Clientes com telefone inválido ou incompleto, para corrigir o cadastro antes da campanha.",
  "relatorios:SMS:Relatório S M S Completo": "Todos os disparos de campanha registrados, com canal, destinatário e status de envio.",
  "relatorios:Autorizações:Autorização Ações Sócio": "Auditoria real de ações: quem criou, editou ou excluiu cada registro, e quando.",
  "relatorios:Autorizações:Usuários Ativos": "Usuários ativos no sistema e a última ação de cada um.",
  "relatorios:Estoque:Cadastro Produto": "Produtos cadastrados vistos como relatório, com saldo e seção de cada item.",
};

const enc = encodeURIComponent;

function blockSteps(moduleName: string, slug: string, blocks: string[]): Step[] {
  return blocks.map((block) => ({
    route: `/oraldents/${slug}?sub=${enc(block)}`,
    selector: "main",
    module: moduleName,
    title: `${moduleName} › ${block}`,
    text: DESC[`${slug}:${block}`] ?? `Bloco ${block} do módulo ${moduleName}.`,
  }));
}

function tabSteps(moduleName: string, slug: string, tabs: Record<string, string[]>): Step[] {
  return Object.entries(tabs).flatMap(([aba, blocks]) =>
    blocks.map((block) => ({
      route: `/oraldents/${slug}?aba=${enc(aba)}&sub=${enc(block)}`,
      selector: "main",
      module: moduleName,
      title: `${moduleName} › ${aba} › ${block}`,
      text: DESC[`${slug}:${aba}:${block}`] ?? `Bloco ${block}, na aba ${aba} de ${moduleName}.`,
    })),
  );
}

const STEPS: Step[] = [
  { route: "/oraldents/inicio", module: "Início", title: "Bem-vindo ao Oraldents",
    text: "Este tutorial passa por todos os submódulos da plataforma, um por um, navegando com você até a tela de cada bloco. Ele abre sozinho ao entrar até você desativar. Se um módulo inteiro não interessar agora, use Pular módulo." },
  { route: "/oraldents/inicio", selector: "aside", module: "Início",
    title: "Menu lateral",
    text: "Todos os módulos ficam aqui, agrupados. A setinha ao lado de cada módulo abre os blocos dele direto, sem precisar entrar e procurar." },
  { route: "/oraldents/inicio", selector: "header", module: "Início",
    title: "Busca e unidade",
    text: "No topo você busca qualquer módulo pelo nome e troca a unidade de atendimento. Tudo que você vê e lança é da unidade selecionada aqui." },
  { route: "/oraldents/inicio", selector: "main", module: "Início",
    title: "Dashboard",
    text: "A tela inicial resume o dia com números calculados de verdade: atendimentos de hoje, receita do mês, vencidos, aniversariantes, estoque baixo e retornos de lead. Clique num cartão para ir direto ao lugar." },
  { route: "/oraldents/clientes", selector: "main", module: "Clientes",
    title: "Clientes",
    text: "Cadastro direto em tabela: buscar seleciona, Novo Cliente cria. Abrindo o cliente você vê a ficha com histórico, débitos, documentos e pontos de fidelidade." },
  { route: "/oraldents/agenda", selector: "main", module: "Agenda",
    title: "Agenda",
    text: "Agendamentos por cadeira e profissional, com conflito de horário bloqueado (encaixe só quando você confirma), duração, reagendar e fluxo de status do atendimento." },
  ...blockSteps("Documentos", "documentos", DOCUMENTOS_BLOCKS),
  ...blockSteps("Convênio", "convenio", CONVENIO_BLOCKS),
  ...blockSteps("Financeiro", "financeiro", FINANCEIRO_BLOCKS),
  ...blockSteps("Captação", "captacao", CAPTACAO_BLOCKS),
  ...blockSteps("CRM", "crm", CRM_BLOCKS),
  ...tabSteps("Relatórios", "relatorios", RELATORIOS_TABS),
  { route: "/oraldents/desempenho", selector: "main", module: "Desempenho",
    title: "Desempenho",
    text: "Indicadores da rede e de cada unidade, com o mês filtrando de verdade. Número sem base aparece como traço, nunca como zero inventado." },
  ...blockSteps("NPS", "nps", NPS_BLOCKS),
  ...blockSteps("BI", "bi", BI_BLOCKS),
  ...blockSteps("Painel Atendimento", "painel-atendimento", PAINEL_BLOCKS),
  ...blockSteps("Estoque", "estoque", ESTOQUE_BLOCKS),
  ...blockSteps("Emissão de NF-e", "nfe", NFE_BLOCKS),
  ...tabSteps("Configurações", "configuracoes", CONFIG_TABS),
  ...blockSteps("Assinaturas Digitais", "assinaturas", ASSINATURAS_BLOCKS),
  { route: "/oraldents/inicio", module: "Início", title: "Pronto, você viu tudo",
    text: "Você passou por todos os submódulos. A trilha no topo de cada tela mostra onde você está e volta clicando. Se quiser rever, o botão Tutorial no canto da tela reabre este guia. Ao concluir, ele não abre mais sozinho." },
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

  // Navega junto com o usuário até a tela do passo (só quando avança).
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
  // Salta para o primeiro passo do próximo módulo.
  const skipModule = useCallback(() => {
    const idx = STEPS.findIndex((s, i) => i > step && s.module !== current.module);
    if (idx === -1) disable();
    else setStep(idx);
  }, [step, current.module, disable]);

  if (!open) {
    return (
      <button type="button" onClick={restart} title="Abrir o tutorial guiado"
        className="btn-ghost fixed bottom-5 right-5 z-40 shadow-lg">
        <GraduationCap size={16} />Tutorial
      </button>
    );
  }

  const last = step === STEPS.length - 1;
  const hasNextModule = STEPS.some((s, i) => i > step && s.module !== current.module);
  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  // Cartão do passo: perto da área destacada no desktop, embaixo no celular.
  const cardStyle: React.CSSProperties = rect && window.innerWidth >= 768
    ? {
        left: Math.min(Math.max(rect.left, 16), window.innerWidth - 396),
        top: rect.bottom + 340 < window.innerHeight ? rect.bottom + 14 : Math.max(16, rect.top - 340),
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
            {current.module} · Passo {step + 1} de {STEPS.length}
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
        {hasNextModule && (
          <button type="button" className="btn-ghost w-full mt-2" onClick={skipModule}>
            <FastForward size={15} />Pular módulo {current.module}
          </button>
        )}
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
