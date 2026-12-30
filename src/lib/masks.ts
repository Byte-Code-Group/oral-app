/**
 * Máscaras de digitação em tempo real (pt-BR).
 *
 * Regra única para o ERP inteiro: quem digita só os dígitos vê a pontuação
 * aparecer enquanto digita — CPF 000.000.000-00, CNPJ 00.000.000/0001-00,
 * telefone (00) 00000-0000, CEP 00000-000, hora sempre em 24h (08:00,
 * 20:00 — nunca AM/PM, que depende do idioma do navegador no
 * <input type="time">), dinheiro R$ 1.234,56 e mês mm/aaaa.
 *
 * As funções de máscara são progressivas: aceitam o valor parcial durante a
 * digitação e o valor completo colado (com ou sem pontuação). As de
 * exibição (fmt*) só reformatam quando o valor tem o tamanho certo; valor
 * antigo fora do padrão volta como está, para nada sumir da tela.
 */

export function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

/** Agrupa os dígitos com os separadores, só quando o grupo seguinte existe. */
function group(digits: string, sizes: number[], seps: string[]): string {
  let out = "";
  let i = 0;
  for (let g = 0; g < sizes.length && i < digits.length; g++) {
    if (g > 0) out += seps[g - 1];
    out += digits.slice(i, i + sizes[g]);
    i += sizes[g];
  }
  return out;
}

export function maskCpf(v: string): string {
  return group(onlyDigits(v).slice(0, 11), [3, 3, 3, 2], [".", ".", "-"]);
}

export function maskCnpj(v: string): string {
  return group(onlyDigits(v).slice(0, 14), [2, 3, 3, 4, 2], [".", ".", "/", "-"]);
}

/** Até 11 dígitos é CPF; passou disso, vira CNPJ sozinho. */
export function maskCpfCnpj(v: string): string {
  return onlyDigits(v).length > 11 ? maskCnpj(v) : maskCpf(v);
}

/**
 * Telefone brasileiro: (00) 0000-0000 (fixo) ou (00) 00000-0000 (celular).
 * Com código do país colado (+55 ...) mantém o +55 na frente.
 */
export function maskPhone(v: string): string {
  let d = onlyDigits(v);
  let prefix = "";
  if (d.length > 11 && d.startsWith("55")) {
    prefix = "+55 ";
    d = d.slice(2, 13);
  } else {
    d = d.slice(0, 11);
  }
  if (!d) return prefix.trim();
  const area = d.slice(0, 2);
  const rest = d.slice(2);
  if (!rest) return `${prefix}(${area}${area.length === 2 ? ")" : ""}`;
  const split = rest.length > 8 ? 5 : 4;
  const body = rest.length > split ? `${rest.slice(0, split)}-${rest.slice(split)}` : rest;
  return `${prefix}(${area}) ${body}`;
}

export function maskCep(v: string): string {
  return group(onlyDigits(v).slice(0, 8), [5, 3], ["-"]);
}

/** CRO: "MG072040" -> "MG-072040"; só número continua só número. */
export function maskCro(v: string): string {
  const clean = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = clean.match(/^([A-Z]{0,2})(\d{0,6})/);
  if (!m) return clean;
  const [, uf, num] = m;
  if (uf && num) return `${uf}-${num}`;
  return uf || num;
}

/**
 * Hora em 24h enquanto digita: "0830" -> "08:30", "8:30" continua "8:30"
 * (o zero entra ao sair do campo, via normalizeTime24) e colar
 * "08:00 PM" já converte para "20:00".
 */
