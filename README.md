<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:1a0b1e,50:2d0a33,100:6A1B6E&height=200&section=header&text=Oraldents&fontSize=68&fontColor=e6efe9&fontAlignY=36&desc=ERP%20de%20gest%C3%A3o%20odontol%C3%B3gica%20%C2%B7%20Next.js%20%2B%20PostgreSQL&descSize=18&descAlignY=56&descColor=E91E63&animation=fadeIn" width="100%" alt="Oraldents" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=20&duration=2600&pause=900&color=E91E63&center=true&vCenter=true&width=640&lines=Login+%E2%86%92+unidade+%E2%86%92+16+m%C3%B3dulos;Agenda+%C2%B7+Clientes+%C2%B7+Financeiro;NPS+%C2%B7+BI+%C2%B7+Painel+Atendimento;CRUD+real+%C2%B7+PostgreSQL+%C2%B7+Prisma" alt="Login → unidade → 16 módulos · Agenda, Clientes, Financeiro · NPS, BI, Painel Atendimento" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-E91E63?style=for-the-badge&logo=nextdotjs&logoColor=e6efe9&labelColor=1a0b1e" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-E91E63?style=for-the-badge&logo=react&logoColor=e6efe9&labelColor=1a0b1e" alt="React 19" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-E91E63?style=for-the-badge&logo=postgresql&logoColor=e6efe9&labelColor=1a0b1e" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Prisma-6-E91E63?style=for-the-badge&logo=prisma&logoColor=e6efe9&labelColor=1a0b1e" alt="Prisma 6" />
  <img src="https://img.shields.io/badge/Tailwind-3-E91E63?style=for-the-badge&logo=tailwindcss&logoColor=e6efe9&labelColor=1a0b1e" alt="Tailwind CSS 3" />
  <img src="https://img.shields.io/badge/Docker-Compose-E91E63?style=for-the-badge&logo=docker&logoColor=e6efe9&labelColor=1a0b1e" alt="Docker Compose" />
</p>

<p align="center">
  <a href="#-começando"><b>🚀 Começando</b></a> ·
  <a href="#-módulos">Módulos</a> ·
  <a href="#-stack">Stack</a> ·
  <a href="#-arquitetura">Arquitetura</a> ·
  <a href="#-rotas-principais">Rotas</a> ·
  <a href="#-banco-de-dados">Banco</a>
</p>

---

## 💡 Sobre

**Oraldents** é um ERP de gestão odontológica em Next.js + TypeScript + Tailwind + PostgreSQL + Prisma. Do login à seleção de unidade, do menu inicial com os 16 módulos à Agenda, ao Financeiro e aos sistemas com login próprio (NPS, BI e Painel Atendimento): tudo com CRUD real no banco, filtros e paginação — sem telas "em breve" e sem dados fixos no código.

O seed usa apenas dados de exemplo.

```mermaid
flowchart LR
    L["Login<br/>/oraldents/login"] --> U["Selecionar unidade<br/>Arcos · Bambui · Formiga · Piumhi"]
    U --> H["Menu inicial<br/>/oraldents/inicio"]
    H --> M["16 módulos<br/>Agenda · Clientes · Financeiro..."]
    M --> S["NPS · BI · PdV<br/>login próprio, nova aba"]

    classDef n fill:#2d0a33,stroke:#E91E63,stroke-width:2px,color:#e6efe9;
    class L,U,H,M,S n;
```

