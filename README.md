# Oraldents — ERP Codefy (recriação do zero)

Recriação do ERP Codefy / Oraldents em Next.js + TypeScript + Tailwind + PostgreSQL + Prisma, a partir do mapeamento somente leitura feito em 2026-12-07. Nenhum dado real de cliente foi copiado — o seed usa apenas dados de exemplo.

## Login de teste

- Usuário: `gestao`
- Senha: `Admin@123`
- **Troque a senha após a instalação** (Configurações > Sistema > Cadastro de Usuários / Troca de Senha).

## Rodar localmente (Fedora / Linux com Docker)

```bash
cp .env.example .env
# ajuste DATABASE_URL se necessário (o padrão aponta para o Postgres do docker-compose)
docker compose up -d
npx prisma migrate dev
npm run prisma:seed
npm install
npm run dev
# abra http://localhost:3000 — vai para /oraldents/login
```

Sem Docker, suba um PostgreSQL 16 local e ajuste `DATABASE_URL` no `.env`.

## Build

```bash
npm run build
npm start
```

## Rotas principais

- `/` → `/oraldents/login`
- `/oraldents/login` — login Codefy (Bem-vindo de volta!)
- `/oraldents/selecionar-unidade` — Arcos (pré-selecionada), Bambui, Formiga, Piumhi
- `/oraldents/inicio` — Menu inicial com os 16 módulos
- `/oraldents/agenda` — Agenda 08:00–20:00 por profissional
- `/oraldents/clientes` — Cadastrar Novo Cliente / Selecionar Cliente
- `/oraldents/documentos` — Atestados, Receitas, Imprime Documentos, Anexar Documentos, Contratos Franqueados
- `/oraldents/convenio` — 14 blocos Dentalvidas / Oralvidas / Bpa (SIA) / P.A. Dentalvidas
- `/oraldents/financeiro` — 15 blocos
- `/oraldents/financeiro/dashboard` — Recebimentos / Despesas / Saldo em Caixa, Contas a Receber e a Pagar
- `/oraldents/configuracoes` — 5 abas (Clínica, Agenda, Procedimentos, Sistema, Rotinas Diárias)
- `/oraldents/relatorios` — 8 abas, incluindo os blocos duplicados do original (Agendamentos Bot e Radiografias)
- `/oraldents/captacao` — Cadastro Leads / Painel Controle de Leads
- `/oraldents/desempenho` — abas Geral / Financeiro, KPIs por unidade
- `/oraldents/estoque` — Controle Estoque, Cadastro Produto, Movimentação, Fornecedor, Fabricante, Estoque mínimo
- `/oraldents/nfe` — Emissão de NF-e **(Beta)**, sem integração SEFAZ
- `/oraldents/crm` — CRM **(Beta)**
- `/oraldents/assinaturas` — Assinaturas Digitais **(Beta)**

## Sistemas com login próprio (abrem em nova aba a partir do Menu inicial)

- NPS — `/nps/login` → `/nps/unidade` → `/nps/dashboard` e `/nps/dashboard/todas`, CRC em `/nps/callcenter/responder`, relatórios em `/nps/relatorios/*` (notas, disparos, ligações, participantes-unidade, retorno-mensal, ranking, ranking-prestadores). Versão 0.0.15. Seed Arcos Dez/2026: 21 Opniões, NPS 48.
- BI — `/bi/pages/login` → `/bi/dashboard`, detalhe `/bi/indicador/<slug>`, `/bi/campeonatos`, `/bi/painel-supervisora`, app legado em `/bi/legado`. Versão 1.3.0. Catálogo com cerca de 340 indicadores no seed (grupos e metas do inventário).
- Painel Atendimento (PdV) — `/pdv/login` → `/pdv/painel`, abas Manhã/Tarde, tabela com colunas Hora/Paciente/Clínica/Anamnese/Indicações/Q1/Indicou Amigo/Parcelamento/Aprovação/Q2/Reagendado, modal INDICAÇÕES E ORÇAMENTOS. Versão 0.0.1.

## Banco de dados

Prisma (`prisma/schema.prisma`): Unit, User, UserUnit, UserProfile, Client, Professional, Specialty, Chair, Appointment, Procedure, ProcedureItem, PriceTable, Package, Evaluation, Agreement, Lead, FinancialAccount, FinancialTransaction, Installment, Supplier, Manufacturer, StockProduct, StockSection, StockMovement, Document, DocumentTemplate, NpsSurvey, NpsResponse, BiIndicator, BiIndicatorValue, PdvAttendance, DigitalSignature, MessageTemplate, SmsCampaign, Invoice, FavoriteModule.

Seed (`prisma/seed.ts`): 4 unidades, usuário gestao, perfis, especialidades, profissionais com CRO, cadeiras (Arcos 4, Bambui 4, Formiga 5, Piumhi 6), procedimentos, tabelas de preços, 5 clientes de exemplo, agendamentos, contas e transações de dezembro/2026, produtos de estoque, leads, convênios Dentalvidas e Oralvidas, NPS, BI e PdV.