export function maskTime24(v: string): string {
  const ampm = v.trim().match(/^(\d{1,2})[:hH](\d{2})\s*([AaPp])[Mm]$/);
  if (ampm) return normalizeTime24(v) || v;
  if (/[:hH]/.test(v)) {
    const [h = "", m = ""] = v.split(/[:hH]/);
    const hh = onlyDigits(h).slice(0, 2);
    const mm = onlyDigits(m).slice(0, 2);
    return mm ? `${hh}:${mm}` : `${hh}:`;
  }
  const d = onlyDigits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

/**
 * "8", "8:30", "0830", "8h30", "08:00 AM", "08:00 PM" -> "08:00"/"08:30"/
 * "20:00". Inválida ou incompleta -> "". 24:00 não existe: meia-noite é
 * 00:00.
 */
export function normalizeTime24(v: string): string {
  const text = v.trim();
  const ampm = text.match(/^(\d{1,2})[:hH](\d{2})\s*([AaPp])[Mm]$/);
  let h: number;
  let m: number;
  if (ampm) {
    h = Number(ampm[1]);
    m = Number(ampm[2]);
    if (h < 1 || h > 12 || m > 59) return "";
    if (/[Pp]/.test(ampm[3]) && h !== 12) h += 12;
    if (/[Aa]/.test(ampm[3]) && h === 12) h = 0;
  } else if (/^\d{1,2}[:hH]\d{1,2}$/.test(text)) {
    const [hh, mm] = text.split(/[:hH]/);
    h = Number(hh);
    m = Number(mm.padStart(2, "0"));
  } else if (/^\d{3,4}$/.test(text)) {
    const d = text.padStart(4, "0");
    h = Number(d.slice(0, 2));
    m = Number(d.slice(2));
  } else if (/^\d{1,2}$/.test(text)) {
    h = Number(text);
    m = 0;
  } else {
    return "";
  }
  if (h > 23 || m > 59) return "";
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function isValidTime24(v: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

/** Exibição: hora gravada em qualquer formato vira 24h; texto livre fica. */
export function fmtTime24(v: string | null | undefined): string {
  if (!v) return "";
  return normalizeTime24(v) || v.trim();
}

/** Mês mm/aaaa enquanto digita; aceita "2026-12" colado. */
export function maskMonthBR(v: string): string {
  const iso = v.trim().match(/^(\d{4})-(\d{2})$/);
  if (iso) return `${iso[2]}/${iso[1]}`;
  return group(onlyDigits(v).slice(0, 6), [2, 4], ["/"]);
}

/** "12/2026" -> "2026-12"; mês inexistente ou incompleto -> "". */
export function monthBRToISO(v: string): string {
  const m = v.trim().match(/^(\d{1,2})\/(\d{4})$/);
  if (!m) return "";
  const month = Number(m[1]);
  const year = Number(m[2]);
  if (month < 1 || month > 12 || year < 1900) return "";
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** "2026-12" -> "12/2026". */
export function fmtMonthBR(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})/);
  return m ? `${m[2]}/${m[1]}` : iso;
}

/**
 * Dinheiro enquanto digita, em centavos como nos ERPs brasileiros:
 * "1" -> "R$ 0,01", "123456" -> "R$ 1.234,56". O sinal de menos fica.
 */
export function maskMoneyBR(v: string): string {
  const negative = v.trim().startsWith("-");
  const digits = onlyDigits(v).replace(/^0+(?=\d)/, "").slice(0, 15);
  if (!digits) return negative ? "-" : "";
  const cents = digits.padStart(3, "0");
  const int = cents.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negative ? "-" : ""}R$ ${int},${cents.slice(-2)}`;
}

/**
 * Valor numérico vindo do banco ou de texto: Decimal do Prisma
 * ("89.90000000000001"), texto pt-BR ("1.234,56") e milhar sem centavos
 * ("1.234") viram número sem multiplicar por milhar por engano.
 */
export function parseDecimalValue(v: unknown): number {
  if (typeof v === "number") return v;
  const text = String(v).trim().replace(/^R\$\s*/, "");
  if (!text) return NaN;
  if (text.includes(",")) return Number(text.replace(/\./g, "").replace(",", "."));
  if (/^-?\d{1,3}(\.\d{3})+$/.test(text)) return Number(text.replace(/\./g, ""));
  return Number(text);
}

/** Valor do banco (número ou Decimal "1234.56") -> texto do campo. */
export function moneyToInput(v: unknown): string {
  if (v === null || v === undefined || v === "") return "";
  const decimal = parseDecimalValue(v);
  if (Number.isNaN(decimal)) return String(v);
  return maskMoneyBR(String(Math.round(Math.abs(decimal) * 100))).replace(/^/, decimal < 0 ? "-" : "");
}

/** "R$ 1.234,56" -> 1234.56; vazio/inválido -> NaN (quem chama avisa). */
export function parseMoneyBR(v: string): number {
  const digits = onlyDigits(v);
  if (!digits) return NaN;
  const n = Number(digits) / 100;
  return v.trim().startsWith("-") ? -n : n;
}

/** Inteiro com milhar: "1000" -> "1.000". */
export function maskIntegerBR(v: string): string {
  const negative = v.trim().startsWith("-");
  const digits = onlyDigits(v).replace(/^0+(?=\d)/, "").slice(0, 15);
  if (!digits) return negative ? "-" : "";
  return `${negative ? "-" : ""}${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

export function parseIntegerBR(v: string): number {
  const digits = onlyDigits(v);
  if (!digits) return NaN;
  const n = Number(digits);
  return v.trim().startsWith("-") ? -n : n;
}

/** Exibição de documento/telefone/CEP gravado: formata só no tamanho certo. */
export function fmtCpfCnpj(v: string): string {
  const d = onlyDigits(v);
  return d.length === 11 || d.length === 14 ? maskCpfCnpj(d) : v;
}
export function fmtCpf(v: string): string {
  const d = onlyDigits(v);
  return d.length === 11 ? maskCpf(d) : v;
}
export function fmtCnpj(v: string): string {
  const d = onlyDigits(v);
  return d.length === 14 ? maskCnpj(d) : v;
}
export function fmtPhone(v: string): string {
  const d = onlyDigits(v);
  return d.length === 10 || d.length === 11 || (d.length >= 12 && d.length <= 13 && d.startsWith("55"))
    ? maskPhone(d)
    : v;
}
export function fmtCep(v: string): string {
  const d = onlyDigits(v);
  return d.length === 8 ? maskCep(d) : v;
}
export function fmtCro(v: string): string {
  return /^[A-Za-z]{2}-?\d+$/.test(v.trim()) ? maskCro(v) : v;
}

/** Completo para salvar? (tamanho, não dígito verificador) */
export const isCompleteCpfCnpj = (v: string) => [11, 14].includes(onlyDigits(v).length);
export const isCompleteCpf = (v: string) => onlyDigits(v).length === 11;
export const isCompleteCnpj = (v: string) => onlyDigits(v).length === 14;
export const isCompletePhone = (v: string) => {
  const d = onlyDigits(v);
  return d.length === 10 || d.length === 11 || (d.length >= 12 && d.length <= 13 && d.startsWith("55"));
};
export const isCompleteCep = (v: string) => onlyDigits(v).length === 8;
