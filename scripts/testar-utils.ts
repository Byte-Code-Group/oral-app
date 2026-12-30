/** Confere data dd/mm/aaaa, máscaras de campo e ordenação. Uso: npx tsx scripts/testar-utils.ts */
import assert from "node:assert/strict";
import { brToISO, fmtCell, maskDateBR } from "../src/lib/utils";
import {
  fmtMonthBR, fmtTime24, maskCep, maskCnpj, maskCpf, maskCpfCnpj, maskCro, maskIntegerBR,
  maskMoneyBR, maskMonthBR, maskPhone, maskTime24, moneyToInput, monthBRToISO,
  normalizeTime24, parseIntegerBR, parseMoneyBR,
} from "../src/lib/masks";
import { sortBy } from "../src/lib/sort";

assert.equal(brToISO("28/12/2026"), "2026-12-28");
assert.equal(brToISO("29/02/2024"), "2024-02-29");
for (const bad of ["", "28/12", "31/02/2026", "29/02/2025", "12/28/2026", "01/01/0026"]) assert.equal(brToISO(bad), "", bad);
assert.equal(maskDateBR("28122026"), "28/12/2026");
assert.equal(maskDateBR("281"), "28/1");
assert.equal(maskDateBR("28/"), "28");
assert.equal(maskDateBR("1/2/2026"), "01/02/2026");
assert.equal(maskDateBR("2026-12-28"), "28/12/2026");

// Máscaras em tempo real: só dígitos entram, a pontuação aparece.
assert.equal(maskCpf("12345678900"), "123.456.789-00");
assert.equal(maskCpf("1234"), "123.4");
assert.equal(maskCpf("123.456.789-00"), "123.456.789-00");
assert.equal(maskCnpj("12345678000190"), "12.345.678/0001-90");
assert.equal(maskCpfCnpj("12345678900"), "123.456.789-00");
assert.equal(maskCpfCnpj("12345678000190"), "12.345.678/0001-90");
assert.equal(maskPhone("37999990001"), "(37) 99999-0001");
assert.equal(maskPhone("3133330000"), "(31) 3333-0000");
assert.equal(maskPhone("37"), "(37)");
assert.equal(maskPhone("5537999990001"), "+55 (37) 99999-0001");
assert.equal(maskCep("35588000"), "35588-000");
assert.equal(maskCro("mg072040"), "MG-072040");
assert.equal(maskCro("25929"), "25929");
// Hora sempre 24h, nunca AM/PM.
assert.equal(maskTime24("0830"), "08:30");
assert.equal(maskTime24("8:30"), "8:30");
assert.equal(maskTime24("08:00 PM"), "20:00");
assert.equal(normalizeTime24("8"), "08:00");
assert.equal(normalizeTime24("8h30"), "08:30");
assert.equal(normalizeTime24("12:00 AM"), "00:00");
assert.equal(normalizeTime24("12:00 PM"), "12:00");
assert.equal(normalizeTime24("24:00"), "");
assert.equal(normalizeTime24("08:60"), "");
assert.equal(fmtTime24("08:00 AM"), "08:00");
assert.equal(fmtTime24("20:30"), "20:30");
// Mês mm/aaaa e dinheiro R$ 0,00.
assert.equal(maskMonthBR("122026"), "12/2026");
assert.equal(maskMonthBR("2026-12"), "12/2026");
assert.equal(monthBRToISO("12/2026"), "2026-12");
assert.equal(monthBRToISO("13/2026"), "");
assert.equal(fmtMonthBR("2026-12"), "12/2026");
assert.equal(maskMoneyBR("1"), "R$ 0,01");
assert.equal(maskMoneyBR("123456"), "R$ 1.234,56");
assert.equal(maskMoneyBR("-123456"), "-R$ 1.234,56");
assert.equal(parseMoneyBR("R$ 1.234,56"), 1234.56);
assert.equal(moneyToInput("281.00"), "R$ 281,00");
assert.equal(moneyToInput(1261), "R$ 1.261,00");
assert.equal(maskIntegerBR("1000"), "1.000");
assert.equal(parseIntegerBR("1.000"), 1000);
// Exibição em tabela: gravado só com dígitos aparece pontuado.
assert.equal(fmtCell("12345678900", "cpfCnpj", "CPF / CNPJ"), "123.456.789-00");
assert.equal(fmtCell("37999990001", "phone", "Telefone"), "(37) 99999-0001");
assert.equal(fmtCell("35588000", "cep", "CEP"), "35588-000");
assert.equal(fmtCell("08:00 PM", "time", "Hora"), "20:00");
assert.equal(fmtCell(1000, "quantity", "Qtd"), "1.000");
assert.equal(fmtCell("1234.56", "price", "Preço"), "R$ 1.234,56");
assert.equal(fmtCell("89.90000000000001", "price", "Preço"), "R$ 89,90");
assert.equal(fmtCell("1.234", "price", "Preço"), "R$ 1.234,00");
assert.equal(moneyToInput("89.90000000000001"), "R$ 89,90");

const s = (v: unknown[], dir: "asc" | "desc" = "asc") => sortBy(v, (x) => x, dir);
assert.deepEqual(s(["Zeca", "bruno", "Álvaro", "Ana"]), ["Álvaro", "Ana", "bruno", "Zeca"]);
assert.deepEqual(s(["10.5", "9", "-2", "1.25"]), ["-2", "1.25", "9", "10.5"]);
assert.deepEqual(s([null, 2, "", 10], "desc"), [10, 2, null, ""]);
assert.deepEqual(s([null, 2, 10]), [2, 10, null]);
console.log("ok");
