"use client";
import { useEffect, useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import Drawer from "@/components/Drawer";
import ConfirmDialog from "@/components/ConfirmDialog";
import CrudTable from "@/components/CrudTable";
import { maskCro } from "@/lib/masks";
import { apiDelete, apiSave, fetchAll, run, str, type Row } from "./api";
import { Field, LoadingOrError, Note, Pick, TextInput, rowOptions, useRows } from "./ui";

/** Unidades de atendimento: nome e cidade editáveis. */
export function Units() {
  return (
    <div>
      <Note>Clínicas/unidades do grupo. A cidade aparece na identificação da unidade.</Note>
      <CrudTable
        model="units"
        createLabel="Nova unidade"
        columns={[{ key: "name", label: "Unidade" }, { key: "city", label: "Cidade" }]}
        fields={[
          { key: "name", label: "Nome da unidade" },
          { key: "city", label: "Cidade" },
        ]}
      />
    </div>
  );
}

/** Tabelas Auxiliares: especialidades com código, tipo de tratamento e ativo/inativo. */
export function Specialties() {
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  return (
    <div>
      <Note>Especialidades usadas no cadastro de prestadores e na agenda. Inativar tira da escolha sem excluir o histórico.</Note>
      <CrudTable
        model="specialties"
        refreshKey={refresh}
        createLabel="Nova especialidade"
        columns={[
          { key: "code", label: "Código" }, { key: "name", label: "Especialidade" },
          { key: "treatmentType", label: "Tipo de tratamento" }, { key: "active", label: "Ativa" },
        ]}
        fields={[
          { key: "name", label: "Especialidade" },
          { key: "code", label: "Código", type: "number" },
          { key: "treatmentType", label: "Tipo de tratamento", options: ["Clínica Geral", "Ortodontia", "Implantodontia", "Prótese", "Endodontia", "Periodontia", "Cirurgia", "Odontopediatria", "Estética"], allowCustom: true },
        ]}
        extraAction={(row) => (
          <button title={row.active ? "Inativar" : "Ativar"} className="btn-ghost btn-icon-sm" disabled={busy === row.id}
            onClick={async () => {
              setBusy(String(row.id));
              const ok = await run(async () => {
                await apiSave("specialties", { active: !row.active }, String(row.id));
              }, row.active ? "Especialidade inativada." : "Especialidade ativada.");
              setBusy(null);
              if (ok) setRefresh((r) => r + 1);
            }}>
            {row.active ? "Inativar" : "Ativar"}
          </button>
        )}
      />
    </div>
  );
}

/**
 * Prestadores: especialidade em seletor, CRO com máscara, cadeira da unidade
 * e usuário vinculado (login) para amarrar agenda e comissão à pessoa.
 */
export function Professionals() {
  const professionals = useRows("professionals");
  const specialties = useRows("specialties");
  const chairs = useRows("chairs");
  const [users, setUsers] = useState<Row[]>([]);
  const [form, setForm] = useState<Row | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Row | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    // Lista de usuários é só para administrador; sem acesso, o campo vira texto livre.
    fetchAll("users").then(setUsers).catch(() => setUsers([]));
  }, []);
  const specialtyName = (id: unknown) => str(specialties.rows.find((s) => s.id === str(id))?.name) || "—";
  const rows = professionals.rows.filter((p) =>
    !q || `${str(p.name)} ${str(p.cro)} ${specialtyName(p.specialtyId)}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <Note>Quem atende nesta unidade, com especialidade, CRO, cadeira e login vinculado.</Note>
      <div className="flex justify-between items-center gap-3 mb-4 flex-wrap">
        <input className="input-box max-w-sm" placeholder="Buscar prestador..." value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary" onClick={() => setForm({ id: "" } as Row)}><Plus size={16} />Novo prestador</button>
      </div>
      <LoadingOrError loading={professionals.loading} error={professionals.error} reload={professionals.reload} />
      {!professionals.loading && !professionals.error && (
        rows.length === 0
          ? <p className="empty-state">Nenhum prestador cadastrado nesta unidade.</p>
          : (
            <div className="table-wrap"><table className="data-table min-w-[680px]">
              <thead><tr><th>Prestador</th><th>Especialidade</th><th>CRO</th><th>Cadeira</th><th>Usuário vinculado</th><th>Ações</th></tr></thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{str(p.name)}</td>
                    <td>{specialtyName(p.specialtyId)}</td>
                    <td>{str(p.cro) || "—"}</td>
                    <td>{str(p.chair) || "—"}</td>
                    <td>{str(p.username) || "—"}</td>
                    <td>
                      <span className="flex gap-1">
                        <button title="Editar prestador" aria-label={`Editar ${str(p.name)}`} className="btn-icon btn-icon-sm" onClick={() => setForm(p)}><Pencil size={15} /></button>
                        <button title="Excluir prestador" aria-label={`Excluir ${str(p.name)}`} className="btn-icon btn-icon-danger btn-icon-sm" onClick={() => setConfirmDelete(p)}><Trash2 size={15} /></button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )
      )}
      {form && (
        <ProfessionalForm row={form} specialties={specialties.rows} chairs={chairs.rows} users={users}
          onClose={() => setForm(null)} onDone={() => { setForm(null); professionals.reload(); }} />
      )}
      {confirmDelete && (
        <ConfirmDialog title="Excluir este prestador?"
          message={`"${str(confirmDelete.name)}" sairá da lista. Agendamentos antigos continuam registrados.`}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await run(async () => apiDelete("professionals", confirmDelete.id), "Prestador excluído.");
            setConfirmDelete(null);
            if (ok) professionals.reload();
          }} />
      )}
    </div>
  );
}

function ProfessionalForm({ row, specialties, chairs, users, onClose, onDone }: {
  row: Row; specialties: Row[]; chairs: Row[]; users: Row[]; onClose: () => void; onDone: () => void;
}) {
  const [name, setName] = useState(str(row.name));
  const [cro, setCro] = useState(str(row.cro));
  const [specialtyId, setSpecialtyId] = useState(str(row.specialtyId));
  const [chair, setChair] = useState(str(row.chair));
  const [username, setUsername] = useState(str(row.username));
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const ok = await run(async () => {
      await apiSave("professionals", {
        name: name.trim(), cro: cro || null,
        specialtyId: specialtyId || null, chair: chair || null,
        username: username.trim() || null,
      }, row.id || undefined);
    }, row.id ? "Prestador atualizado." : "Prestador criado.");
    setSaving(false);
    if (ok) onDone();
  }

  return (
    <Drawer title={row.id ? "Editar prestador" : "Novo prestador"} onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="prestador-form" disabled={saving} className="btn-primary flex-1"><Check size={16} />{saving ? "Salvando..." : "Salvar prestador"}</button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="prestador-form" onSubmit={save} className="space-y-4">
        <Field label="Nome" required><TextInput value={name} onChange={setName} required /></Field>
        <Field label="Especialidade">
          <Pick label="Especialidade" value={specialtyId} onChange={setSpecialtyId}
            options={specialties.filter((s) => s.active !== false).map((s) => ({ value: s.id, label: str(s.name), sub: str(s.treatmentType) }))}
            placeholder="Buscar especialidade..." />
        </Field>
        <Field label="CRO">
          <input className="input-box mt-1.5 tabular-nums" value={cro} placeholder="MG-000000"
            onChange={(e) => setCro(maskCro(e.target.value))} />
        </Field>
        <Field label="Cadeira">
          <Pick label="Cadeira" value={chair} onChange={setChair} allowCustom
            options={rowOptions(chairs, "name", "schedule")} placeholder="Buscar cadeira..." />
        </Field>
        <Field label="Usuário vinculado (login)" hint="Amarra o prestador ao login dele no sistema.">
          <Pick label="Usuário vinculado" value={username} onChange={setUsername} allowCustom
            options={users.map((u) => ({ value: str(u.username), label: str(u.username), sub: str(u.displayName) }))}
            placeholder="Buscar usuário..." />
        </Field>
      </form>
    </Drawer>
  );
}

