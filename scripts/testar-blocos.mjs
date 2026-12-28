#!/usr/bin/env node
/**
 * Teste de integração dos blocos CRUD.
 *
 * Lê as configurações de bloco direto do código das telas (MODEL_BY_BLOCK,
 * *_FIELDS etc.) e, para cada bloco, faz o mesmo que a tela faz:
 * cria (POST), lista no bloco (GET com scope/kind), ordena por cada
 * coluna da tabela (GET com sort), edita (PUT) e
 * exclui (DELETE) via /api/crud/[model]. Assim, campo da tela que não
 * existe no banco, bloco com scope errado ou permissão quebrada aparece
 * aqui antes de aparecer para o usuário.
 *
 * Uso (com o app rodando e o seed aplicado):
 *   BASE_URL=http://localhost:3000 node scripts/testar-blocos.mjs
 * Login: TEST_USER / TEST_PASS (padrão gestao / Admin@123).
 */
import { readFileSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const USER = process.env.TEST_USER || "gestao";
const PASS = process.env.TEST_PASS || "Admin@123";
const root = new URL("../src/", import.meta.url);

/** Avalia as constantes de configuração de um arquivo .tsx (só objetos
 *  literais de uma linha / blocos `= { ... };`), sem tipos TS. */
function loadConsts(rel) {
  const src = readFileSync(new URL(rel, root), "utf8");
  const parts = [];
  const lines = src.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^const [A-Z_]+(: [^=]+)? = \[.*\];\s*$/.test(l)) parts.push(l);
    else if (/^const [A-Z_]+(: [^=]+)? = \{\s*$/.test(l)) {
      const block = [l];
      while (!/^\};/.test(lines[++i])) block.push(lines[i]);
      block.push("};");
      parts.push(block.join("\n"));
    }
  }
  const js = parts.map((p) => p.replace(/^const ([A-Z_]+): [^=]+ =/, "const $1 =")).join("\n");
  const names = [...js.matchAll(/^const ([A-Z_]+) =/gm)].map((m) => m[1]);
  return new Function(`${js}\nreturn { ${names.join(", ")} };`)();
}

const cases = [];
const add = (where, block, c) => cases.push({ where, block, ...c });

for (const [rel, where] of [
  ["app/oraldents/(app)/configuracoes/page.tsx", "Configurações"],
  ["app/oraldents/(app)/financeiro/page.tsx", "Financeiro"],
  ["app/oraldents/(app)/estoque/EstoqueClient.tsx", "Estoque"],
]) {
  const { MODEL_BY_BLOCK } = loadConsts(rel);
  for (const [block, cfg] of Object.entries(MODEL_BY_BLOCK)) add(where, block, cfg);
}
{
  const { AGR_COLS, AGR_FIELDS, SCOPE_BY_BLOCK } = loadConsts("app/oraldents/(app)/convenio/page.tsx");
  for (const [block, scope] of Object.entries(SCOPE_BY_BLOCK)) add("Convênio", block, { model: "agreements", cols: AGR_COLS, fields: AGR_FIELDS, scope });
}
{
  const { DOC_COLS, DOC_FIELDS, KIND_BY_BLOCK } = loadConsts("app/oraldents/(app)/documentos/page.tsx");
  for (const [block, kind] of Object.entries(KIND_BY_BLOCK)) add("Documentos", block, { model: "documents", cols: DOC_COLS, fields: DOC_FIELDS, kind });
  add("Documentos", "Imprime Documentos", { model: "documents", cols: DOC_COLS, fields: DOC_FIELDS });
}
{
  const { INV_COLS, INV_FIELDS, PRICE_COLS, PRICE_FIELDS } = loadConsts("app/oraldents/(app)/nfe/page.tsx");
  add("NF-e", "Notas", { model: "invoices", cols: INV_COLS, fields: INV_FIELDS });
  add("NF-e", "Planos N F Disponíveis", { model: "priceTables", cols: PRICE_COLS, fields: PRICE_FIELDS, scope: "planos-nf-disponiveis" });
}
{
  const { SIG_COLS, SIG_FIELDS, TPL_COLS, TPL_FIELDS } = loadConsts("app/oraldents/(app)/assinaturas/page.tsx");
  add("Assinaturas", "Gestão de Documentos", { model: "digitalSignatures", cols: SIG_COLS, fields: SIG_FIELDS, scope: "gestao-documentos" });
  add("Assinaturas", "Configurações", { model: "documentTemplates", cols: TPL_COLS, fields: TPL_FIELDS, scope: "assinaturas-configuracoes" });
}
{
  const { LEAD_COLS, LEAD_FIELDS } = loadConsts("app/oraldents/(app)/crm/page.tsx");
  add("CRM", "Cadastro Leads", { model: "leads", cols: LEAD_COLS, fields: LEAD_FIELDS });
}

