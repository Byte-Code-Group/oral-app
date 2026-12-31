"use client";
import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, FileUp, Pencil, Plus, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import DateInput from "@/components/DateInput";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { apiDelete, apiSave, fetchAll, num, run, str, type Row } from "./api";
import {
  Field, LoadingOrError, MoneyInput, Note, Pick, StatusPill, TextInput,
  moneyText, moneyValue, rowOptions, useRows,
} from "./ui";

/**
 * Cadastro de produto de verdade: seção (sectionId), estoque mínimo com
 * alerta, fornecedor/fabricante em seletor. Usado em Cadastro Produto e,
 * filtrado por categoria, em Tabela Materiais e Medicamentos.
 */
export function Products({ category }: { category?: string }) {
  const products = useRows("stockProducts", category ? { category } : {});
  const sections = useRows("stockSections");
  const suppliers = useRows("suppliers");
  const manufacturers = useRows("manufacturers");
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const sectionName = (id: unknown) => str(sections.rows.find((s) => s.id === str(id))?.name) || "Sem seção";
  const isLow = (p: Row) => num(p.minStock) > 0 && num(p.quantity) < num(p.minStock);
  const lowCount = products.rows.filter(isLow).length;
  const rows = products.rows.filter((p) =>
    (!q || `${str(p.name)} ${str(p.code)} ${str(p.category)}`.toLowerCase().includes(q.toLowerCase()))
    && (!onlyLow || isLow(p)));

  return (
    <div>
      <Note>
        {category ? `Produtos da categoria ${category}. ` : ""}
        Produto com quantidade abaixo do estoque mínimo aparece com alerta
        {lowCount > 0 ? <> — <strong>{lowCount} abaixo do mínimo agora</strong></> : ""}.
      </Note>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">
        <span className="flex items-center gap-3 flex-wrap">
          <input className="input-box max-w-sm" placeholder="Buscar produto..." value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} />
            Só abaixo do mínimo
          </label>
        </span>
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Novo produto</button>
      </div>
      <LoadingOrError loading={products.loading} error={products.error} reload={products.reload} />
      {!products.loading && !products.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhum produto encontrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[820px]">
              <thead><tr><th>Cód</th><th>Produto</th><th>Categoria</th><th>Seção</th><th>Qtd</th><th>Mínimo</th><th>Preço</th><th>Fornecedor</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>{str(p.code)}</td>
                    <td className="font-medium">
                      {str(p.name)}
                      {isLow(p) && (
                        <span className="pill pill-warning ml-2"><AlertTriangle size={12} className="inline mr-1" />Abaixo do mínimo</span>
                      )}
                    </td>
                    <td>{str(p.category) || "—"}</td>
                    <td>{sectionName(p.sectionId)}</td>
                    <td className={isLow(p) ? "font-bold text-red-600" : ""}>{num(p.quantity)}</td>
                    <td>{num(p.minStock)}</td>
                    <td>{brl(num(p.price))}</td>
                    <td>{str(p.supplier) || "—"}</td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Editar produto" aria-label={`Editar ${str(p.name)}`} className="btn-icon btn-icon-sm" onClick={() => setForm(p)}><Pencil size={15} /></button>
                        <button title="Excluir produto" aria-label={`Excluir ${str(p.name)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(p)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {form && (
        <ProductForm row={form} category={category} sections={sections.rows}
          suppliers={suppliers.rows} manufacturers={manufacturers.rows}
          onClose={() => setForm(null)} onDone={() => { setForm(null); products.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este produto?"
          message={`"${str(confirmDelete.name)}" sairá do estoque. As movimentações dele continuam no histórico.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("stockProducts", confirmDelete.id), "Produto excluído.");
            setConfirmDelete(null);
            if (ok) products.reload();
          }} />
      )}
    </div>
  );
}