## 🧩 Módulos

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>👥 Clientes <code>/oraldents/clientes</code></h3>
      Cadastrar Novo Cliente e Selecionar Cliente (busca Por Nome / Por CPF/CNPJ), com prontuário, agenda, orçamentos, tratamentos, financeiro e documentos.
    </td>
    <td width="50%" valign="top">
      <h3>📅 Agenda <code>/oraldents/agenda</code></h3>
      Agenda do dia 08:00–20:00 por profissional, com consultório e CRO, criação de agendamento, confirmar, atender, remarcar, cancelar e marcar falta.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>💰 Financeiro <code>/oraldents/financeiro</code></h3>
      15 blocos, incluindo Dashboard Financeiro com Recebimentos, Despesas e Saldo em Caixa calculados das transações, Contas a Pagar e a Receber.
    </td>
    <td width="50%" valign="top">
      <h3>📄 Documentos <code>/oraldents/documentos</code></h3>
      Atestados, Receitas, Imprime Documentos, Anexar Documentos e Contratos Franqueados, com editor e pré-visualização.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🤝 Convênio <code>/oraldents/convenio</code></h3>
      14 blocos Dentalvidas / Oralvidas / Bpa (SIA) / P.A. Dentalvidas: acompanhamento, cadastro, cobrança e exportação.
    </td>
    <td width="50%" valign="top">
      <h3>⚙️ Configurações <code>/oraldents/configuracoes</code></h3>
      5 abas (Clínica, Agenda, Procedimentos, Sistema, Rotinas Diárias) com 35 blocos de CRUD: unidades, profissionais, procedimentos, usuários, troca de unidade e de senha.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Relatórios · Captação · Desempenho <code>/oraldents/relatorios</code></h3>
      8 abas de relatórios, incluindo Agendamentos Bot e Radiografias, que aparecem duas vezes, funil de leads e KPIs por unidade.
    </td>
    <td width="50%" valign="top">
      <h3>📦 Estoque <code>/oraldents/estoque</code></h3>
      Controle Estoque, Cadastro Produto, Movimentação Estoque, Cadastro Fornecedor, Cadastro Fabricante e Estoque mínimo, com alerta de mínimo.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⭐ NPS · 📈 BI · 🖥️ Painel Atendimento</h3>
      Sistemas com login próprio, abertos em nova aba: NPS v0.0.15 (<code>/nps/login</code>), BI v1.3.0 (<code>/bi/pages/login</code>) e PdV v0.0.1 (<code>/pdv/login</code>).
    </td>
    <td width="50%" valign="top">
      <h3>🧾 NF-e · 💼 CRM · ✍️ Assinaturas Digitais <i>(Beta)</i></h3>
      Emissão de NF-e (sem integração SEFAZ nesta versão), CRM com funil comercial e Assinaturas Digitais com gestão de documentos.
    </td>
  </tr>
</table>

## 🧰 Stack

<p>
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,postgres,prisma,docker,githubactions&theme=dark" alt="Next.js, React, TypeScript, Tailwind, PostgreSQL, Prisma, Docker, GitHub Actions" />
</p>

