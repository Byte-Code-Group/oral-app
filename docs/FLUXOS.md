# Oraldents: fluxos e funções

Este documento explica como o sistema funciona por dentro: o caminho do usuário, o que cada tela chama, as regras da API e as funções compartilhadas. Para instalar e rodar, veja o [README](../README.md).

---

## 1. Visão geral

```mermaid
flowchart LR
    B["Navegador"] -->|páginas| P["Next.js App Router<br/>src/app/**/page.tsx"]
    B -->|fetch JSON| A["API<br/>src/app/api/**/route.ts"]
    P -->|server components leem direto| DB[("PostgreSQL<br/>Prisma")]
    A --> DB
    P -. cookie oral_session .-> AUTH["lib/auth.ts"]
    A -. cookie oral_session + oral_unit .-> AUTH
```

O sistema tem dois tipos de tela:

- **Server components** (sem `"use client"`): leem o banco direto com Prisma na hora de montar a página. Exemplos: Início, Agenda (carga inicial), NPS, BI, PdV.
- **Client components** (`"use client"`): rodam no navegador e falam com a API via `fetch`. Exemplos: `CrudTable`, Agenda (ações), ficha do cliente, Captação, Desempenho.

Toda gravação passa pela API. Nenhuma tela grava no banco direto.

---

## 2. Autenticação e unidade

### 2.1 Fluxo

```mermaid
sequenceDiagram
    actor U as Usuário
    participant L as /oraldents/login
    participant API as /api/auth/*
    participant S as /oraldents/selecionar-unidade
    participant H as /oraldents/inicio
    U->>L: usuário + senha (+ lembrar de mim)
    L->>API: POST /api/auth/login
    API-->>L: 200 + cookie oral_session (1 ou 30 dias)
    L->>S: redireciona
    S->>API: POST /api/auth/select-unit {unitId}
    API-->>S: 200 + cookie oral_unit (assinado, 30 dias)
    S->>H: redireciona
    Note over H: layout (app) exige sessão:<br/>sem cookie volta ao login
```

### 2.2 Cookies

| Cookie | Conteúdo | Quem cria | Validade |
| --- | --- | --- | --- |
| `oral_session` | `base64url(userId.expiração.HMAC)` | `POST /api/auth/login` | 1 dia, ou 30 com "Lembrar de mim" |
| `oral_unit` | `base64url(unitId.HMAC)` | `POST /api/auth/select-unit` | 30 dias |

Os dois são `httpOnly`, `sameSite=lax` e `secure` em produção. O HMAC usa `SESSION_SECRET`. Quem trocar o valor do cookie na mão invalida a assinatura.

### 2.3 Unidade atual: `getCurrentUnitId()`

A ordem de decisão é esta:

1. O cookie `oral_unit`, se for válido e a unidade existir.
2. Senão, a primeira unidade vinculada ao usuário (`UserUnit`).
3. Senão, a primeira unidade do sistema, por data de criação.

Assim, nenhum registro é gravado sem unidade.

### 2.4 Proteção das rotas

| Área | Como protege | Sem sessão vai para |
| --- | --- | --- |
| `/oraldents/(app)/*` | `src/app/oraldents/(app)/layout.tsx` chama `getCurrentUser()` | `/oraldents/login` |
| NPS | `requireAuth("/nps/login")` em cada página e no layout de `/nps/unidade` | `/nps/login` |
| BI | `requireAuth("/bi/pages/login")` | `/bi/pages/login` |
| PdV | `requireAuth("/pdv/login")` | `/pdv/login` |
| API | Cada handler chama `getCurrentUser()` | resposta `401` |

NPS, BI e PdV usam **o mesmo usuário e a mesma sessão** do ERP. O "login próprio" de cada um é só uma tela de entrada.

### 2.5 Login: proteções

- Usuário inexistente compara a senha contra um hash falso, para que a demora seja a mesma de uma senha errada e não revele quais usuários existem.
- 8 falhas em 15 minutos, por usuário + IP, bloqueiam novas tentativas por 15 minutos. O contador fica na memória do processo e zera quando o servidor reinicia.
- A mensagem de erro é sempre a mesma: "Usuário ou senha inválidos."

### 2.6 Permissão de administrador

`isAdmin(user)` é verdadeiro quando o perfil se chama `Administrador` ou tem a permissão `todos`. Só administrador lista usuários e grava `users` e `units`.