function ProductForm({ row, category, sections, suppliers, manufacturers, onClose, onDone }: {
  row: Row; category?: string; sections: Row[]; suppliers: Row[]; manufacturers: Row[];
  onClose: () => void; onDone: () => void;
}) {
  const [code, setCode] = useState(str(row.code));
  const [name, setName] = useState(str(row.name));
  const [cat, setCat] = useState(category ?? str(row.category));
  const [sectionId, setSectionId] = useState(str(row.sectionId));
  const [quantity, setQuantity] = useState(str(row.quantity) || "0");
  const [minStock, setMinStock] = useState(str(row.minStock) || "0");
  const [price, setPrice] = useState(moneyText(row.price));
  const [supplier, setSupplier] = useState(str(row.supplier));
  const [manufacturer, setManufacturer] = useState(str(row.manufacturer));
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("stockProducts", {
        code: code.trim(), name: name.trim(), category: cat || null,
        sectionId: sectionId || null,
        quantity: Number(quantity) || 0, minStock: Number(minStock) || 0,
        price: moneyValue(price) ?? 0,
        supplier: supplier || null, manufacturer: manufacturer || null,
      }, row.id || undefined);
    }, row.id ? "Produto atualizado." : "Produto criado.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title={row.id ? "Editar produto" : "Novo produto"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="produto-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar produto"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="produto-form" onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <Field label="Código" required><TextInput value={code} onChange={setCode} required /></Field>
          <Field label="Nome" required><TextInput value={name} onChange={setName} required /></Field>
        </div>
        <Field label="Categoria">
          <Pick label="Categoria" value={cat} onChange={setCat} allowCustom
            options={["Material", "Descartável", "Medicamento", "Equipamento", "Limpeza"].map((c) => ({ value: c, label: c }))} />
        </Field>
        <Field label="Seção de estoque" hint="É esta seção que o Controle Estoque conta.">
          <Pick label="Seção de estoque" value={sectionId} onChange={setSectionId}
            options={sections.map((s) => ({ value: s.id, label: str(s.name), sub: str(s.code) }))}
            placeholder="Sem seção" />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Quantidade"><TextInput value={quantity} onChange={(v) => setQuantity(v.replace(/\D/g, ""))} /></Field>
          <Field label="Estoque mínimo"><TextInput value={minStock} onChange={(v) => setMinStock(v.replace(/\D/g, ""))} /></Field>
          <Field label="Preço"><MoneyInput value={price} onChange={setPrice} /></Field>
        </div>
        <Field label="Fornecedor">
          <Pick label="Fornecedor" value={supplier} onChange={setSupplier} allowCustom
            options={rowOptions(suppliers, "name", "cnpj")} placeholder="Buscar fornecedor..." />
        </Field>
        <Field label="Fabricante">
          <Pick label="Fabricante" value={manufacturer} onChange={setManufacturer} allowCustom
            options={rowOptions(manufacturers, "name")} placeholder="Buscar fabricante..." />
        </Field>
      </form>
    </Drawer>
  );
}

/** Fornecedor com contato completo (e-mail entra na ficha). */
export function Suppliers() {
  return (
    <CrudTable
      model="suppliers"
      createLabel="Novo fornecedor"
      columns={[
        { key: "name", label: "Nome" }, { key: "cnpj", label: "CNPJ" },
        { key: "phone", label: "Telefone" }, { key: "email", label: "E-mail" },
      ]}
      fields={[
        { key: "name", label: "Nome" }, { key: "cnpj", label: "CNPJ" },
        { key: "phone", label: "Telefone" }, { key: "email", label: "E-mail" },
      ]}
    />
  );
}

const SCHEDULED_RE = /^\[Programado (\d{4}-\d{2}-\d{2})\] qtd (\d+) · ([\s\S]*)$/;

/**
 * Ajustes Programados: a programação fica registrada com data e quantidade
 * no motivo e quantidade 0 (não mexe no saldo). Ao confirmar na tela, a
 * quantidade real entra e a API aplica no saldo do produto.
 */