let cookie = "";
async function call(method, path, body) {
  const r = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const set = r.headers.getSetCookie?.() ?? [];
  for (const c of set) {
    const [kv] = c.split(";");
    const name = kv.split("=")[0];
    cookie = [...cookie.split("; ").filter((x) => x && !x.startsWith(`${name}=`)), kv].join("; ");
  }
  return { status: r.status, json: await r.json().catch(() => ({})) };
}

function sample(f, tag) {
  if (f.type === "number") return 12.5;
  if (f.type === "units") return [];
  if (f.type === "date") return "2026-12-18";
  if (f.type === "password") return "Senha@123";
  return `teste-${f.key}-${tag}`;
}

const login = await call("POST", "/api/auth/login", { username: USER, password: PASS });
if (login.status !== 200) { console.error("Login falhou:", login); process.exit(1); }

let fails = 0;
for (const [i, c] of cases.entries()) {
  const tag = `${Date.now().toString(36)}${i}`;
  const body = Object.fromEntries(c.fields.map((f) => [f.key, sample(f, tag)]));
  if (c.kind) body.kind = c.kind;
  if (c.scope) body.sourceBlock = c.scope;
  const label = `${c.where} › ${c.block} (${c.model}${c.scope ? `#${c.scope}` : ""})`;
  const errs = [];
  const created = await call("POST", `/api/crud/${c.model}`, body);
  const id = created.json.row?.id;
  if (created.status !== 200 || !id) errs.push(`POST ${created.status} ${created.json.error ?? ""}`);
  else {
    const qs = `take=500${c.scope ? `&scope=${c.scope}` : ""}${c.kind ? `&kind=${encodeURIComponent(c.kind)}` : ""}`;
    const list = await call("GET", `/api/crud/${c.model}?${qs}`);
    if (list.status !== 200 || !list.json.rows?.some((r) => r.id === id)) errs.push(`GET ${list.status} registro não aparece no bloco`);
    for (const { key } of c.cols ?? []) {
      const sorted = await call("GET", `/api/crud/${c.model}?${qs}&sort=${key}&dir=desc`);
      if (sorted.status !== 200 || sorted.json.total !== list.json.total) errs.push(`ordenar por ${key} ${sorted.status}`);
    }
    const edit = await call("PUT", `/api/crud/${c.model}?id=${id}`, { ...body, ...(c.fields[0] ? { [c.fields[0].key]: sample(c.fields[0], `${tag}e`) } : {}) });
    if (edit.status !== 200) errs.push(`PUT ${edit.status} ${edit.json.error ?? ""}`);
    const del = await call("DELETE", `/api/crud/${c.model}?id=${id}`);
    if (del.status !== 200) errs.push(`DELETE ${del.status} ${del.json.error ?? ""}`);
  }
  if (errs.length) { fails++; console.log(`✗ ${label}: ${errs.join(" | ")}`); }
  else console.log(`✓ ${label}`);
}
console.log(`\n${cases.length - fails}/${cases.length} blocos ok`);
process.exit(fails ? 1 : 0);