---

## 3. API

### 3.1 CRUD genérico: `/api/crud/[model]`

Uma rota atende 27 tabelas. O `[model]` precisa estar na lista `MODELS` de `src/app/api/crud/[model]/route.ts`. Fora dela, a resposta é `400 modelo inválido`.

| Método | URL | Faz |
| --- | --- | --- |
| `GET` | `/api/crud/clients?q=ana&page=1&take=10&kind=…&scope=…` | Lista paginada, mais recente primeiro: `{ rows, total }` |
| `POST` | `/api/crud/clients` + JSON | Cria: `{ row }` |
| `PUT` | `/api/crud/clients?id=…` + JSON | Edita: `{ row }` |
| `DELETE` | `/api/crud/clients?id=…` | Exclui: `{ ok: true }` |

**Parâmetros do GET**

- `q`: busca sem diferenciar maiúsculas, nos campos `search` do modelo (ex.: clientes buscam em nome, CPF/CNPJ, e-mail e telefone).
- `page` e `take`: paginação. `take` vai de 1 a 500 e o padrão é 10.
- `kind`: filtro exato por tipo. Vale só para `documents`, `agreements` e `financialAccounts`.
- `scope`: bloco de origem (seção 3.2).

**Regras aplicadas a todo pedido**

| Regra | Onde |
| --- | --- |
| Precisa de sessão (`401` sem ela) | todos os métodos |
| Modelos marcados `unitScoped` filtram e gravam pela unidade atual | GET, POST |
| Editar ou excluir registro de outra unidade dá `403` | PUT, DELETE |
| No POST, um `unitId` explícito e existente é respeitado (usado pela Captação, que escolhe a filial) | POST |
| `id`, `createdAt`, `updatedAt` e `passwordHash` vindos da tela são descartados | `clean()` |
| `""` e `null` são ignorados no POST e limpam o campo no PUT | `clean()` |
| `"2026-12-09"` vira `"2026-12-09T00:00:00.000Z"` | `normalizeDate()` |
| Senha de usuário vira hash bcrypt, e o hash nunca volta na resposta | `prepareUserPassword()` e `stripSecrets()` |
| Ninguém exclui o próprio usuário | DELETE |
| Erros do Prisma viram mensagem em português (`P2002` repetido, `P2025` não encontrado, `P2003` vínculo) | `lib/apiError.ts` |

### 3.2 Blocos que dividem tabela (`sourceBlock`)

Vários blocos de tela gravam na mesma tabela. "Cobranças" e "Conta Corrente Cliente", por exemplo, gravam ambos em `installments`. Para que um não mostre os registros do outro, a tabela tem a coluna `sourceBlock` e a tela manda `scope`.

- A lista oficial de blocos por tabela está em `src/lib/sourceBlocks.ts`.
- `GET ?scope=x` lista só os registros do bloco `x`. No bloco **principal** de cada tabela também aparecem os registros antigos, com `sourceBlock` nulo.
- No POST e no PUT, um `sourceBlock` fora da lista dá `400`.
- No PUT, um registro não muda de bloco (`403`). Um registro antigo (nulo) adota o bloco onde foi editado.

### 3.3 Demais rotas

| Rota | Faz |
| --- | --- |
| `POST /api/auth/login` | Valida usuário e senha e cria `oral_session` |
| `POST /api/auth/logout` | Apaga os dois cookies e redireciona para `/oraldents/login` |
| `POST /api/auth/select-unit` | Grava `oral_unit` assinado (a unidade precisa existir) |
| `GET /api/auth/unit` | `{ name }` da unidade atual |
| `POST /api/favorites` | `{ module, favorite }`: marca ou desmarca a estrela de um módulo no Início |
| `POST /api/pdv/status` | `{ id, field, value }`: muda um status do Painel de Atendimento. Campos e valores aceitos ficam numa lista fixa |
| `GET /api/desempenho?mes=aaaa-mm` | Calcula os KPIs do mês: `{ values, units }` (seção 5.9) |

---

## 4. Componentes e funções compartilhadas

### 4.1 Componentes (`src/components`)