| Camada | Tecnologia |
| --- | --- |
| Frontend | [Next.js 15](https://nextjs.org/) (App Router), [React 19](https://react.dev/), TypeScript 5 |
| Estilo e UI | [Tailwind CSS 3](https://tailwindcss.com/) |
| Banco | PostgreSQL 16 + [Prisma 6](https://www.prisma.io/) (`prisma/schema.prisma`, migrations e seed) |
| Autenticação | Sessão por cookie (HMAC) + senha com hash bcrypt, validação com [Zod](https://zod.dev/) |
| Deploy local | Docker Compose (Postgres 16) |

## 🚀 Começando

### Variáveis de ambiente

Crie um `.env` na raiz (veja `.env.example`):

| Variável | Para quê |
| --- | --- |
| `DATABASE_URL` | Conexão com o PostgreSQL (padrão: Postgres do docker-compose, `oraldents`) |
| `SESSION_SECRET` | Assina o cookie de sessão |
| `NEXTAUTH_SECRET` | Segredo equivalente (compatibilidade) |

### Comandos

```bash
cp .env.example .env
docker compose up -d
npx prisma migrate dev
npm run prisma:seed
npm install
npm run dev          # servidor de desenvolvimento em http://localhost:3000
```

Sem Docker, suba um PostgreSQL 16 local e ajuste `DATABASE_URL` no `.env`.

### Login de teste

- Usuário: `gestao`
- Senha: `Admin@123`
- **Troque a senha após a instalação** (Configurações > Sistema > Cadastro de Usuários / Troca de Senha).

<details>
<summary><b>📜 Todos os scripts</b></summary>

| Script | O que faz |
| --- | --- |
| `npm run dev` | Desenvolvimento em http://localhost:3000 |
| `npm run build` / `start` | Build e servidor de produção |
| `npm run lint` | ESLint |
| `npm run prisma:generate` | `prisma generate` |
| `npm run prisma:migrate` | `prisma migrate dev` |
| `npm run prisma:push` | `prisma db push` |
| `npm run prisma:seed` | Seed com `tsx prisma/seed.ts` — **use este comando, não `npx prisma db seed`** |
| `node scripts/testar-blocos.mjs` | Teste de integração: cria, lista, edita e exclui em cada bloco CRUD (app rodando; `BASE_URL` opcional) |

</details>

## 🧱 Arquitetura

> Fluxos detalhados, contrato da API e referência das funções: **[docs/FLUXOS.md](docs/FLUXOS.md)**.

```mermaid
flowchart LR
    U["Usuário"] --> APP["Next.js<br/>App Router"]
    APP --> API["/api/**<br/>auth + unidade checados"]
    API --> DB[("PostgreSQL<br/>Prisma")]
    APP --> PG["Páginas por módulo<br/>sessão por cookie"]

    classDef n fill:#2d0a33,stroke:#E91E63,stroke-width:2px,color:#e6efe9;
    class U,APP,API,DB,PG n;
```

- **Fluxo de autenticação:** o login valida usuário e senha (bcrypt), gera sessão em cookie assinado (HMAC) e redireciona para a seleção de unidade. "Lembrar de mim" prolonga a sessão. Todo registro pertence a uma unidade (`unitId`); as consultas filtram pela unidade da sessão. Usuário comum só acessa as unidades marcadas no cadastro dele (Configurações › Clínica › Permissões); administrador acessa todas.
- **Rotas de API:** ficam em `src/app/api/**/route.ts` — login, logout, seleção de unidade, CRUD genérico (`/api/crud/[model]`), favoritos e status do PdV.
- **Banco:** Prisma em `prisma/schema.prisma`, sempre com queries pelo ORM. O seed está em `prisma/seed.ts`.

<details>
<summary><b>📂 Estrutura de pastas</b></summary>

```text
src/
├── app/
│   ├── oraldents/        login · selecionar-unidade · (app)/inicio, agenda, clientes...
│   ├── nps/              login · unidade · dashboard · callcenter · relatorios
│   ├── bi/               pages/login · dashboard · indicador/[slug] · campeonatos · legado
│   ├── pdv/              login · painel
│   └── api/              auth · crud/[model] · favorites · pdv/status
├── components/           Sidebar, ModuleShell, CrudTable, FilterBar, Logo...
├── lib/                  auth, prisma, modules, utils
prisma/
├── schema.prisma         36 models
├── seed.ts               4 unidades, gestao, profissionais, estoque, NPS/BI/PdV
└── migrations/           migration inicial
```

</details>

## 🗺️ Rotas principais

- `/` → `/oraldents/login`
- `/oraldents/login` — login (Bem-vindo de volta!)
- `/oraldents/selecionar-unidade` — Arcos (pré-selecionada), Bambui, Formiga, Piumhi
- `/oraldents/inicio` — Menu inicial com os 16 módulos
- `/oraldents/agenda` — Agenda 08:00–20:00 por profissional
- `/oraldents/clientes` — Cadastrar Novo Cliente / Selecionar Cliente
- `/oraldents/documentos` — Atestados, Receitas, Imprime Documentos, Anexar Documentos, Contratos Franqueados
- `/oraldents/convenio` — 14 blocos Dentalvidas / Oralvidas / Bpa (SIA) / P.A. Dentalvidas
- `/oraldents/financeiro` — 15 blocos
- `/oraldents/financeiro/dashboard` — Recebimentos / Despesas / Saldo em Caixa, Contas a Receber e a Pagar
- `/oraldents/configuracoes` — 5 abas (Clínica, Agenda, Procedimentos, Sistema, Rotinas Diárias)
- `/oraldents/relatorios` — 8 abas, incluindo Agendamentos Bot e Radiografias, que aparecem duas vezes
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

## 🗄️ Banco de dados

Prisma (`prisma/schema.prisma`): Unit, User, UserUnit, UserProfile, Client, Professional, Specialty, Chair, Appointment, Procedure, ProcedureItem, PriceTable, Package, Evaluation, Agreement, Lead, FinancialAccount, FinancialTransaction, Installment, Supplier, Manufacturer, StockProduct, StockSection, StockMovement, Document, DocumentTemplate, NpsSurvey, NpsResponse, BiIndicator, BiIndicatorValue, PdvAttendance, DigitalSignature, MessageTemplate, SmsCampaign, Invoice, FavoriteModule.

Seed (`prisma/seed.ts`): 4 unidades, usuário gestao, perfis, especialidades, profissionais com CRO, cadeiras (Arcos 4, Bambui 4, Formiga 5, Piumhi 6), procedimentos, tabelas de preços, 5 clientes de exemplo, agendamentos, contas e transações de dezembro/2026, produtos de estoque, leads, convênios Dentalvidas e Oralvidas, NPS, BI e PdV.

## ⚠️ Limites honestos

- NF-e, CRM e Assinaturas Digitais são **Beta**. A NF-e não integra com a SEFAZ nesta versão — gera a nota internamente.
- NPS, BI e PdV têm **login próprio** e abrem em nova aba.
- O login foi testado contra um PostgreSQL 16 vivo (`gestao` / `Admin@123` → ok; senha errada → erro genérico). Sem banco, as páginas renderizam com estados vazios e o login informa que o banco está indisponível.
- Se o `npm install` falhar ao baixar os engines do Prisma (proxy/rede), retente o comando ou baixe os binários para o cache do Prisma — no Fedora com Docker o fluxo do README é o caminho esperado.

<br />

<p align="center">
  <a href="https://www.bytecodegroup.com.br"><img src="https://raw.githubusercontent.com/Byte-Code-Group/.github/main/assets/banner-pt.png" width="100%" alt="Byte Code Group — software feito com engenharia" /></a>
</p>
