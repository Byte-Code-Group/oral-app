"use client";
import { parseDecimalValue } from "@/lib/masks";
import { toast } from "@/lib/toast";

/** Linha genérica da API CRUD (campos variam por modelo). */
export type Row = Record<string, unknown> & { id: string };

export const str = (v: unknown): string => (v === null || v === undefined ? "" : String(v));
export const num = (v: unknown): number => {
  const n = parseDecimalValue(v);
  return Number.isNaN(n) ? 0 : n;
};

/** Busca todas as páginas (500 por vez) de um modelo, com filtros exatos. */
export async function fetchAll(model: string, params: Record<string, string> = {}): Promise<Row[]> {
  const qs = new URLSearchParams({ take: "500", ...params });
  const page = async (n: number) => {
    const p = new URLSearchParams(qs);
    p.set("page", String(n));
    const r = await fetch(`/api/crud/${model}?${p}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Não foi possível carregar ${model}.`);
    return j as { rows: Row[]; total: number };
  };
  const first = await page(1);
  const pages = Math.min(20, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows || []);
}

/** POST/PUT/DELETE com erro mostrado na tela (nada de fingir que salvou). */
export async function apiSave(model: string, body: Record<string, unknown>, id?: string): Promise<Row> {
  const r = await fetch(`/api/crud/${model}${id ? `?id=${id}` : ""}`, {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Não foi possível salvar. Confira os campos e tente novamente.");
  return j.row as Row;
}

export async function apiDelete(model: string, id: string): Promise<void> {
  const r = await fetch(`/api/crud/${model}?id=${id}`, { method: "DELETE" });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Não foi possível excluir este registro.");
}

/** Executa e avisa: sucesso com toast ok, erro com a mensagem real. */
export async function run(fn: () => Promise<void>, okMsg?: string): Promise<boolean> {
  try {
    await fn();
    if (okMsg) toast(okMsg);
    return true;
  } catch (e) {
    toast(e instanceof Error ? e.message : "Falha de conexão. Tente novamente.", "err");
    return false;
  }
}

/** Unidade da sessão (id + nome), para gravar unitId onde a API não põe sozinha. */
export async function currentUnit(): Promise<{ id: string; name: string }> {
  try {
    const j = await (await fetch("/api/auth/unit")).json();
    return { id: str(j.id), name: str(j.name) };
  } catch {
    return { id: "", name: "" };
  }
}

/** Telefone para link wa.me: só dígitos, com DDI 55 quando faltar. */
export function waLink(phone: string, message: string): string {
  let d = phone.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  return `https://wa.me/${d}?text=${encodeURIComponent(message)}`;
}

/** Troca {nome} {data} {hora} {unidade} pelos dados reais. */
export function fillVars(text: string, vars: { nome?: string; data?: string; hora?: string; unidade?: string }): string {
  const now = new Date();
  return text
    .replaceAll("{nome}", vars.nome || "paciente")
    .replaceAll("{data}", vars.data || now.toLocaleDateString("pt-BR"))
    .replaceAll("{hora}", vars.hora || now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }))
    .replaceAll("{unidade}", vars.unidade || "Oraldents");
}

/** SHA-256 em hexadecimal (hash do conteúdo assinado). */
export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Baixa um arquivo gerado no navegador (XML da nota, por exemplo). */
export function downloadFile(name: string, content: string, type = "application/xml") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export const escXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