export function ScheduledAdjustments() {
  const movements = useRows("stockMovements", { scope: "ajustes-programados" });
  const products = useRows("stockProducts");
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const parsed = movements.rows.map((m) => {
    const match = str(m.reason).match(SCHEDULED_RE);
    return {
      row: m,
      scheduled: Boolean(match),
      date: match?.[1] ?? "",
      qty: match ? Number(match[2]) : num(m.quantity),
      reason: match?.[3] ?? str(m.reason),
    };
  }).sort((a, b) => (a.scheduled === b.scheduled ? str(b.row.createdAt).localeCompare(str(a.row.createdAt)) : a.scheduled ? -1 : 1));

  async function apply(item: (typeof parsed)[number]) {
    setBusy(item.row.id);
    const ok = await run(async () => {
      await apiSave("stockMovements", {
        quantity: item.qty,
        reason: `[Aplicado em ${new Date().toLocaleDateString("pt-BR")}, programado para ${fmtDate(item.date)}] ${item.reason}`,
        sourceBlock: "ajustes-programados",
      }, item.row.id);
    }, "Ajuste aplicado — saldo do produto atualizado.");
    setBusy(null);
    if (ok) { movements.reload(); products.reload(); }
  }

  return (
    <div>
      <Note>
        Programe o ajuste com data: ele <strong>não mexe no saldo</strong> até você confirmar em
        <strong> Aplicar agora</strong>. Entrada soma, Saída subtrai e Ajuste define o saldo contado.
      </Note>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={16} />Programar ajuste</button>
      </div>
      <LoadingOrError loading={movements.loading} error={movements.error} reload={movements.reload} />
      {!movements.loading && !movements.error && (
        parsed.length === 0
          ? <p className="empty-state">Nenhum ajuste programado ou aplicado ainda.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[720px]">
              <thead><tr><th>Produto</th><th>Tipo</th><th>Qtd</th><th>Data programada</th><th>Motivo</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {parsed.map((item) => (
                  <tr key={item.row.id}>
                    <td className="font-medium">{str(item.row.productName)}</td>
                    <td>{str(item.row.kind)}</td>
                    <td>{item.qty}</td>
                    <td>{item.date ? fmtDate(item.date) : "—"}</td>
                    <td>{item.reason || "—"}</td>
                    <td><StatusPill status={item.scheduled ? "Programado" : "Aplicado"} /></td>
                    <td>
                      <span className="flex gap-1">
                        {item.scheduled && (
                          <button className="btn-ghost btn-icon-sm" disabled={busy === item.row.id} onClick={() => apply(item)}>
                            {busy === item.row.id ? "Aplicando..." : "Aplicar agora"}
                          </button>
                        )}
                        <button title="Excluir" aria-label="Excluir ajuste" className="btn-icon btn-icon-danger btn-icon-sm"
                          onClick={() => setConfirmDelete(item.row)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {creating && (
        <NewAdjustment products={products.rows} onClose={() => setCreating(false)}
          onDone={() => { setCreating(false); movements.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este ajuste?"
          message="Se já foi aplicado, excluir desfaz o efeito no saldo do produto."
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("stockMovements", confirmDelete.id), "Ajuste excluído.");
            setConfirmDelete(null);
            if (ok) movements.reload();
          }} />
      )}
    </div>
  );
}

function NewAdjustment({ products, onClose, onDone }: { products: Row[]; onClose: () => void; onDone: () => void }) {
  const [productName, setProductName] = useState("");
  const [kind, setKind] = useState("Ajuste");
  const [qty, setQty] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const product = products.find((p) => str(p.name) === productName);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!productName) { toast("Selecione o produto.", "err"); return; }
    if (!date) { toast("Informe a data programada.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      // Quantidade 0 = ainda não aplicado (a API só mexe no saldo ao confirmar).
      await apiSave("stockMovements", {
        productName, kind, quantity: 0,
        reason: `[Programado ${date}] qtd ${Number(qty) || 0} · ${reason.trim() || "Ajuste de estoque"}`,
        sourceBlock: "ajustes-programados",
      });
    }, "Ajuste programado. Aplique na lista quando chegar a data.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title="Programar ajuste" onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="ajuste-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Programar"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="ajuste-form" onSubmit={save} className="space-y-4">
        <Field label="Produto" required hint={product ? `Saldo atual: ${num(product.quantity)}` : undefined}>
          <Pick label="Produto" value={productName} onChange={setProductName} required
            options={products.map((p) => ({ value: str(p.name), label: str(p.name), sub: `${str(p.code)} · saldo ${num(p.quantity)}` }))}
            placeholder="Buscar produto..." />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipo" required>
            <Pick label="Tipo" value={kind} onChange={setKind} required
              options={["Ajuste", "Entrada", "Saída"].map((k) => ({ value: k, label: k }))} />
          </Field>
          <Field label={kind === "Ajuste" ? "Saldo contado" : "Quantidade"} required>
            <TextInput value={qty} onChange={(v) => setQty(v.replace(/\D/g, ""))} required />
          </Field>
        </div>
        <Field label="Data programada" required>
          <DateInput wrapClassName="mt-1.5" value={date} onChange={setDate} required label="Data programada" />
        </Field>
        <Field label="Motivo">
          <TextInput value={reason} onChange={setReason} placeholder="Ex.: contagem mensal" />
        </Field>
      </form>
    </Drawer>
  );
}

type XmlItem = { code: string; name: string; qty: number; price: number; include: boolean };

/**
 * Entrada XML: lê o XML da NF-e do fornecedor no navegador, mostra os itens
 * para conferir e, ao confirmar, cria/atualiza o produto e lança a entrada
 * (que soma no saldo). Também lista as entradas já feitas.
 */
export function XmlEntry() {
  const [items, setItems] = useState<XmlItem[]>([]);
  const [supplierName, setSupplierName] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  function parseXml(text: string) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.querySelector("parsererror")) throw new Error("Arquivo XML inválido.");
    const textOf = (root: Element | Document, tag: string) =>
      root.getElementsByTagName(tag)[0]?.textContent?.trim() ?? "";
    const emit = doc.getElementsByTagName("emit")[0];
    setSupplierName(emit ? textOf(emit, "xNome") : "");
    setInvoiceNumber(textOf(doc, "nNF"));
    const dets = [...doc.getElementsByTagName("det")];
    const parsed = dets.map((det) => {
      const prod = det.getElementsByTagName("prod")[0] ?? det;
      return {
        code: textOf(prod, "cProd"),
        name: textOf(prod, "xProd"),
        qty: Math.round(Number(textOf(prod, "qCom").replace(",", ".")) || 0),
        price: Number(textOf(prod, "vUnCom").replace(",", ".")) || 0,
        include: true,
      };
    }).filter((i) => i.name);
    if (!parsed.length) throw new Error("Nenhum item de produto encontrado neste XML (esperado XML de NF-e com itens <det>).");
    setItems(parsed);
  }

  async function onFile(file: File) {
    setError(null);
    setFileName(file.name);
    try {
      parseXml(await file.text());
    } catch (e) {
      setItems([]);
      setError(e instanceof Error ? e.message : "Não foi possível ler o XML.");
    }
  }

  async function confirm() {
    const chosen = items.filter((i) => i.include && i.qty > 0);
    if (!chosen.length) { toast("Marque ao menos um item com quantidade.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      const existing = await fetchAll("stockProducts");
      for (const item of chosen) {
        const found = existing.find((p) => str(p.code) === item.code && item.code)
          ?? existing.find((p) => str(p.name).toLowerCase() === item.name.toLowerCase());
        if (!found) {
          await apiSave("stockProducts", {
            code: item.code || item.name.slice(0, 20), name: item.name,
            category: "Material", quantity: 0, minStock: 0, price: item.price,
            supplier: supplierName || null,
          });
        } else if (item.price > 0) {
          await apiSave("stockProducts", { price: item.price, supplier: supplierName || str(found.supplier) || null }, found.id);
        }
        await apiSave("stockMovements", {
          productName: found ? str(found.name) : item.name,
          kind: "Entrada", quantity: item.qty,
          reason: `Entrada XML${invoiceNumber ? ` NF ${invoiceNumber}` : ""}${supplierName ? ` · ${supplierName}` : ""} (${fileName})`,
          sourceBlock: "entrada-xml",
        });
      }
    }, "Entrada lançada — saldo dos produtos atualizado.");
    setSaving(false);
    if (ok) { setItems([]); setFileName(""); setRefresh((r) => r + 1); }
  }

  const total = useMemo(() => items.filter((i) => i.include).reduce((s, i) => s + i.qty * i.price, 0), [items]);

  return (
    <div>
      <Note>
        Envie o <strong>XML da NF-e do fornecedor</strong>: o sistema lê os itens, você confere e confirma —
        produto novo é cadastrado e a entrada soma no saldo.
      </Note>
      <input ref={fileRef} type="file" accept=".xml,text/xml,application/xml" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
      <button className="btn-primary mb-4" onClick={() => fileRef.current?.click()}>
        <FileUp size={16} />Enviar XML da NF-e
      </button>
      {fileName && <span className="text-sm text-slate-500 ml-3">{fileName}</span>}
      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}
      {items.length > 0 && (
        <div className="mb-6">
          <p className="text-sm text-slate-600 mb-3">
            {supplierName && <>Fornecedor: <strong>{supplierName}</strong> · </>}
            {invoiceNumber && <>NF {invoiceNumber} · </>}
            Total dos itens marcados: <strong>{brl(total)}</strong>
          </p>
          <div className="table-wrap"><table className="data-table min-w-[640px]">
            <thead><tr><th>Entrar</th><th>Código</th><th>Produto</th><th>Qtd</th><th>Valor unitário</th></tr></thead>
            <tbody>
              {items.map((item, i) => (
                <tr key={i}>
                  <td>
                    <input type="checkbox" checked={item.include} aria-label={`Incluir ${item.name}`}
                      onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, include: e.target.checked } : x)))} />
                  </td>
                  <td>{item.code || "—"}</td>
                  <td className="font-medium">{item.name}</td>
                  <td className="w-24">
                    <input className="input-box tabular-nums" value={item.qty} inputMode="numeric" aria-label={`Quantidade de ${item.name}`}
                      onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value.replace(/\D/g, "")) || 0 } : x)))} />
                  </td>
                  <td>{brl(item.price)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <button className="btn-primary mt-4" disabled={saving} onClick={confirm}>
            <Check size={16} />{saving ? "Lançando entrada..." : "Confirmar entrada no estoque"}
          </button>
        </div>
      )}
      <h3 className="font-semibold text-slate-800 mt-6 mb-3">Entradas lançadas</h3>
      <CrudTable
        model="stockMovements"
        scopeFilter="entrada-xml"
        refreshKey={refresh}
        createLabel="Nova entrada manual"
        columns={[
          { key: "productName", label: "Produto" }, { key: "kind", label: "Tipo" },
          { key: "quantity", label: "Qtd" }, { key: "reason", label: "Origem" },
        ]}
        fields={[
          { key: "productName", label: "Produto" },
          { key: "kind", label: "Tipo" },
          { key: "quantity", label: "Quantidade", type: "number" },
          { key: "reason", label: "Origem / motivo" },
        ]}
        fieldDefaults={{ kind: "Entrada" }}
      />
    </div>
  );
}

