"use client";
import { useMemo, useState } from "react";
import { Ban, Check, ListPlus, Pencil, Plus, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import { brl, fmtDate } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { apiDelete, apiSave, fetchAll, num, run, str, type Row } from "./api";
import {
  Field, LoadingOrError, MoneyInput, Note, Pick, StatusPill, TextInput,
  moneyText, moneyValue, rowOptions, useRows,
} from "./ui";

const PROCEDURE_FIELDS = [
  { key: "name", label: "Nome" },
  { key: "category", label: "Categoria" },
  { key: "price", label: "Preço", type: "money" },
  { key: "basePrice", label: "Preço base", type: "money" },
  { key: "bonus", label: "Bônus", type: "money" },
];
const PROCEDURE_COLS = [
  { key: "name", label: "Nome" }, { key: "category", label: "Categoria" },
  { key: "price", label: "Preço" }, { key: "basePrice", label: "Preço base" }, { key: "bonus", label: "Bônus" },
];

/**
 * Blocos de procedimento (genéricos, intervenções, radiologias, implantes,
 * componentes, gastos protéticos): cada um com sua lista separada, preço,
 * preço base e bônus. Desativar tira o procedimento do uso sem excluir.
 */
export function ProcedureBlock({ scope, note, expenseAction }: { scope: string; note: string; expenseAction?: boolean }) {
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  async function toggleDisabled(row: Row) {
    setBusy(row.id);
    const ok = await run(async () => {
      await apiSave("procedures", { disabled: !row.disabled, sourceBlock: scope }, row.id);
    }, row.disabled ? "Procedimento reativado." : "Procedimento desativado.");
    setBusy(null);
    if (ok) setRefresh((r) => r + 1);
  }

  async function launchExpense(row: Row) {
    setBusy(row.id);
    const ok = await run(async () => {
      await apiSave("financialTransactions", {
        kind: "Despesa", description: `Gasto protético · ${str(row.name)}`,
        amount: num(row.price), status: "Pendente", category: "Protético",
      });
    }, "Despesa lançada no Financeiro.");
    setBusy(null);
    if (ok) setRefresh((r) => r + 1);
  }

  return (
    <div>
      <Note>{note}</Note>
      <CrudTable
        model="procedures"
        scopeFilter={scope}
        refreshKey={refresh}
        createLabel="Novo item"
        columns={[...PROCEDURE_COLS, { key: "disabled", label: "Desativado" }]}
        fields={PROCEDURE_FIELDS}
        fieldDefaults={{ price: "R$ 0,00", bonus: "R$ 0,00" }}
        extraAction={(row) => (
          <>
            <button title={row.disabled ? "Reativar" : "Desativar"} className="btn-ghost btn-icon-sm"
              disabled={busy === row.id} onClick={() => toggleDisabled(row as Row)}>
              {row.disabled ? "Reativar" : "Desativar"}
            </button>
            {expenseAction && (
              <button title="Lançar como despesa no Financeiro" className="btn-ghost btn-icon-sm"
                disabled={busy === row.id} onClick={() => launchExpense(row as Row)}>
                Lançar despesa
              </button>
            )}
          </>
        )}
      />
    </div>
  );
}

const SYMBOLS = ["🦷", "✚", "●", "○", "▲", "■", "◆", "★", "✖", "✔", "⚠", "◐", "⬤", "⬥", "✿", "♡"];

/** Símbolos gráficos/do diagrama: símbolo escolhido em seletor + significado. */
export function SymbolsBlock({ scope, note }: { scope: string; note: string }) {
  const symbols = useRows("procedures", { scope });
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  return (
    <div>
      <Note>{note}</Note>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Novo símbolo</button>
      </div>
      <LoadingOrError loading={symbols.loading} error={symbols.error} reload={symbols.reload} />
      {!symbols.loading && !symbols.error && (
        symbols.rows.length === 0
          ? <p className="empty-state">Nenhum símbolo cadastrado.</p>
          : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {symbols.rows.map((s) => (
                <div key={s.id} className="card p-4 flex items-start gap-3">
                  <span className="text-3xl leading-none" aria-hidden="true">{str(s.category) || "●"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-slate-800">{str(s.name)}</span>
                    {num(s.price) > 0 && <span className="block text-sm text-slate-500">{brl(num(s.price))}</span>}
                  </span>
                  <span className="flex gap-1">
                    <button title="Editar símbolo" aria-label={`Editar ${str(s.name)}`} className="btn-icon btn-icon-sm" onClick={() => setForm(s)}><Pencil size={15} /></button>
                    <button title="Excluir símbolo" aria-label={`Excluir ${str(s.name)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(s)}><Trash2 size={15} /></button>
                  </span>
                </div>
              ))}
            </div>
          )
      )}
      {form && (
        <SymbolForm row={form} scope={scope} onClose={() => setForm(null)}
          onDone={() => { setForm(null); symbols.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este símbolo?" message={`"${str(confirmDelete.name)}" será removido.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("procedures", confirmDelete.id), "Símbolo excluído.");
            setConfirmDelete(null);
            if (ok) symbols.reload();
          }} />
      )}
    </div>
  );
}

function SymbolForm({ row, scope, onClose, onDone }: { row: Row; scope: string; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(str(row.name));
  const [symbol, setSymbol] = useState(str(row.category) || "🦷");
  const [price, setPrice] = useState(moneyText(row.price));
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("procedures", {
        name: name.trim(), category: symbol, price: moneyValue(price) ?? 0, sourceBlock: scope,
      }, row.id || undefined);
    }, row.id ? "Símbolo atualizado." : "Símbolo criado.");
    setSaving(false);
    if (ok) onDone();
  }
  return (
    <Drawer title={row.id ? "Editar símbolo" : "Novo símbolo"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="simbolo-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar símbolo"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="simbolo-form" onSubmit={save} className="space-y-4">
        <Field label="Símbolo" required>
          <Pick label="Símbolo" value={symbol} onChange={setSymbol} required allowCustom
            options={SYMBOLS.map((s) => ({ value: s, label: s }))} />
        </Field>
        <Field label="Significado" required>
          <TextInput value={name} onChange={setName} placeholder="Ex.: Cárie, Restauração, Ausente" required />
        </Field>
        <Field label="Preço (se houver)">
          <MoneyInput value={price} onChange={setPrice} />
        </Field>
      </form>
    </Drawer>
  );
}

/**
 * Combos e Clubes: pacote com itens (procedimentos escolhidos da lista),
 * preço do pacote comparado com a soma dos itens.
 */
export function PackagesBlock({ scope, note, label }: { scope: string; note: string; label: string }) {
  const packages = useRows("packages", { scope });
  const procedures = useRows("procedures", { scope: "procedimentos-genericos" });
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const priceByName = useMemo(() => new Map(procedures.rows.map((p) => [str(p.name), num(p.price)])), [procedures.rows]);
  const itemsOf = (p: Row) => str(p.items).split("\n").map((s) => s.trim()).filter(Boolean);
  const sumOf = (p: Row) => itemsOf(p).reduce((s, name) => s + (priceByName.get(name) ?? 0), 0);

  return (
    <div>
      <Note>{note}</Note>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Novo {label.toLowerCase()}</button>
      </div>
      <LoadingOrError loading={packages.loading} error={packages.error} reload={packages.reload} />
      {!packages.loading && !packages.error && (
        packages.rows.length === 0
          ? <p className="empty-state">Nenhum {label.toLowerCase()} cadastrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[680px]">
              <thead><tr><th>Nome</th><th>Itens</th><th>Soma dos itens</th><th>Preço do {label.toLowerCase()}</th><th>Economia</th><th>Ações</th></tr></thead>
              <tbody>
                {packages.rows.map((p) => {
                  const sum = sumOf(p);
                  const price = num(p.price);
                  return (
                    <tr key={p.id}>
                      <td className="font-medium">{str(p.name)}</td>
                      <td>{itemsOf(p).length ? itemsOf(p).join(", ") : "Sem itens"}</td>
                      <td>{brl(sum)}</td>
                      <td className="font-semibold">{brl(price)}</td>
                      <td>{sum > price ? brl(sum - price) : "—"}</td>
                      <td>
                        <span className="flex gap-1">
                          <button title="Editar" aria-label={`Editar ${str(p.name)}`} className="btn-icon btn-icon-sm" onClick={() => setForm(p)}><Pencil size={15} /></button>
                          <button title="Excluir" aria-label={`Excluir ${str(p.name)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(p)}><Trash2 size={15} /></button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
          )
      )}
      {form && (
        <PackageForm row={form} scope={scope} label={label} procedures={procedures.rows}
          onClose={() => setForm(null)} onDone={() => { setForm(null); packages.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title={`Excluir este ${label.toLowerCase()}?`} message={`"${str(confirmDelete.name)}" será removido.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("packages", confirmDelete.id), "Excluído.");
            setConfirmDelete(null);
            if (ok) packages.reload();
          }} />
      )}
    </div>
  );
}

function PackageForm({ row, scope, label, procedures, onClose, onDone }: {
  row: Row; scope: string; label: string; procedures: Row[]; onClose: () => void; onDone: () => void;
}) {
  const [name, setName] = useState(str(row.name));
  const [description, setDescription] = useState(str(row.description));
  const [price, setPrice] = useState(moneyText(row.price));
  const [items, setItems] = useState<string[]>(str(row.items).split("\n").map((s) => s.trim()).filter(Boolean));
  const [pick, setPick] = useState("");
  const [saving, setSaving] = useState(false);
  const priceByName = new Map(procedures.map((p) => [str(p.name), num(p.price)]));
  const sum = items.reduce((s, n) => s + (priceByName.get(n) ?? 0), 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("packages", {
        name: name.trim(), description: description || null,
        price: moneyValue(price) ?? 0, items: items.join("\n"), sourceBlock: scope,
      }, row.id || undefined);
    }, row.id ? "Atualizado." : "Criado.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title={row.id ? `Editar ${label.toLowerCase()}` : `Novo ${label.toLowerCase()}`} onClose={onClose} size="wide"
      footer={
        <div className="flex gap-2">
          <button type="submit" form="pacote-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="pacote-form" onSubmit={save} className="space-y-4">
        <Field label="Nome" required><TextInput value={name} onChange={setName} required /></Field>
        <Field label="Descrição">
          <textarea className="input-box mt-1.5" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div>
          <p className="field-label">Itens (procedimentos)</p>
          <div className="flex gap-2 mt-1.5">
            <span className="flex-1">
              <Pick label="Adicionar procedimento" value={pick} onChange={setPick}
                options={procedures.filter((p) => !items.includes(str(p.name)))
                  .map((p) => ({ value: str(p.name), label: str(p.name), sub: brl(num(p.price)) }))}
                placeholder="Buscar procedimento..." />
            </span>
            <button type="button" className="btn-ghost" disabled={!pick}
              onClick={() => { if (pick) { setItems([...items, pick]); setPick(""); } }}>
              <ListPlus size={15} />Adicionar
            </button>
          </div>
          {items.length === 0
            ? <p className="text-sm text-slate-500 mt-2">Nenhum item ainda.</p>
            : (
              <ul className="mt-2 divide-y divide-slate-100">
                {items.map((item) => (
                  <li key={item} className="flex items-center gap-2 py-2 text-sm">
                    <span className="flex-1">{item}</span>
                    <span className="text-slate-500">{brl(priceByName.get(item) ?? 0)}</span>
                    <button type="button" title={`Remover ${item}`} aria-label={`Remover ${item}`} className="btn-icon btn-icon-danger btn-icon-sm"
                      onClick={() => setItems(items.filter((x) => x !== item))}><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            )}
          <p className="text-sm text-slate-600 mt-2">Soma dos itens: <strong>{brl(sum)}</strong></p>
        </div>
        <Field label={`Preço do ${label.toLowerCase()}`} hint={sum > 0 ? `Soma dos itens ${brl(sum)} — preço menor vira economia para o paciente.` : undefined}>
          <MoneyInput value={price} onChange={setPrice} />
        </Field>
      </form>
    </Drawer>
  );
}

/**
 * Tabelas de preço de procedimentos (Protéticos, Grupo Taxas): Aplicar
 * grava o preço no procedimento de verdade.
 */
export function ProcedurePriceTable({ scope, note }: { scope: string; note: string }) {
  const procedures = useRows("procedures", { scope: "procedimentos-genericos" });
  const [busy, setBusy] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);

  async function apply(row: Row) {
    const proc = procedures.rows.find((p) => str(p.name) === str(row.procedureName));
    if (!proc) { toast(`Procedimento "${str(row.procedureName)}" não encontrado na tabela principal.`, "err"); return; }
    setBusy(row.id);
    const ok = await run(async () => {
      await apiSave("procedures", { price: num(row.price), sourceBlock: "procedimentos-genericos" }, proc.id);
    }, `Preço de ${str(proc.name)} atualizado para ${brl(num(row.price))}.`);
    setBusy(null);
    if (ok) { procedures.reload(); setRefresh((r) => r + 1); }
  }

  return (
    <div>
      <Note>{note} <strong>Aplicar</strong> grava o preço no procedimento.</Note>
      <CrudTable
        model="priceTables"
        scopeFilter={scope}
        refreshKey={refresh}
        createLabel="Novo preço"
        columns={[
          { key: "name", label: "Tabela / grupo" },
          { key: "procedureName", label: "Procedimento" },
          { key: "price", label: "Preço" },
        ]}
        fields={[
          { key: "name", label: "Tabela / grupo" },
          { key: "procedureName", label: "Procedimento", options: procedures.rows.map((p) => str(p.name)), allowCustom: true },
          { key: "price", label: "Preço", type: "number" },
        ]}
        fieldDefaults={{ price: "R$ 0,00" }}
        extraAction={(row) => (
          <button title="Aplicar preço ao procedimento" className="btn-ghost btn-icon-sm" disabled={busy === row.id}
            onClick={() => apply(row as Row)}>
            {busy === row.id ? "Aplicando..." : "Aplicar"}
          </button>
        )}
      />
    </div>
  );
}

/**
 * Convênios Planos (mesmo cadastro do módulo Convênio): convênio com os
 * planos dentro — adicionar, marcar principal, ativar/inativar.
 */
export function AgreementsPlans() {
  const agreements = useRows("agreements", { scope: "convenios-planos" });
  const [openId, setOpenId] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  return (
    <div>
      <Note>Cadastro de convênios/operadoras com os planos de cada um. Tipo: <strong>O</strong> Operadora, <strong>C</strong> Convênio/empresa, <strong>P</strong> Particular.</Note>
      <CrudTable
        model="agreements"
        scopeFilter="convenios-planos"
        refreshKey={refresh}
        createLabel="Novo convênio"
        columns={[
          { key: "name", label: "Nome" }, { key: "kind", label: "Tipo" },
          { key: "status", label: "Status" }, { key: "value", label: "Valor" },
        ]}
        fields={[
          { key: "name", label: "Nome" },
          { key: "kind", label: "Tipo" },
          { key: "status", label: "Status" },
          { key: "value", label: "Valor", type: "number" },
          { key: "notes", label: "Observações", type: "textarea" },
        ]}
        fieldDefaults={{ kind: "C", status: "Ativo", value: "R$ 0,00" }}
        extraAction={(row) => (
          <button title="Planos deste convênio" className="btn-ghost btn-icon-sm"
            onClick={() => { setOpenId(openId === row.id ? null : String(row.id)); agreements.reload(); }}>
            Planos
          </button>
        )}
      />
      {openId && (
        <PlansOf agreement={agreements.rows.find((a) => a.id === openId) ?? ({ id: openId } as Row)}
          onChange={() => setRefresh((r) => r + 1)} />
      )}
    </div>
  );
}

function PlansOf({ agreement, onChange }: { agreement: Row; onChange: () => void }) {
  const plans = useRows("plans", { agreementId: agreement.id });
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("plans", { name: name.trim(), agreementId: agreement.id, status: "Ativo", principal: plans.rows.length === 0 });
    }, "Plano adicionado.");
    setSaving(false);
    if (ok) { setName(""); plans.reload(); onChange(); }
  }

  async function toggle(plan: Row, patch: Record<string, unknown>, msg: string) {
    const ok = await run(async () => { await apiSave("plans", patch, plan.id); }, msg);
    if (ok) plans.reload();
  }

  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      <h3 className="font-semibold text-slate-800 mb-3">Planos de {str(agreement.name)}</h3>
      <form onSubmit={add} className="flex gap-2 mb-4 max-w-lg">
        <input className="input-box flex-1" placeholder="Nome do plano" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="btn-primary" disabled={saving}><Plus size={16} />Adicionar plano</button>
      </form>
      <LoadingOrError loading={plans.loading} error={plans.error} reload={plans.reload} />
      {!plans.loading && !plans.error && (
        plans.rows.length === 0
          ? <p className="empty-state">Nenhum plano neste convênio ainda.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[520px]">
              <thead><tr><th>Plano</th><th>Principal</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {plans.rows.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{str(p.name)}</td>
                    <td>{p.principal ? "Sim" : "Não"}</td>
                    <td><StatusPill status={str(p.status)} /></td>
                    <td>
                      <span className="flex gap-1 flex-wrap">
                        {!p.principal && (
                          <button className="btn-ghost btn-icon-sm" onClick={async () => {
                            for (const other of plans.rows.filter((x) => x.principal)) {
                              await apiSave("plans", { principal: false }, other.id).catch(() => null);
                            }
                            toggle(p, { principal: true }, "Plano principal definido.");
                          }}>Tornar principal</button>
                        )}
                        <button className="btn-ghost btn-icon-sm"
                          onClick={() => toggle(p, { status: str(p.status) === "Ativo" ? "Inativo" : "Ativo" }, "Status do plano atualizado.")}>
                          {str(p.status) === "Ativo" ? "Inativar" : "Ativar"}
                        </button>
                        <button title="Excluir plano" aria-label={`Excluir plano ${str(p.name)}`} className="btn-icon btn-icon-danger btn-icon-sm"
                          onClick={async () => {
                            const ok = await run(async () => apiDelete("plans", p.id), "Plano excluído.");
                            if (ok) plans.reload();
                          }}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
    </div>
  );
}

/**
 * Cadastro Bloqueios Dentalvidas: quem está bloqueado (cliente ou convênio),
 * com motivo — a lista é o alerta que a equipe consulta antes de atender.
 */
export function Blocks() {
  const blocks = useRows("agreements", { scope: "cadastro-bloqueios-dentalvidas" });
  const clients = useRows("clients");
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const active = blocks.rows.filter((b) => str(b.status) === "Bloqueado");

  return (
    <div>
      <Note>
        <strong>{active.length} bloqueio{active.length === 1 ? "" : "s"} ativo{active.length === 1 ? "" : "s"}</strong> —
        cliente ou convênio bloqueado não deve ser atendido/vendido até desbloquear aqui.
      </Note>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Ban size={16} />Novo bloqueio</button>
      </div>
      <LoadingOrError loading={blocks.loading} error={blocks.error} reload={blocks.reload} />
      {!blocks.loading && !blocks.error && (
        blocks.rows.length === 0
          ? <p className="empty-state">Nenhum bloqueio cadastrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[680px]">
              <thead><tr><th>Bloqueado</th><th>Cliente</th><th>Motivo</th><th>Desde</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {blocks.rows.map((b) => (
                  <tr key={b.id}>
                    <td className="font-medium">{str(b.name)}</td>
                    <td>{str(b.clientName) || "—"}</td>
                    <td>{str(b.notes) || "—"}</td>
                    <td>{fmtDate(str(b.createdAt))}</td>
                    <td><StatusPill status={str(b.status)} /></td>
                    <td>
                      <span className="flex gap-1">
                        <button className="btn-ghost btn-icon-sm" onClick={async () => {
                          const next = str(b.status) === "Bloqueado" ? "Desbloqueado" : "Bloqueado";
                          const ok = await run(async () => {
                            await apiSave("agreements", { status: next, sourceBlock: "cadastro-bloqueios-dentalvidas" }, b.id);
                          }, next === "Bloqueado" ? "Bloqueio reativado." : "Desbloqueado.");
                          if (ok) blocks.reload();
                        }}>
                          {str(b.status) === "Bloqueado" ? "Desbloquear" : "Bloquear"}
                        </button>
                        <button title="Editar bloqueio" aria-label="Editar bloqueio" className="btn-icon btn-icon-sm" onClick={() => setForm(b)}><Pencil size={15} /></button>
                        <button title="Excluir bloqueio" aria-label="Excluir bloqueio" className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(b)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {form && (
        <BlockForm row={form} clients={clients.rows} onClose={() => setForm(null)}
          onDone={() => { setForm(null); blocks.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este bloqueio?" message={`O bloqueio de "${str(confirmDelete.name)}" será removido.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("agreements", confirmDelete.id), "Bloqueio excluído.");
            setConfirmDelete(null);
            if (ok) blocks.reload();
          }} />
      )}
    </div>
  );
}

function BlockForm({ row, clients, onClose, onDone }: { row: Row; clients: Row[]; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(str(row.name));
  const [clientName, setClientName] = useState(str(row.clientName));
  const [reason, setReason] = useState(str(row.notes));
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("agreements", {
        name: name.trim(), clientName: clientName || null, notes: reason || null,
        kind: "C", status: str(row.status) || "Bloqueado",
        sourceBlock: "cadastro-bloqueios-dentalvidas",
      }, row.id || undefined);
    }, row.id ? "Bloqueio atualizado." : "Bloqueio cadastrado.");
    setSaving(false);
    if (ok) onDone();
  }
  return (
    <Drawer title={row.id ? "Editar bloqueio" : "Novo bloqueio"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="bloqueio-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar bloqueio"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="bloqueio-form" onSubmit={save} className="space-y-4">
        <Field label="Quem está bloqueado" required hint="Cliente, convênio ou empresa.">
          <Pick label="Quem está bloqueado" value={name} onChange={setName} required allowCustom
            options={rowOptions(clients, "name", "phone")} placeholder="Buscar ou digitar..." />
        </Field>
        <Field label="Cliente vinculado">
          <Pick label="Cliente vinculado" value={clientName} onChange={setClientName}
            options={rowOptions(clients, "name", "phone")} placeholder="Buscar cliente..." />
        </Field>
        <Field label="Motivo do bloqueio">
          <textarea className="input-box mt-1.5" rows={3} value={reason} onChange={(e) => setReason(e.target.value)}
            placeholder="Ex.: inadimplência, documento pendente" />
        </Field>
      </form>
    </Drawer>
  );
}

/** Alíquota de impostos de retenção da NF: % de verdade, padrão da emissão. */
export function TaxRate() {
  const rates = useRows("priceTables", { scope: "aliquota-impostos-retencao-nf" });
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const sorted = [...rates.rows].sort((a, b) => str(b.updatedAt).localeCompare(str(a.updatedAt)));
  const current = sorted[0];

  return (
    <div>
      <Note>
        Alíquota em <strong>%</strong> aplicada como padrão ao emitir nota na NF-e
        {current ? <> — hoje <strong>{str(current.price).replace(".", ",")}%</strong> ({str(current.name)})</> : " — nenhuma cadastrada ainda, a emissão abre em 0%"}.
        A mais recente editada é a que vale.
      </Note>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Nova alíquota</button>
      </div>
      <LoadingOrError loading={rates.loading} error={rates.error} reload={rates.reload} />
      {!rates.loading && !rates.error && (
        sorted.length === 0
          ? <p className="empty-state">Nenhuma alíquota cadastrada.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[520px]">
              <thead><tr><th>Nome</th><th>Aplica em</th><th>Alíquota</th><th>Vale na NF-e</th><th>Ações</th></tr></thead>
              <tbody>
                {sorted.map((r, i) => (
                  <tr key={r.id}>
                    <td className="font-medium">{str(r.name)}</td>
                    <td>{str(r.procedureName)}</td>
                    <td className="font-semibold">{str(r.price).replace(".", ",")}%</td>
                    <td>{i === 0 ? <span className="pill pill-success">Padrão atual</span> : "—"}</td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Editar alíquota" aria-label={`Editar ${str(r.name)}`} className="btn-icon btn-icon-sm" onClick={() => setForm(r)}><Pencil size={15} /></button>
                        <button title="Excluir alíquota" aria-label={`Excluir ${str(r.name)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(r)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {form && <TaxRateForm row={form} onClose={() => setForm(null)} onDone={() => { setForm(null); rates.reload(); }} />}
      {confirmDelete && (
        <ConfirmDialog title="Excluir esta alíquota?" message={`"${str(confirmDelete.name)}" será removida.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("priceTables", confirmDelete.id), "Alíquota excluída.");
            setConfirmDelete(null);
            if (ok) rates.reload();
          }} />
      )}
    </div>
  );
}

function TaxRateForm({ row, onClose, onDone }: { row: Row; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(str(row.name) || "Retenção NF");
  const [applies, setApplies] = useState(str(row.procedureName) || "NF-e");
  const [rate, setRate] = useState(str(row.price).replace(".", ","));
  const [saving, setSaving] = useState(false);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(rate.replace(/\./g, "").replace(",", "."));
    if (Number.isNaN(value) || value < 0 || value > 100) { toast("Alíquota precisa ser um percentual entre 0 e 100.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("priceTables", {
        name: name.trim(), procedureName: applies.trim() || "NF-e",
        price: value, sourceBlock: "aliquota-impostos-retencao-nf",
      }, row.id || undefined);
    }, "Alíquota salva — já vale como padrão na NF-e.");
    setSaving(false);
    if (ok) onDone();
  }
  return (
    <Drawer title={row.id ? "Editar alíquota" : "Nova alíquota"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="aliquota-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar alíquota"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="aliquota-form" onSubmit={save} className="space-y-4">
        <Field label="Nome" required><TextInput value={name} onChange={setName} required /></Field>
        <Field label="Aplica em" required><TextInput value={applies} onChange={setApplies} required /></Field>
        <Field label="Alíquota" required hint="Percentual retido sobre o valor da nota.">
          <span className="relative block mt-1.5">
            <input className="input-box tabular-nums pr-8" inputMode="decimal" placeholder="0,00" required
              value={rate} onChange={(e) => setRate(e.target.value.replace(/[^\d.,]/g, ""))} />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">%</span>
          </span>
        </Field>
      </form>
    </Drawer>
  );
}

/** Lê a alíquota padrão atual (mais recente) para a emissão de NF-e. */
export async function defaultTaxRate(): Promise<number> {
  try {
    const rows = await fetchAll("priceTables", { scope: "aliquota-impostos-retencao-nf" });
    const sorted = rows.sort((a, b) => str(b.updatedAt).localeCompare(str(a.updatedAt)));
    return sorted.length ? num(sorted[0].price) : 0;
  } catch {
    return 0;
  }
}
