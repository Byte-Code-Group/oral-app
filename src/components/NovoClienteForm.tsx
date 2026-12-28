"use client";
import { useMemo, useState } from "react";
import { ArrowRight, Check, Trash2, X } from "lucide-react";
import Drawer from "./Drawer";
import ConfirmDialog from "./ConfirmDialog";
import { fmtDate } from "@/lib/utils";

export type ClientRow = Record<string, unknown>;

type Form = Record<string, string | boolean>;

const INPUT = "input-float";
const SELECT = "input-float";
const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];

/**
 * Endereço legado: antes o formulário gravava "Rua, Número - Bairro" fundido
 * na coluna address (e reeditar anexava o sufixo de novo, duplicando:
 * "Rua A, 10 - Centro, 10 - Centro"). Ao abrir a edição de um registro
 * antigo, separa rua/número/bairro removendo todos os sufixos repetidos do
 * fim; número e bairro valem os do último sufixo (o mais recente digitado),
 * para o próximo salvamento gravar limpo em vez de perpetuar a duplicação.
 * Se o texto não segue o padrão, volta inteiro como rua e número/bairro
 * ficam para preencher na mão — nada some da tela.
 */
function parseLegacyAddress(raw: string): { street: string; number: string; district: string } {
  let rest = raw.trim();
  let number = "";
  let district = "";
  let found = false;
  const segment = /,\s*(\d+)\s*(?:-\s*([^,]+?))?\s*$/;
  let m: RegExpExecArray | null;
  while ((m = segment.exec(rest)) !== null) {
    if (!found) { number = m[1]; district = (m[2] ?? "").trim(); found = true; }
    rest = rest.slice(0, m.index).trim();
    if (!rest) break;
  }
  return { street: rest || raw.trim(), number, district };
}

function Field({ label, required, children, wide }: { label: string; required?: boolean; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`relative block ${wide ? "md:col-span-2" : ""}`}>
      <span className="absolute -top-2.5 left-3 bg-white px-1 text-xs font-medium text-slate-500 z-10">
        {label}{required && <span className="text-red-600"> *</span>}
      </span>
      {children}
    </label>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="bg-blue-50 rounded-control px-3 h-[52px] flex items-center justify-between gap-3">
      <span className="text-sm text-slate-900">{label}</span>
      <span className="flex items-center gap-2">
        <span className="text-sm text-slate-600">{value ? "Sim" : "Não"}</span>
        <button type="button" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)} className="switch" />
      </span>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="section-title mt-8 mb-4">{children}</h3>;
}