/**
 * Grupo Taxas do estoque: tabela de preços por produto com botão Aplicar,
 * que atualiza o preço do produto de verdade.
 */
export function StockPriceGroup() {
  const products = useRows("stockProducts");
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  async function apply(row: Row) {
    const product = products.rows.find((p) => str(p.name) === str(row.procedureName));
    if (!product) { toast(`Produto "${str(row.procedureName)}" não encontrado no estoque.`, "err"); return; }
    setBusy(row.id);
    const ok = await run(async () => {
      await apiSave("stockProducts", { price: num(row.price) }, product.id);
    }, `Preço de ${str(product.name)} atualizado para ${brl(num(row.price))}.`);
    setBusy(null);
    if (ok) { products.reload(); setRefresh((r) => r + 1); }
  }

  return (
    <div>
      <Note>Tabela de preços dos produtos. <strong>Aplicar</strong> grava o preço no cadastro do produto.</Note>
      <CrudTable
        model="priceTables"
        scopeFilter="grupo-taxas-estoque"
        refreshKey={refresh}
        createLabel="Nova taxa"
        columns={[
          { key: "name", label: "Grupo / taxa" },
          { key: "procedureName", label: "Produto" },
          { key: "price", label: "Preço" },
        ]}
        fields={[
          { key: "name", label: "Grupo / taxa" },
          { key: "procedureName", label: "Produto", options: products.rows.map((p) => str(p.name)), allowCustom: true },
          { key: "price", label: "Preço", type: "number" },
        ]}
        fieldDefaults={{ price: "R$ 0,00" }}
        extraAction={(row) => (
          <button title="Aplicar preço ao produto" className="btn-ghost btn-icon-sm" disabled={busy === row.id}
            onClick={() => apply(row as Row)}>
            {busy === row.id ? "Aplicando..." : "Aplicar"}
          </button>
        )}
      />
    </div>
  );
}