| Componente | Para quê |
| --- | --- |
| `AppShell`, `AppNav`, `Topbar` | Casca do ERP: barra lateral com módulos e subabas, seletor de unidade no topo e menu do usuário. Trocar a unidade chama `select-unit` e dispara o evento `oral:unit-changed`, que faz as tabelas abertas recarregarem |
| `CrudTable` | Tabela completa: busca, paginação de 10 itens, criar e editar em painel lateral, excluir com confirmação. Props principais: `model`, `columns`, `fields`, `kindFilter` e `scopeFilter`. Os campos obrigatórios (`*`) vêm do mapa `REQUIRED`, espelho do `schema.prisma` |
| `BlockHub` | Grade de cartões dos blocos de um módulo |
| `InlineBlock` | Bloco aberto dentro da página, com botão voltar |
| `ReportView` | Relatório genérico: período, busca, escolha de colunas, imprimir e baixar XLS (CSV com `;`) |
| `NovoClienteForm` | Ficha completa do cliente em abas, com validação, busca de CEP (ViaCEP) e responsável |
| `ClientesHub` | Tela de Clientes: `CrudTable` + `NovoClienteForm` |
| `SecaoEstoqueModal` | Controle de estoque por seção (CRUD de `stockSections` + produtos) |
| `Drawer`, `ConfirmDialog`, `Pagination`, `FilterBar` | Painel lateral, confirmação, paginação e campo de busca |
| `ModuleShell`, `NpsShell`, `BiShell` | Cascas dos sistemas NPS, BI e PdV |

### 4.2 Funções (`src/lib`)

| Função | Arquivo | Faz |
| --- | --- | --- |
| `signSession`, `verifySession` | `auth.ts` | Cria e valida o token de sessão (HMAC-SHA256, comparação em tempo constante) |
| `getCurrentUser` | `auth.ts` | Usuário logado com perfil, ou `null` |
| `getCurrentUnitId`, `getCurrentUnit` | `auth.ts` | Unidade atual (regra da seção 2.3) |
| `signUnitCookie`, `verifyUnitCookie` | `auth.ts` | Assina e valida o cookie de unidade |
| `isAdmin`, `cookieOptions` | `auth.ts` | Checagem de administrador e opções padrão dos cookies |
| `requireAuth(loginHref)` | `requireAuth.ts` | Server component: redireciona quando não há sessão |
| `apiError(e, contexto)` | `apiError.ts` | Converte erro do Prisma em resposta JSON em português e registra o detalhe no log |
| `SOURCE_BLOCKS`, `isScopedModel`, `isValidSourceBlock` | `sourceBlocks.ts` | Lista e validação dos blocos por tabela |
| `MODULES`, `*_BLOCKS`, `CONFIG_TABS`, `RELATORIOS_TABS`, `MODULE_SUBS` | `modules.ts` | Catálogo dos módulos, blocos e abas, a fonte única do menu |
| `usePageParam("sub" \| "aba", válidos)` | `usePageParam.ts` | Mantém o bloco ou a aba aberta sincronizado com a URL (`?sub=` / `?aba=`) |
| `STATUS_STYLE`, `statusStyle` | `statusStyles.ts` | Cor única por status de agendamento |
| `brl`, `fmtDate`, `fmtCell` | `utils.ts` | Formata moeda, data `dd/mm/aaaa` sem erro de fuso, e células de tabela (dinheiro detectado pelo nome da coluna) |
| `todayISO`, `monthStartISO`, `monthEndISO`, `currentMonth`… | `utils.ts` | Datas relativas a hoje. Nenhuma tela usa mês fixo no código |

---

## 5. Módulos do ERP

Todos ficam sob `/oraldents/(app)/` e usam o layout com sessão. A navegação entre blocos usa `?sub=Nome` (ou `?aba=Nome`), então recarregar a página mantém o bloco aberto, e a barra lateral abre direto no bloco.

### 5.1 Início (`/inicio`)

É um server component. Com filtro pela unidade atual, ele calcula:

- agendamentos de hoje, da semana e dos últimos 30 dias;
- receitas e despesas do mês;
- clientes (total e novos no mês);
- leads do mês contra o mês anterior;
- o NPS mais recente.

Mostra os 16 módulos com estrela de favorito (`/api/favorites`). Os atalhos `?novo=1` abrem direto "novo cliente" e "novo agendamento".

### 5.2 Clientes (`/clientes`)

`ClientesHub` lista `clients` da unidade. "Novo Cliente" e o lápis abrem a `NovoClienteForm`:

