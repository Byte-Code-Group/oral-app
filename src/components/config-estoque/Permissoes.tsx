"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import { MODULES } from "@/lib/modules";
import { toast } from "@/lib/toast";
import { apiDelete, apiSave, run, str, type Row } from "./api";
import { Field, LoadingOrError, Note, Pick, TextInput, rowOptions, useRows } from "./ui";

/**
 * Permissões: perfis de acesso (módulos liberados por checkbox) e usuários
 * com perfil + unidades atribuídos. Senha nova vira hash na API; em branco
 * na edição mantém a atual.
 */
export function Permissions() {
  return (
    <div className="space-y-8">
      <Profiles />
      <Users />
    </div>
  );
}

function Profiles() {
  const profiles = useRows("userProfiles");
  const [form, setForm] = useState<{ id?: string; name: string; modules: string[] } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("userProfiles", { name: form.name.trim(), permissions: form.modules.join(",") }, form.id);
    }, form.id ? "Perfil atualizado." : "Perfil criado.");
    setSaving(false);
    if (ok) { setForm(null); profiles.reload(); }
  }

  return (
    <section>
      <div className="flex justify-between items-center gap-3 mb-3 flex-wrap">
        <h3 className="font-semibold text-slate-800">Perfis de acesso</h3>
        <button className="btn-primary" onClick={() => setForm({ name: "", modules: [] })}><Plus size={16} />Novo perfil</button>
      </div>
      <Note>Marque os módulos que o perfil enxerga. O perfil chamado <strong>Administrador</strong> acessa tudo e todas as unidades.</Note>
      <LoadingOrError loading={profiles.loading} error={profiles.error} reload={profiles.reload} />
      {!profiles.loading && !profiles.error && (
        profiles.rows.length === 0
          ? <p className="empty-state">Nenhum perfil cadastrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[560px]">
              <thead><tr><th>Perfil</th><th>Módulos liberados</th><th>Ações</th></tr></thead>
              <tbody>
                {profiles.rows.map((r) => {
                  const mods = str(r.permissions).split(",").filter(Boolean);
                  return (
                    <tr key={r.id}>
                      <td className="font-medium">{str(r.name)}</td>
                      <td>{mods.length ? mods.map((m) => MODULES.find((x) => x.slug === m)?.name ?? m).join(", ") : "Nenhum módulo marcado"}</td>
                      <td>
                        <span className="flex gap-1">
                          <button title="Editar perfil" aria-label={`Editar perfil ${str(r.name)}`} className="btn-icon btn-icon-sm"
                            onClick={() => setForm({ id: r.id, name: str(r.name), modules: mods })}><Pencil size={15} /></button>
                          <button title="Excluir perfil" aria-label={`Excluir perfil ${str(r.name)}`} className="btn-icon btn-icon-danger btn-icon-sm"
                            onClick={() => setConfirmDelete(r)}><Trash2 size={15} /></button>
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
        <Drawer title={form.id ? "Editar perfil" : "Novo perfil"} onClose={() => setForm(null)} size="wide"
          footer={
            <div className="flex gap-2">
              <button type="submit" form="perfil-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar perfil"}</button>
              <button type="button" onClick={() => setForm(null)} className="btn-ghost">Cancelar</button>
            </div>
          }>
          <form id="perfil-form" onSubmit={save} className="space-y-4">
            <Field label="Nome do perfil" required>
              <TextInput value={form.name} onChange={(v) => setForm({ ...form, name: v })} placeholder="Ex.: Recepção, Dentista, Financeiro" required />
            </Field>
            <fieldset>
              <legend className="field-label">Módulos liberados</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 mt-1">
                {MODULES.map((m) => (
                  <label key={m.slug} className="flex items-center gap-2 py-1.5 text-sm text-slate-700">
                    <input type="checkbox" checked={form.modules.includes(m.slug)}
                      onChange={(e) => setForm({
                        ...form,
                        modules: e.target.checked ? [...form.modules, m.slug] : form.modules.filter((x) => x !== m.slug),
                      })} />
                    {m.name}
                  </label>
                ))}
              </div>
            </fieldset>
          </form>
        </Drawer>
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este perfil?"
          message={`O perfil "${str(confirmDelete.name)}" será removido. Usuários com ele ficam sem perfil.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("userProfiles", confirmDelete.id), "Perfil excluído.");
            setConfirmDelete(null);
            if (ok) profiles.reload();
          }} />
      )}
    </section>
  );
}

type UserForm = { id?: string; username: string; displayName: string; email: string; password: string; profileId: string; unitIds: string[] };

function Users() {
  const users = useRows("users");
  const profiles = useRows("userProfiles");
  const units = useRows("units");
  const [form, setForm] = useState<UserForm | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [saving, setSaving] = useState(false);
  const profileName = (id: unknown) => profiles.rows.find((p) => p.id === str(id))?.name as string | undefined;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.id && !form.password) { toast("Informe a senha do novo usuário.", "err"); return; }
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("users", {
        username: form.username.trim(), displayName: form.displayName.trim(),
        email: form.email.trim() || null,
        ...(form.password ? { password: form.password } : {}),
        profileId: form.profileId || null,
        unitIds: form.unitIds,
      }, form.id);
    }, form.id ? "Usuário atualizado." : "Usuário criado.");
    setSaving(false);
    if (ok) { setForm(null); users.reload(); }
  }

  return (
    <section>
      <div className="flex justify-between items-center gap-3 mb-3 flex-wrap">
        <h3 className="font-semibold text-slate-800">Usuários</h3>
        <button className="btn-primary" onClick={() => setForm({ username: "", displayName: "", email: "", password: "", profileId: "", unitIds: [] })}>
          <Plus size={16} />Novo usuário
        </button>
      </div>
      <LoadingOrError loading={users.loading} error={users.error} reload={users.reload} />
      {!users.loading && !users.error && (
        users.rows.length === 0
          ? <p className="empty-state">Nenhum usuário encontrado.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[640px]">
              <thead><tr><th>Usuário</th><th>Nome</th><th>Perfil</th><th>Unidades</th><th>Ações</th></tr></thead>
              <tbody>
                {users.rows.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{str(r.username)}</td>
                    <td>{str(r.displayName)}</td>
                    <td>{profileName(r.profileId) ?? "Sem perfil"}</td>
                    <td>{str(r.unitNames)}</td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Editar usuário" aria-label={`Editar ${str(r.username)}`} className="btn-icon btn-icon-sm"
                          onClick={() => setForm({
                            id: r.id, username: str(r.username), displayName: str(r.displayName),
                            email: str(r.email), password: "", profileId: str(r.profileId),
                            unitIds: Array.isArray(r.unitIds) ? (r.unitIds as string[]) : [],
                          })}><Pencil size={15} /></button>
                        <button title="Excluir usuário" aria-label={`Excluir ${str(r.username)}`} className="btn-icon btn-icon-danger btn-icon-sm"
                          onClick={() => setConfirmDelete(r)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {form && (
        <Drawer title={form.id ? "Editar usuário" : "Novo usuário"} onClose={() => setForm(null)}
          footer={
            <div className="flex gap-2">
              <button type="submit" form="usuario-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar usuário"}</button>
              <button type="button" onClick={() => setForm(null)} className="btn-ghost">Cancelar</button>
            </div>
          }>
          <form id="usuario-form" onSubmit={save} className="space-y-4">
            <Field label="Usuário (login)" required>
              <TextInput value={form.username} onChange={(v) => setForm({ ...form, username: v })} required />
            </Field>
            <Field label="Nome" required>
              <TextInput value={form.displayName} onChange={(v) => setForm({ ...form, displayName: v })} required />
            </Field>
            <Field label="E-mail">
              <TextInput type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
            </Field>
            <Field label={form.id ? "Nova senha (em branco mantém a atual)" : "Senha"} required={!form.id}>
              <input className="input-box mt-1.5" type="password" autoComplete="new-password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} required={!form.id} />
            </Field>
            <Field label="Perfil de acesso">
              <Pick label="Perfil de acesso" value={form.profileId} onChange={(v) => setForm({ ...form, profileId: v })}
                options={rowOptions(profiles.rows)} placeholder="Sem perfil" />
            </Field>
            <fieldset>
              <legend className="field-label">Unidades que acessa</legend>
              {units.rows.map((u) => (
                <label key={u.id} className="flex items-center gap-2 py-1.5 text-sm text-slate-700">
                  <input type="checkbox" checked={form.unitIds.includes(u.id)}
                    onChange={(e) => setForm({
                      ...form,
                      unitIds: e.target.checked ? [...form.unitIds, u.id] : form.unitIds.filter((x) => x !== u.id),
                    })} />
                  {str(u.name)}
                </label>
              ))}
              <p className="text-xs text-slate-500 mt-1">Sem nenhuma marcada, o usuário não acessa dados de unidade. Administradores acessam todas.</p>
            </fieldset>
          </form>
        </Drawer>
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este usuário?"
          message={`O usuário "${str(confirmDelete.username)}" perderá o acesso. Esta ação não pode ser desfeita.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("users", confirmDelete.id), "Usuário excluído.");
            setConfirmDelete(null);
            if (ok) users.reload();
          }} />
      )}
    </section>
  );
}

