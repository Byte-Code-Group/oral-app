/** Confere data dd/mm/aaaa e ordenação. Uso: npx tsx scripts/testar-utils.ts */
import assert from "node:assert/strict";
import { brToISO, maskDateBR } from "../src/lib/utils";
import { sortBy } from "../src/lib/sort";

assert.equal(brToISO("28/12/2026"), "2026-12-28");
assert.equal(brToISO("29/02/2024"), "2024-02-29");
for (const bad of ["", "28/12", "31/02/2026", "29/02/2025", "12/28/2026", "01/01/0026"]) assert.equal(brToISO(bad), "", bad);
assert.equal(maskDateBR("28122026"), "28/12/2026");
assert.equal(maskDateBR("281"), "28/1");
assert.equal(maskDateBR("28/"), "28");
assert.equal(maskDateBR("1/2/2026"), "01/02/2026");
assert.equal(maskDateBR("2026-12-28"), "28/12/2026");

const s = (v: unknown[], dir: "asc" | "desc" = "asc") => sortBy(v, (x) => x, dir);
assert.deepEqual(s(["Zeca", "bruno", "Álvaro", "Ana"]), ["Álvaro", "Ana", "bruno", "Zeca"]);
assert.deepEqual(s(["10.5", "9", "-2", "1.25"]), ["-2", "1.25", "9", "10.5"]);
assert.deepEqual(s([null, 2, "", 10], "desc"), [10, 2, null, ""]);
assert.deepEqual(s([null, 2, 10]), [2, 10, null]);
console.log("ok");