- **Aba 1, Dados Pessoais:** nome, documentos, contatos e endereço em campos separados (`address` guarda só o logradouro). O CEP preenche UF, cidade, bairro e logradouro.
- **Aba 2, Dados Complementares:** estado civil, cônjuge, profissão e trabalho.
- **Aba 3, Dados Responsável:** obrigatório só quando o botão "Responsável" está ligado.

O formulário salva com `POST` ou `PUT /api/crud/clients` e também exclui pela própria ficha.

### 5.3 Agenda (`/agenda`)

- **Carga (server):** profissionais, clientes e agendamentos da unidade a partir de 30 dias atrás.
- **Tela (client):** grade das 08:00 às 20:00 por profissional, com intervalo de 15 ou 30 minutos, mais filtros por profissional, especialidade e dia.
- **Clicar num horário vazio** cria um agendamento (`POST /api/crud/appointments`).
- **Clicar num agendamento** abre o detalhe, com edição e troca de status (`PUT`).

A troca de status é otimista: a tela muda na hora e volta ao valor anterior se a API falhar. Os status e as cores vêm de `statusStyles.ts`.

### 5.4 Blocos CRUD (Documentos, Convênio, Financeiro, Configurações, Estoque, NF-e, CRM, Assinaturas)

Todos seguem o mesmo padrão:

```mermaid
flowchart LR
    G["BlockHub<br/>(grade de blocos)"] -->|clique| I["InlineBlock"]
    I --> T["CrudTable<br/>model + fields + scope/kind"]
    T -->|GET/POST/PUT/DELETE| API["/api/crud/[model]"]
```

Cada página tem um mapa `MODEL_BY_BLOCK` (ou equivalente) que diz, para cada bloco, a tabela, as colunas, os campos do formulário e o `scope`.

| Módulo | Tabelas usadas | Observação |
| --- | --- | --- |
| Documentos | `documents` | `kindFilter` por bloco (Atestado, Receita, Contrato, Anexo) |
| Convênio | `agreements` | 13 blocos com `scope`. "Convênios Receber" agrega todos, com filtros |
| Financeiro | `financialAccounts`, `installments`, `financialTransactions` | "Boletos" e "Dashboard Financeiro" levam a `/financeiro/dashboard` |
| Configurações | 15 tabelas, em 5 abas | "Permissões" e "Opções Sistema" gravam usuários (só administrador) |
| Estoque | `suppliers`, `stockProducts`, `stockMovements`, `priceTables` | "Controle Estoque" abre o `SecaoEstoqueModal` |
| NF-e | `invoices`, `priceTables` | Sem integração com a SEFAZ |
| CRM | `leads` | |
| Assinaturas | `digitalSignatures`, `documentTemplates` | |

### 5.5 Dashboard Financeiro (`/financeiro/dashboard`)

Lê as notas (`invoices`) com parcela da unidade atual. Calcula recebimentos, despesas, saldo, contas a receber e a pagar e situação dos boletos.

### 5.6 Captação (`/captacao`)

Dois blocos, "Redes Sociais" e "Comércio". O formulário cadastra de 1 a N pacientes de uma vez como `leads`, com origem, tratamento, campanha e **filial**.

A lista de filiais vem do banco (`/api/crud/units`), e o `unitId` da filial escolhida é gravado no lead. Se parte dos leads falhar, a tela informa quantos foram salvos.

### 5.7 Relatórios (`/relatorios`)

São 8 abas de relatórios. Cada relatório usa o `ReportView` sobre a tabela certa. Os filtros de período e de busca rodam sobre até 500 registros da unidade.

### 5.8 Desempenho (`/desempenho`)

`GET /api/desempenho?mes=aaaa-mm` carrega as tabelas e calcula cerca de 50 KPIs: o **total** e **um valor por unidade cadastrada**. As colunas da tela vêm do campo `units` da resposta, então uma unidade nova aparece sozinha. O cabeçalho da coluna de total mostra o mês calculado.

---

## 6. Sistemas separados (mesma sessão)

### 6.1 NPS (`/nps/*`)

```mermaid
flowchart LR
    L["/nps/login"] --> U["/nps/unidade<br/>unidade + mês/ano"]
    U -->|POST select-unit| D["/nps/dashboard?mes&ano"]
    D --- T["/nps/dashboard/todas"]
    D --- C["/nps/callcenter/responder"]
    D --- R["/nps/relatorios/*"]
```