/**
 * Opções Sistema: cadastros de apoio do sistema (categorias de despesa,
 * fabricantes) e atalhos — diferente de Permissões, que é perfil/usuário.
 */
export function SystemOptions() {
  const shortcuts: { label: string; href: string }[] = [
    { label: "Perfis e usuários (Permissões)", href: "/oraldents/configuracoes?aba=Cl%C3%ADnica&sub=Permiss%C3%B5es" },
    { label: "Unidades de atendimento", href: "/oraldents/configuracoes?aba=Cl%C3%ADnica&sub=Unidade%20Atendimento" },
    { label: "Alíquota de impostos da NF", href: "/oraldents/configuracoes?aba=Cl%C3%ADnica&sub=Al%C3%ADquota%20Impostos%20Reten%C3%A7%C3%A3o%20NF" },
    { label: "Modelos de mensagem", href: "/oraldents/configuracoes?aba=Rotinas%20Di%C3%A1rias&sub=Modelos%20de%20Mensagem" },
    { label: "Campanha de mensagens", href: "/oraldents/configuracoes?aba=Rotinas%20Di%C3%A1rias&sub=Campanha%20S%20M%20S" },
    { label: "Produtos e seções de estoque", href: "/oraldents/estoque?sub=Cadastro%20Produto" },
  ];
  return (
    <div className="space-y-8">
      <section>
        <h3 className="font-semibold text-slate-800 mb-3">Atalhos do sistema</h3>
        <div className="flex flex-wrap gap-2">
          {shortcuts.map((s) => <Link key={s.href} href={s.href} className="btn-ghost">{s.label}</Link>)}
        </div>
      </section>
      <section>
        <h3 className="font-semibold text-slate-800 mb-1">Categorias de despesa</h3>
        <Note>Usadas para classificar os lançamentos do Financeiro.</Note>
        <CrudTable model="expenseCategories" createLabel="Nova categoria"
          columns={[{ key: "name", label: "Categoria" }]}
          fields={[{ key: "name", label: "Categoria" }]} />
      </section>
      <section>
        <h3 className="font-semibold text-slate-800 mb-1">Fabricantes</h3>
        <Note>Fabricantes dos produtos do estoque (aparecem no cadastro do produto).</Note>
        <CrudTable model="manufacturers" createLabel="Novo fabricante"
          columns={[{ key: "name", label: "Fabricante" }]}
          fields={[{ key: "name", label: "Fabricante" }]} />
      </section>
    </div>
  );
}