export default function NovoClienteForm({ initial, userName, onClose, onSaved }: {
  initial?: ClientRow | null;
  userName: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const editing = Boolean(initial?.id);
  // Registro antigo (sem bairro/número nas colunas novas): separa o endereço
  // fundido legado para os campos abrirem preenchidos e limpos.
  const legacy = initial?.address && (!initial?.district || !initial?.number)
    ? parseLegacyAddress(String(initial.address))
    : null;
  const nameParts = useMemo(() => {
    const full = String(initial?.name ?? "").trim().split(/\s+/).filter(Boolean);
    // Sobrenome gravado define o corte: "Ana Maria" + "Souza" não perde o "Maria".
    const last = String(initial?.lastName ?? "").trim().split(/\s+/).join(" ");
    const name = full.join(" ");
    if (last && name.endsWith(` ${last}`)) return { first: name.slice(0, -last.length - 1), last };
    return { first: full[0] ?? "", last: full.slice(1).join(" ") };
  }, [initial]);

  const [tab, setTab] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form>({
    firstName: nameParts.first, lastName: nameParts.last,
    nationality: String(initial?.nationality ?? "Brasil"),
    informCpf: initial?.informCpf !== undefined ? Boolean(initial.informCpf) : true,
    cpf: String(initial?.cpfCnpj ?? ""), docCountry: String(initial?.docCountry ?? "Brasil"),
    docType: String(initial?.docType ?? "CPF"), document: String(initial?.document ?? ""),
    birthDate: typeof initial?.birthDate === "string" ? initial.birthDate.slice(0, 10) : "",
    gender: String(initial?.gender ?? ""), children: String(initial?.children ?? ""),
    motherName: String(initial?.motherName ?? ""), fatherName: String(initial?.fatherName ?? ""),
    referralType: String(initial?.referralType ?? "Normal"), referredBy: String(initial?.referredBy ?? ""),
    paymentDay: String(initial?.paymentDay ?? ""), worksWith: String(initial?.worksWith ?? ""),
    countryCode1: String(initial?.countryCode1 ?? "+55 Brasil"), phone1: String(initial?.phone ?? ""),
    countryCode2: String(initial?.countryCode2 ?? "+55 Brasil"), phone2: String(initial?.phone2 ?? ""),
    informEmail: initial?.informEmail !== undefined ? Boolean(initial.informEmail) : true,
    email: String(initial?.email ?? ""),
    cep: String(initial?.cep ?? ""), uf: String(initial?.uf || "MG"), city: String(initial?.city ?? ""),
    address: legacy ? legacy.street : String(initial?.address ?? ""),
    district: String(initial?.district || legacy?.district || ""),
    number: String(initial?.number || legacy?.number || ""),
    complement: String(initial?.complement ?? ""),
    maritalStatus: String(initial?.maritalStatus ?? ""), spouseName: String(initial?.spouseName ?? ""),
    spouseCpf: String(initial?.spouseCpf ?? ""), spousePhone: String(initial?.spousePhone ?? ""),
    profession: String(initial?.profession ?? ""), workplace: String(initial?.workplace ?? ""),
    workHours: String(initial?.workHours ?? ""),
    guardianActive: Boolean(initial?.guardianActive ?? false),
    guardianName: String(initial?.guardianName ?? ""), guardianBirthDate: typeof initial?.guardianBirthDate === "string" ? initial.guardianBirthDate.slice(0, 10) : "",
    guardianRelation: String(initial?.guardianRelation ?? ""), guardianCpf: String(initial?.guardianCpf ?? ""),
    guardianPhone: String(initial?.guardianPhone ?? ""), guardianEmail: String(initial?.guardianEmail ?? ""),
    guardianCep: String(initial?.guardianCep ?? ""), guardianState: String(initial?.guardianState ?? "MG"),
    guardianCity: String(initial?.guardianCity ?? ""), guardianDistrict: String(initial?.guardianDistrict ?? ""),
    guardianStreet: String(initial?.guardianStreet ?? ""), guardianNumber: String(initial?.guardianNumber ?? ""),
    guardianComplement: String(initial?.guardianComplement ?? ""),
  });

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [cepMsg, setCepMsg] = useState<string | null>(null);
  const [cepLoading, setCepLoading] = useState(false);

  async function buscarCep() {
    const cep = String(form.cep).replace(/\D/g, "");
    if (cep.length !== 8) { setCepMsg("Informe um CEP válido com 8 dígitos."); return; }
    setCepLoading(true); setCepMsg(null);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.erro) { setCepMsg("CEP não encontrado. Confira e tente de novo."); return; }
      setForm((f) => ({
        ...f,
        address: j.logradouro || f.address,
        district: j.bairro || f.district,
        city: j.localidade || f.city,
        uf: j.uf || f.uf,
      }));
      setCepMsg("Endereço preenchido pelo CEP.");
    } catch {
      setCepMsg("Falha de conexão ao buscar o CEP. Preencha o endereço manualmente.");
    } finally {
      setCepLoading(false);
    }
  }

  function required(tabIdx: number): [string, string][] {
    if (tabIdx === 0) {
      const r: [string, string][] = [["firstName", "Nome"], ["lastName", "Sobrenome"], ["nationality", "Nacionalidade"], ["birthDate", "Data de Nascimento"], ["gender", "Sexo"], ["countryCode1", "Código do país"], ["phone1", "Telefone 1"], ["uf", "UF"], ["city", "Cidade"], ["address", "Endereço"], ["district", "Bairro"], ["number", "Número"]];
      if (form.informCpf) r.push(["cpf", "CPF"]);
      if (form.informEmail) r.push(["email", "E-mail"]);
      return r;
    }
    // Dados do responsável só são obrigatórios quando o botão
    // "Responsável" está ligado; sem ele, um cliente adulto cadastra
    // sem preencher nada do responsável.
    if (tabIdx === 2) return form.guardianActive ? [["guardianName", "Nome Completo do responsável"], ["guardianBirthDate", "Data de Nascimento do responsável"], ["guardianRelation", "Relação com o Paciente"], ["guardianCpf", "CPF do responsável"], ["guardianPhone", "Telefone do responsável"], ["guardianEmail", "E-mail do responsável"], ["guardianCep", "CEP do responsável"], ["guardianState", "UF do responsável"], ["guardianCity", "Cidade do responsável"], ["guardianDistrict", "Bairro do responsável"], ["guardianStreet", "Logradouro do responsável"], ["guardianNumber", "Número do responsável"]] : [];
    return [];
  }

  function validate(tabIdx: number): boolean {
    const missing = required(tabIdx).filter(([k]) => String(form[k] ?? "").trim() === "");
    if (missing.length) { setError(`Preencha os campos obrigatórios: ${missing.map(([, l]) => l).join(", ")}.`); return false; }
    setError("");
    return true;
  }

  function next() { if (validate(tab)) setTab(tab + 1); }

  async function save() {
    if (!validate(0) || !validate(2)) { setTab(0); return; }
    setSaving(true);
    const payload: Record<string, unknown> = {
      name: `${form.firstName} ${form.lastName}`.trim(),
      lastName: form.lastName, nationality: form.nationality, informCpf: form.informCpf,
      cpfCnpj: form.cpf, docCountry: form.docCountry, docType: form.docType, document: form.document,
      birthDate: form.birthDate ? `${form.birthDate}T00:00:00.000Z` : undefined,
      gender: form.gender, children: form.children, motherName: form.motherName, fatherName: form.fatherName,
      referralType: form.referralType, referredBy: form.referredBy, paymentDay: form.paymentDay, worksWith: form.worksWith,
      countryCode1: form.countryCode1, phone: form.phone1, countryCode2: form.countryCode2, phone2: form.phone2,
      informEmail: form.informEmail, email: form.email,
      // Endereço em campos separados: address guarda só o logradouro.
      address: form.address, cep: form.cep, uf: form.uf, district: form.district,
      number: form.number, complement: form.complement,
      city: form.city, agreement: initial?.agreement ?? undefined, origin: form.referralType,
      maritalStatus: form.maritalStatus, spouseName: form.spouseName, spouseCpf: form.spouseCpf, spousePhone: form.spousePhone,
      profession: form.profession, workplace: form.workplace, workHours: form.workHours,
      guardianActive: form.guardianActive, guardianName: form.guardianName,
      guardianBirthDate: form.guardianBirthDate ? `${form.guardianBirthDate}T00:00:00.000Z` : undefined,
      guardianRelation: form.guardianRelation, guardianCpf: form.guardianCpf, guardianPhone: form.guardianPhone,
      guardianEmail: form.guardianEmail, guardianCep: form.guardianCep, guardianState: form.guardianState,
      guardianCity: form.guardianCity, guardianDistrict: form.guardianDistrict, guardianStreet: form.guardianStreet,
      guardianNumber: form.guardianNumber, guardianComplement: form.guardianComplement,
    };
    const url = editing ? `/api/crud/clients?id=${initial!.id}` : "/api/crud/clients";
    try {
      const r = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (r.ok) { onSaved(); return; }
      const j = await r.json().catch(() => ({}));
      setError(j.error || "Não foi possível salvar o cliente. Verifique os dados e tente novamente.");
    } catch {
      // Sem isto, uma falha de conexão deixava o botão travado em "Salvando...".
      setError("Falha de conexão ao salvar o cliente. Ele não foi salvo — tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!editing) return;
    try {
      const r = await fetch(`/api/crud/clients?id=${initial!.id}`, { method: "DELETE" });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setConfirmDelete(false);
        setError(j.error || "Não foi possível excluir o cliente. Ele continua cadastrado — tente novamente.");
        return;
      }
    } catch {
      setConfirmDelete(false);
      setError("Falha de conexão ao excluir o cliente. Ele continua cadastrado — tente novamente.");
      return;
    }
    setConfirmDelete(false);
    onSaved();
  }

  const tabs = ["Dados Pessoais", "Dados Complementares", "Dados Responsável"];

  return (
    <Drawer
      title={editing ? "Editar Cliente" : "Novo Cliente"}
      subtitle={editing ? "Altere os dados do cliente." : "Preencha os dados do novo cliente."}
      onClose={onClose}
      size="xwide"
    >
      <div className="tab-group flex-wrap mb-2">
        {tabs.map((t, i) => (
          <button key={t} onClick={() => { if (i < tab || validate(tab)) setTab(i); }}
            className={`tab-pill ${tab === i ? "active" : ""}`}>
            {t}
          </button>
        ))}
      </div>

          {error && <p role="alert" className="alert alert-error mt-4">{error}</p>}

          {tab === 0 && (<div>
            <SectionTitle>Identificação</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Nome" required><input className={INPUT} value={String(form.firstName)} onChange={(e) => set("firstName", e.target.value)} /></Field>
              <Field label="Sobrenome" required><input className={INPUT} value={String(form.lastName)} onChange={(e) => set("lastName", e.target.value)} /></Field>
            </div>
            <SectionTitle>Nacionalidade e documentos</SectionTitle>
            <p className="text-sm text-slate-500 -mt-2 mb-5">Informe a nacionalidade do paciente. Em seguida, o documento principal (CPF/HUC) ou outro documento. O país emissor do documento pode ser diferente da nacionalidade.</p>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Nacionalidade" required>
                <select className={SELECT} value={String(form.nationality)} onChange={(e) => set("nationality", e.target.value)}>
                  {["Brasil", "Portugal", "Argentina", "Paraguai", "Uruguai", "Bolívia", "Chile", "Colômbia", "Venezuela", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                <Toggle label="Informar CPF?" value={Boolean(form.informCpf)} onChange={(v) => set("informCpf", v)} />
                <Field label="CPF" required={Boolean(form.informCpf)}><input className={INPUT} value={String(form.cpf)} onChange={(e) => set("cpf", e.target.value)} placeholder="000.000.000-00" /></Field>
              </div>
              <Field label="País do documento">
                <select className={SELECT} value={String(form.docCountry)} onChange={(e) => set("docCountry", e.target.value)}>
                  {["Brasil", "Portugal", "Argentina", "Paraguai", "Uruguai", "Bolívia", "Chile", "Colômbia", "Venezuela", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                <Field label="Tipo de documento">
                  <select className={SELECT} value={String(form.docType)} onChange={(e) => set("docType", e.target.value)}>
                    {["CPF", "RG", "CNH", "Passaporte", "RNE", "Outro"].map((o) => <option key={o}>{o}</option>)}
                  </select>
                </Field>
                <Field label="Documento"><input className={INPUT} value={String(form.document)} onChange={(e) => set("document", e.target.value)} /></Field>
              </div>
            </div>
            <SectionTitle>Informações pessoais</SectionTitle>
            <div className="grid md:grid-cols-3 gap-x-6 gap-y-6">
              <Field label="Data de Nascimento" required><input type="date" className={INPUT} value={String(form.birthDate)} onChange={(e) => set("birthDate", e.target.value)} /></Field>
              <Field label="Sexo" required>
                <select className={SELECT} value={String(form.gender)} onChange={(e) => set("gender", e.target.value)}>
                  <option value="">Selecione</option>{["Feminino", "Masculino", "Outro"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Filhos">
                <select className={SELECT} value={String(form.children)} onChange={(e) => set("children", e.target.value)}>
                  <option value="">Selecione</option>{["Não", "Sim", "Não informado"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
            </div>
            <SectionTitle>Referência familiar</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Nome da Mãe"><input className={INPUT} value={String(form.motherName)} onChange={(e) => set("motherName", e.target.value)} /></Field>
              <Field label="Nome do Pai"><input className={INPUT} value={String(form.fatherName)} onChange={(e) => set("fatherName", e.target.value)} /></Field>
              <Field label="Tipo de Indicação">
                <select className={SELECT} value={String(form.referralType)} onChange={(e) => set("referralType", e.target.value)}>
                  {["Normal", "Indicação", "Google", "Instagram", "Facebook", "Panfletagem", "Parceria", "Projeto Escola", "Site", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Quem Indicou"><input className={INPUT} value={String(form.referredBy)} disabled /></Field>
              <Field label="Dia do Pagamento">
                <select className={SELECT} value={String(form.paymentDay)} onChange={(e) => set("paymentDay", e.target.value)}>
                  <option value="">Selecione</option>{["1", "5", "10", "15", "20", "25", "30"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Trabalha com">
                <select className={SELECT} value={String(form.worksWith)} onChange={(e) => set("worksWith", e.target.value)}>
                  <option value="">Selecione</option>{["CLT", "Autônomo", "Empresário", "Servidor Público", "Aposentado", "Estudante", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
            </div>
            <SectionTitle>Contato</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Código do país" required>
                <select className={SELECT} value={String(form.countryCode1)} onChange={(e) => set("countryCode1", e.target.value)}>
                  {["+55 Brasil", "+1 EUA", "+351 Portugal", "+54 Argentina", "+595 Paraguai"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Telefone 1" required><input className={INPUT} value={String(form.phone1)} onChange={(e) => set("phone1", e.target.value)} placeholder="(00) 00000-0000" /></Field>
              <Field label="Código do país">
                <select className={SELECT} value={String(form.countryCode2)} onChange={(e) => set("countryCode2", e.target.value)}>
                  {["+55 Brasil", "+1 EUA", "+351 Portugal", "+54 Argentina", "+595 Paraguai"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Telefone 2"><input className={INPUT} value={String(form.phone2)} onChange={(e) => set("phone2", e.target.value)} placeholder="(00) 00000-0000" /></Field>
              <div className="md:col-span-2 grid md:grid-cols-2 gap-x-6 gap-y-6">
                <Toggle label="Informar e-mail?" value={Boolean(form.informEmail)} onChange={(v) => set("informEmail", v)} />
                <Field label="E-mail" required={Boolean(form.informEmail)}><input type="email" className={INPUT} value={String(form.email)} onChange={(e) => set("email", e.target.value)} /></Field>
              </div>
            </div>
            <SectionTitle>Endereço</SectionTitle>
            <div className="grid md:grid-cols-3 gap-x-6 gap-y-6">
              <Field label="Preencher Endereço">
                <div className="flex gap-2">
                  <input className={INPUT} value={String(form.cep)} onChange={(e) => set("cep", e.target.value)} placeholder="CEP" />
                  <button type="button" disabled={cepLoading} className="shrink-0 text-sm font-medium text-blue-600 hover:underline self-center" onClick={buscarCep}>{cepLoading ? "Buscando..." : "Buscar CEP"}</button>
                </div>
                {cepMsg && <p role="status" className="text-xs text-slate-500 mt-1.5">{cepMsg}</p>}
              </Field>
              <Field label="CEP"><input className={INPUT} value={String(form.cep)} onChange={(e) => set("cep", e.target.value)} placeholder="00000-000" /></Field>
              <Field label="UF" required>
                <select className={SELECT} value={String(form.uf)} onChange={(e) => set("uf", e.target.value)}>
                  {UFS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Cidade" required><input className={INPUT} value={String(form.city)} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Endereço" required><input className={INPUT} value={String(form.address)} onChange={(e) => set("address", e.target.value)} /></Field>
              <Field label="Bairro" required><input className={INPUT} value={String(form.district)} onChange={(e) => set("district", e.target.value)} /></Field>
              <Field label="Número" required><input type="number" className={INPUT} value={String(form.number)} onChange={(e) => set("number", e.target.value)} /></Field>
              <Field label="Complemento"><input className={INPUT} value={String(form.complement)} onChange={(e) => set("complement", e.target.value)} /></Field>
            </div>
            <div className="flex items-center justify-center gap-4 mt-10">
              <button onClick={next} className="btn-primary min-w-[140px]">Avançar <ArrowRight size={16} aria-hidden="true" /></button>
              <button onClick={onClose} className="btn-soft min-w-[140px]"><X size={16} className="text-blue-600" aria-hidden="true" /> Cancelar</button>
            </div>
          </div>)}

          {tab === 1 && (<div>
            <SectionTitle>Cônjuge</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Estado Civil">
                <select className={SELECT} value={String(form.maritalStatus)} onChange={(e) => set("maritalStatus", e.target.value)}>
                  <option value="">Selecione</option>{["Solteiro(a)", "Casado(a)", "União Estável", "Divorciado(a)", "Viúvo(a)"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Nome"><input className={INPUT} value={String(form.spouseName)} onChange={(e) => set("spouseName", e.target.value)} /></Field>
              <Field label="CPF"><input className={INPUT} value={String(form.spouseCpf)} onChange={(e) => set("spouseCpf", e.target.value)} /></Field>
              <Field label="Telefone"><input className={INPUT} value={String(form.spousePhone)} onChange={(e) => set("spousePhone", e.target.value)} /></Field>
            </div>
            <SectionTitle>Outras Informações do Cliente</SectionTitle>
            <div className="grid md:grid-cols-3 gap-x-6 gap-y-6">
              <Field label="Profissão"><input className={INPUT} value={String(form.profession)} onChange={(e) => set("profession", e.target.value)} /></Field>
              <Field label="Local de Trabalho"><input className={INPUT} value={String(form.workplace)} onChange={(e) => set("workplace", e.target.value)} /></Field>
              <Field label="Horário de Trabalho"><input className={INPUT} value={String(form.workHours)} onChange={(e) => set("workHours", e.target.value)} /></Field>
            </div>
            <SectionTitle>Outras Informações de Cadastro</SectionTitle>
            {editing ? (
              <>
                <p className="text-sm text-slate-500">Cadastrado em: {fmtDate(String(initial?.createdAt ?? "")) || "—"}</p>
                <p className="text-sm text-slate-500 mt-1">Última alteração: {fmtDate(String(initial?.updatedAt ?? "")) || "—"}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Cadastro novo, ainda não salvo. Registrado por {userName} ao salvar.</p>
            )}
            <div className="flex items-center justify-center gap-4 mt-10 flex-wrap">
              <button onClick={() => setTab(0)} className="btn-ghost min-w-[140px]">Voltar</button>
              <button onClick={next} className="btn-primary min-w-[140px]">Avançar <ArrowRight size={16} aria-hidden="true" /></button>
              <button onClick={onClose} className="btn-soft min-w-[140px]"><X size={16} className="text-blue-600" aria-hidden="true" /> Cancelar</button>
            </div>
          </div>)}

          {tab === 2 && (<div>
            {!form.guardianActive && <p className="text-slate-500 text-sm mt-2">Responsável desligado: esta aba é opcional e pode ficar em branco. Ligue o botão abaixo só se o paciente tiver um responsável.</p>}
            <div className="mt-4"><Toggle label="Responsável" value={Boolean(form.guardianActive)} onChange={(v) => set("guardianActive", v)} /></div>
            <SectionTitle>Dados Responsável</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Nome Completo" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianName)} onChange={(e) => set("guardianName", e.target.value)} /></Field>
              <Field label="Data de Nascimento" required={Boolean(form.guardianActive)}><input type="date" className={INPUT} value={String(form.guardianBirthDate)} onChange={(e) => set("guardianBirthDate", e.target.value)} /></Field>
              <Field label="Relação com o Paciente" required={Boolean(form.guardianActive)}>
                <select className={SELECT} value={String(form.guardianRelation)} onChange={(e) => set("guardianRelation", e.target.value)}>
                  <option value="">Selecione</option>{["Pai", "Mãe", "Responsável Legal", "Cônjuge", "Outro"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="CPF" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianCpf)} onChange={(e) => set("guardianCpf", e.target.value)} /></Field>
              <Field label="Telefone" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianPhone)} onChange={(e) => set("guardianPhone", e.target.value)} /></Field>
              <Field label="E-mail" required={Boolean(form.guardianActive)}><input type="email" className={INPUT} value={String(form.guardianEmail)} onChange={(e) => set("guardianEmail", e.target.value)} /></Field>
            </div>
            <SectionTitle>Endereço do Responsável</SectionTitle>
            <div className="grid md:grid-cols-3 gap-x-6 gap-y-6">
              <Field label="CEP" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianCep)} onChange={(e) => set("guardianCep", e.target.value)} /></Field>
              <Field label="UF" required={Boolean(form.guardianActive)}>
                <select className={SELECT} value={String(form.guardianState)} onChange={(e) => set("guardianState", e.target.value)}>
                  {UFS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </Field>
              <Field label="Cidade" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianCity)} onChange={(e) => set("guardianCity", e.target.value)} /></Field>
              <Field label="Bairro" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianDistrict)} onChange={(e) => set("guardianDistrict", e.target.value)} /></Field>
              <Field label="Logradouro" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianStreet)} onChange={(e) => set("guardianStreet", e.target.value)} /></Field>
              <Field label="Número" required={Boolean(form.guardianActive)}><input type="number" className={INPUT} value={String(form.guardianNumber)} onChange={(e) => set("guardianNumber", e.target.value)} /></Field>
              <Field label="Complemento"><input className={INPUT} value={String(form.guardianComplement)} onChange={(e) => set("guardianComplement", e.target.value)} /></Field>
            </div>
            <SectionTitle>Outras Informações de Cadastro</SectionTitle>
            {editing ? (
              <>
                <p className="text-sm text-slate-500">Cadastrado em: {fmtDate(String(initial?.createdAt ?? "")) || "—"}</p>
                <p className="text-sm text-slate-500 mt-1">Última alteração: {fmtDate(String(initial?.updatedAt ?? "")) || "—"}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Cadastro novo, ainda não salvo. Registrado por {userName} ao salvar.</p>
            )}
            <div className="flex items-center justify-center gap-4 mt-10 flex-wrap">
              <button onClick={() => setTab(1)} className="btn-ghost min-w-[140px]">Voltar</button>
              <button onClick={save} disabled={saving} className="btn-primary min-w-[140px]"><Check size={16} aria-hidden="true" /> {saving ? "Salvando..." : "Cadastrar"}</button>
              {editing && <button onClick={() => setConfirmDelete(true)} className="btn-danger min-w-[140px]"><Trash2 size={16} aria-hidden="true" />Excluir</button>}
              <button onClick={onClose} className="btn-soft min-w-[140px]"><X size={16} className="text-blue-600" aria-hidden="true" /> Cancelar</button>
            </div>
          </div>)}
      {confirmDelete && (
        <ConfirmDialog
          title="Excluir este cliente?"
          message="O cadastro será removido. Esta ação não pode ser desfeita."
          onConfirm={remove}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </Drawer>
  );
}