- `/nps/unidade` lista as unidades do banco. Ao confirmar, grava a unidade, que é o mesmo cookie do ERP, e abre o dashboard com o período escolhido.
- `/nps/dashboard` mostra a campanha (`NpsSurvey`) **da unidade selecionada no mês/ano escolhido**: disparos, detratores, neutros, promotores, NPS e as últimas avaliações.
- `/nps/dashboard/todas` soma as campanhas de todas as unidades.
- **Relatórios:** notas, disparos, ligações, participantes por unidade, taxa de retorno mensal, ranking das unidades e ranking dos prestadores.

### 6.2 BI (`/bi/*`)

- `/bi/pages/login` pede usuário, senha, mês, ano e unidade (lista vinda do banco). Depois do login, grava a unidade e abre `/bi/dashboard?mes&ano`.
- `/bi/dashboard` mostra os indicadores do grupo (abas). Cada cartão mostra o valor lançado **da unidade selecionada no período**, a meta e os percentis 25, 50 e 75. A busca e as abas preservam o período.
- `/bi/indicador/[slug]` mostra o histórico de até 36 meses do indicador, por unidade.
- `/bi/campeonatos` faz o ranking das unidades no mês, `/bi/painel-supervisora` mostra clientes cadastrados no período e `/bi/legado` traz o resumo do catálogo.

### 6.3 Painel Atendimento, o PdV (`/pdv/*`)

`/pdv/painel?periodo=Manhã|Tarde&unidade=Nome` lista os atendimentos (`PdvAttendance`). Cada bolinha de status alterna o valor com `POST /api/pdv/status`, e "Indicações" abre o modal de indicações e orçamentos.

---

## 7. Banco de dados

O schema fica em `prisma/schema.prisma` e as migrations em `prisma/migrations/`. Pontos-chave:

- **Escopo por unidade:** a maioria das tabelas operacionais tem `unitId`. Catálogos como procedimentos, especialidades e convênios são globais (`unitScoped: false` na API).
- **`sourceBlock`:** existe nas tabelas listadas em `sourceBlocks.ts`.
- **Seed (`npm run prisma:seed`):** cria 4 unidades, o usuário `gestao` / `Admin@123` (administrador) e dados de exemplo de todos os módulos.

Scripts auxiliares:

| Script | Faz |
| --- | --- |
| `scripts/criar-empresa-teste.mjs` | Cria uma unidade nova com conta administradora e dados fictícios. Pode rodar de novo sem duplicar nada |
| `scripts/import-dados-originais.mjs` | Importa os cadastros do ERP antigo a partir do `dados-originais.json`, que fica fora do git. Também pode rodar de novo sem duplicar nada |
| `scripts/testar-blocos.mjs` | Teste de integração de todos os blocos CRUD (seção 8) |

---

## 8. Como testar

```bash
docker compose up -d && npx prisma migrate deploy && npm run prisma:seed
npm run build && npm start              # ou npm run dev
BASE_URL=http://localhost:3000 node scripts/testar-blocos.mjs
```

O `testar-blocos.mjs` lê os mapas de configuração direto do código das telas. Para cada bloco ele faz o mesmo que a tela: **cria → confere que aparece no bloco → edita → exclui**. Um campo de tela que não existe no banco, um `scope` errado ou uma permissão quebrada aparece aqui como `✗`. O script termina com código 1 quando algum bloco falha. Resultado atual: **76/76 blocos ok**.

---

## 9. Limites conhecidos

- NF-e não integra com a SEFAZ. CRM e Assinaturas estão em Beta.
- No menu do BI, **categorias** e **subgrupos** só rotulam: o banco não tem a coluna de categoria do indicador. Os grupos (abas) filtram de verdade.
- Alguns blocos de Configurações reutilizam a mesma tabela sem `scope`. "Símbolos Gráficos", "Tabela Radiologias" e outros blocos usam `procedures`, e "Medicamentos" e "Tabela Materiais" usam `stockProducts`. Por isso, um registro criado num desses blocos aparece nos outros da mesma tabela.
- O limite de tentativas de login fica na memória: zera ao reiniciar e não é compartilhado entre réplicas.
- `POST /api/pdv/status` não confere a unidade do atendimento.
