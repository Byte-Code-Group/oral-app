"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Search, Trash2 } from "lucide-react";
import Drawer from "./Drawer";
import ConfirmDialog from "./ConfirmDialog";
import { fmtDate } from "@/lib/utils";
import {
  isCompleteCep, isCompleteCpf, isCompleteCpfCnpj, isCompletePhone, maskCep, maskCpf,
  maskCpfCnpj, maskPhone, onlyDigits,
} from "@/lib/masks";
import { toast } from "@/lib/toast";
import DateInput from "./DateInput";
import { SelectBusca } from "@/components/SelectBusca";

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

/** Os dois endereços da ficha (paciente e responsável) usam o mesmo desenho. */
type AddressKeys = Record<"cep" | "uf" | "city" | "street" | "district" | "number" | "complement", string>;
const PATIENT_ADDRESS: AddressKeys = { cep: "cep", uf: "uf", city: "city", street: "address", district: "district", number: "number", complement: "complement" };
const GUARDIAN_ADDRESS: AddressKeys = { cep: "guardianCep", uf: "guardianState", city: "guardianCity", street: "guardianStreet", district: "guardianDistrict", number: "guardianNumber", complement: "guardianComplement" };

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
  // Trocar de aba começa do topo, não de onde a anterior estava rolada.
  const tabsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { tabsRef.current?.scrollIntoView({ block: "nearest" }); }, [tab]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Form>({
    firstName: nameParts.first, lastName: nameParts.last,
    nationality: String(initial?.nationality ?? "Brasil"),
    informCpf: initial?.informCpf !== undefined ? Boolean(initial.informCpf) : true,
    cpf: maskCpfCnpj(String(initial?.cpfCnpj ?? "")), docCountry: String(initial?.docCountry ?? "Brasil"),
    docType: String(initial?.docType ?? "CPF"), document: String(initial?.docType ?? "CPF") === "CPF" ? maskCpf(String(initial?.document ?? "")) : String(initial?.document ?? ""),
    birthDate: typeof initial?.birthDate === "string" ? initial.birthDate.slice(0, 10) : "",
    gender: String(initial?.gender ?? ""), children: String(initial?.children ?? ""),
    motherName: String(initial?.motherName ?? ""), fatherName: String(initial?.fatherName ?? ""),
    referralType: String(initial?.referralType ?? "Normal"), referredBy: String(initial?.referredBy ?? ""),
    paymentDay: String(initial?.paymentDay ?? ""), worksWith: String(initial?.worksWith ?? ""),
    countryCode1: String(initial?.countryCode1 ?? "+55 Brasil"), phone1: String(initial?.countryCode1 ?? "+55 Brasil").startsWith("+55") ? maskPhone(String(initial?.phone ?? "")) : String(initial?.phone ?? ""),
    countryCode2: String(initial?.countryCode2 ?? "+55 Brasil"), phone2: String(initial?.countryCode2 ?? "+55 Brasil").startsWith("+55") ? maskPhone(String(initial?.phone2 ?? "")) : String(initial?.phone2 ?? ""),
    informEmail: initial?.informEmail !== undefined ? Boolean(initial.informEmail) : true,
    email: String(initial?.email ?? ""),
    cep: maskCep(String(initial?.cep ?? "")), uf: String(initial?.uf || "MG"), city: String(initial?.city ?? ""),
    address: legacy ? legacy.street : String(initial?.address ?? ""),
    district: String(initial?.district || legacy?.district || ""),
    number: String(initial?.number || legacy?.number || ""),
    complement: String(initial?.complement ?? ""),
    maritalStatus: String(initial?.maritalStatus ?? ""), spouseName: String(initial?.spouseName ?? ""),
    spouseCpf: maskCpf(String(initial?.spouseCpf ?? "")), spousePhone: maskPhone(String(initial?.spousePhone ?? "")),
    profession: String(initial?.profession ?? ""), workplace: String(initial?.workplace ?? ""),
    workHours: String(initial?.workHours ?? ""),
    guardianActive: Boolean(initial?.guardianActive ?? false),
    guardianName: String(initial?.guardianName ?? ""), guardianBirthDate: typeof initial?.guardianBirthDate === "string" ? initial.guardianBirthDate.slice(0, 10) : "",
    guardianRelation: String(initial?.guardianRelation ?? ""), guardianCpf: maskCpf(String(initial?.guardianCpf ?? "")),
    guardianPhone: maskPhone(String(initial?.guardianPhone ?? "")), guardianEmail: String(initial?.guardianEmail ?? ""),
    guardianCep: maskCep(String(initial?.guardianCep ?? "")), guardianState: String(initial?.guardianState ?? "MG"),
    guardianCity: String(initial?.guardianCity ?? ""), guardianDistrict: String(initial?.guardianDistrict ?? ""),
    guardianStreet: String(initial?.guardianStreet ?? ""), guardianNumber: String(initial?.guardianNumber ?? ""),
    guardianComplement: String(initial?.guardianComplement ?? ""),
  });

  const set = (k: string, v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));
  /** Telefone brasileiro ganha (00) 00000-0000 enquanto digita; outro país, texto livre. */
  const setPhone = (k: string, countryKey: string, v: string) =>
    set(k, String(form[countryKey]).startsWith("+55") ? maskPhone(v) : v);
  const setCountry = (countryKey: string, phoneKey: string, v: string) =>
    setForm((f) => ({ ...f, [countryKey]: v, [phoneKey]: v.startsWith("+55") ? maskPhone(String(f[phoneKey])) : f[phoneKey] }));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);

  async function buscarCep(k: AddressKeys) {
    const cep = String(form[k.cep]).replace(/\D/g, "");
    if (cep.length !== 8) { toast("Informe um CEP válido com 8 dígitos.", "err"); return; }
    setCepLoading(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.erro) { toast("CEP não encontrado. Confira e tente de novo.", "err"); return; }
      setForm((f) => ({
        ...f,
        [k.street]: j.logradouro || f[k.street],
        [k.district]: j.bairro || f[k.district],
        [k.city]: j.localidade || f[k.city],
        [k.uf]: j.uf || f[k.uf],
      }));
      toast("Endereço preenchido pelo CEP.");
    } catch {
      toast("Falha de conexão ao buscar o CEP. Preencha o endereço manualmente.", "err");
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
    if (tabIdx === 2) return form.guardianActive ? [["guardianName", "Nome Completo do responsável"], ["guardianBirthDate", "Data de Nascimento do responsável"], ["guardianRelation", "Relação com o Paciente"], ["guardianCpf", "CPF do responsável"], ["guardianPhone", "Telefone do responsável"], ["guardianEmail", "E-mail do responsável"], ["guardianCep", "CEP do responsável"], ["guardianState", "UF do responsável"], ["guardianCity", "Cidade do responsável"], ["guardianDistrict", "Bairro do responsável"], ["guardianStreet", "Endereço do responsável"], ["guardianNumber", "Número do responsável"]] : [];
    return [];
  }

  function validate(tabIdx: number): boolean {
    const missing = required(tabIdx).filter(([k]) => String(form[k] ?? "").trim() === "");
    if (missing.length) { toast(`Preencha os campos obrigatórios: ${missing.map(([, l]) => l).join(", ")}.`, "err"); return false; }
    // Pontuado pela metade não salva: CPF/telefone/CEP precisam estar completos.
    const filled = (k: string) => String(form[k] ?? "").trim() !== "";
    const brPhone = (k: string, countryKey: string) =>
      !filled(k) || !String(form[countryKey]).startsWith("+55") || isCompletePhone(String(form[k]));
    const checks: [boolean, string][] =
      tabIdx === 0 ? [
        [!form.informCpf || isCompleteCpfCnpj(String(form.cpf)), "Confira o CPF: complete como em 000.000.000-00."],
        [form.docType !== "CPF" || !filled("document") || isCompleteCpf(String(form.document)), "Confira o Documento: complete o CPF como em 000.000.000-00."],
        [brPhone("phone1", "countryCode1"), "Confira o Telefone 1: complete como em (00) 00000-0000."],
        [brPhone("phone2", "countryCode2"), "Confira o Telefone 2: complete como em (00) 00000-0000."],
        [!filled("cep") || isCompleteCep(String(form.cep)), "Confira o CEP: complete como em 00000-000."],
      ] : tabIdx === 1 ? [
        [!filled("spouseCpf") || isCompleteCpf(String(form.spouseCpf)), "Confira o CPF do cônjuge: complete como em 000.000.000-00."],
        [!filled("spousePhone") || isCompletePhone(String(form.spousePhone)), "Confira o telefone do cônjuge: complete como em (00) 00000-0000."],
      ] : form.guardianActive ? [
        [isCompleteCpf(String(form.guardianCpf)), "Confira o CPF do responsável: complete como em 000.000.000-00."],
        [isCompletePhone(String(form.guardianPhone)), "Confira o telefone do responsável: complete como em (00) 00000-0000."],
        [isCompleteCep(String(form.guardianCep)), "Confira o CEP do responsável: complete como em 00000-000."],
      ] : [];
    const bad = checks.find(([ok]) => !ok);
    if (bad) { toast(bad[1], "err"); return false; }
    return true;
  }

  function next() { if (validate(tab)) setTab(tab + 1); }

  async function save() {
    for (const t of [0, 1, 2]) if (!validate(t)) { setTab(t); return; }
    setSaving(true);
    const payload: Record<string, unknown> = {
      name: `${form.firstName} ${form.lastName}`.trim(),
      lastName: form.lastName, nationality: form.nationality, informCpf: form.informCpf,
      cpfCnpj: form.cpf, docCountry: form.docCountry, docType: form.docType, document: form.document,
      birthDate: form.birthDate ? `${form.birthDate}T00:00:00.000Z` : undefined,
      gender: form.gender, children: form.children, motherName: form.motherName, fatherName: form.fatherName,
      referralType: form.referralType, referredBy: form.referredBy, paymentDay: form.paymentDay, worksWith: form.worksWith,
      countryCode1: form.countryCode1, phone: form.phone1, countryCode2: form.countryCode2, phone2: form.phone2,
      informEmail: form.informEmail, email: String(form.email).trim().toLowerCase(),
      // Endereço em campos separados: address guarda só o logradouro.
      address: form.address, cep: form.cep, uf: form.uf, district: form.district,
      number: form.number, complement: form.complement,
      city: form.city, agreement: initial?.agreement ?? undefined, origin: form.referralType,
      maritalStatus: form.maritalStatus, spouseName: form.spouseName, spouseCpf: form.spouseCpf, spousePhone: form.spousePhone,
      profession: form.profession, workplace: form.workplace, workHours: form.workHours,
      guardianActive: form.guardianActive, guardianName: form.guardianName,
      guardianBirthDate: form.guardianBirthDate ? `${form.guardianBirthDate}T00:00:00.000Z` : undefined,
      guardianRelation: form.guardianRelation, guardianCpf: form.guardianCpf, guardianPhone: form.guardianPhone,
      guardianEmail: String(form.guardianEmail).trim().toLowerCase(), guardianCep: form.guardianCep, guardianState: form.guardianState,
      guardianCity: form.guardianCity, guardianDistrict: form.guardianDistrict, guardianStreet: form.guardianStreet,
      guardianNumber: form.guardianNumber, guardianComplement: form.guardianComplement,
    };
    const url = editing ? `/api/crud/clients?id=${initial!.id}` : "/api/crud/clients";
    try {
      const r = await fetch(url, { method: editing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (r.ok) { onSaved(); return; }
      const j = await r.json().catch(() => ({}));
      toast(j.error || "Não foi possível salvar o cliente. Verifique os dados e tente novamente.", "err");
    } catch {
      // Sem isto, uma falha de conexão deixava o botão travado em "Salvando...".
      toast("Falha de conexão ao salvar o cliente. Ele não foi salvo — tente novamente.", "err");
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
        toast(j.error || "Não foi possível excluir o cliente. Ele continua cadastrado — tente novamente.", "err");
        return;
      }
    } catch {
      setConfirmDelete(false);
      toast("Falha de conexão ao excluir o cliente. Ele continua cadastrado — tente novamente.", "err");
      return;
    }
    setConfirmDelete(false);
    onSaved();
  }

  /** Oito células iguais em duas colunas: nenhuma linha sobra pela metade. */
  function addressFields(k: AddressKeys, req: boolean, cepRequired: boolean) {
    const text = (key: string, label: string, required: boolean, props?: React.InputHTMLAttributes<HTMLInputElement>) => (
      <Field label={label} required={required}><input className={INPUT} value={String(form[key])} onChange={(e) => set(key, key === k.cep ? maskCep(e.target.value) : e.target.value)} {...props} /></Field>
    );
    return (
      <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
        {text(k.cep, "CEP", cepRequired, { placeholder: "00000-000", inputMode: "numeric", autoComplete: "postal-code", className: `${INPUT} tabular-nums` })}
        <button type="button" disabled={cepLoading} className="btn-soft !min-h-[52px]" onClick={() => buscarCep(k)}><Search size={16} aria-hidden="true" />{cepLoading ? "Buscando..." : "Preencher pelo CEP"}</button>
        <Field label="UF" required={req}>
          <SelectBusca className={SELECT} value={String(form[k.uf])} onChange={(e) => set(k.uf, e.target.value)}>
            {UFS.map((o) => <option key={o}>{o}</option>)}
          </SelectBusca>
        </Field>
        {text(k.city, "Cidade", req, { autoComplete: "address-level2" })}
        {text(k.street, "Endereço", req, { autoComplete: "address-line1" })}
        {text(k.district, "Bairro", req)}
        {text(k.number, "Número", req, { inputMode: "numeric", placeholder: "100 ou S/N" })}
        {text(k.complement, "Complemento", false)}
      </div>
    );
  }

  const tabs = ["Dados Pessoais", "Dados Complementares", "Dados Responsável"];

  return (
    <Drawer
      title={editing ? "Editar Cliente" : "Novo Cliente"}
      subtitle={editing ? "Altere os dados do cliente." : "Preencha os dados do novo cliente."}
      onClose={onClose}
      size="xwide"
      footer={
        <div className="flex justify-end gap-2 flex-wrap">
          {editing && tab === 2 && <button onClick={() => setConfirmDelete(true)} className="btn-danger"><Trash2 size={16} aria-hidden="true" />Excluir</button>}
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          {tab > 0 && <button onClick={() => setTab(tab - 1)} className="btn-ghost">Voltar</button>}
          {tab < 2
            ? <button onClick={next} className="btn-primary">Avançar <ArrowRight size={16} aria-hidden="true" /></button>
            : <button onClick={save} disabled={saving} className="btn-primary"><Check size={16} aria-hidden="true" />{saving ? "Salvando..." : editing ? "Salvar" : "Cadastrar"}</button>}
        </div>
      }
    >
      <div ref={tabsRef} className="tab-group flex-wrap mb-2">
        {tabs.map((t, i) => (
          <button key={t} onClick={() => { if (i < tab || validate(tab)) setTab(i); }}
            className={`tab-pill ${tab === i ? "active" : ""}`}>
            {t}
          </button>
        ))}
      </div>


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
                <SelectBusca className={SELECT} value={String(form.nationality)} onChange={(e) => set("nationality", e.target.value)}>
                  {["Brasil", "Portugal", "Argentina", "Paraguai", "Uruguai", "Bolívia", "Chile", "Colômbia", "Venezuela", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                <Toggle label="Informar CPF?" value={Boolean(form.informCpf)} onChange={(v) => set("informCpf", v)} />
                <Field label="CPF" required={Boolean(form.informCpf)}><input className={`${INPUT} tabular-nums`} inputMode="numeric" value={String(form.cpf)} onChange={(e) => set("cpf", maskCpfCnpj(e.target.value))} placeholder="000.000.000-00" /></Field>
              </div>
              <Field label="País do documento">
                <SelectBusca className={SELECT} value={String(form.docCountry)} onChange={(e) => set("docCountry", e.target.value)}>
                  {["Brasil", "Portugal", "Argentina", "Paraguai", "Uruguai", "Bolívia", "Chile", "Colômbia", "Venezuela", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <div className="grid grid-cols-2 gap-x-6 gap-y-6">
                <Field label="Tipo de documento">
                  <SelectBusca className={SELECT} value={String(form.docType)} onChange={(e) => setForm((f) => ({ ...f, docType: e.target.value, document: e.target.value === "CPF" ? maskCpf(String(f.document)) : e.target.value === "CNH" ? onlyDigits(String(f.document)).slice(0, 11) : f.document }))}>
                    {["CPF", "RG", "CNH", "Passaporte", "RNE", "Outro"].map((o) => <option key={o}>{o}</option>)}
                  </SelectBusca>
                </Field>
                <Field label="Documento"><input className={`${INPUT} tabular-nums`} inputMode={form.docType === "CPF" || form.docType === "CNH" ? "numeric" : undefined} value={String(form.document)} onChange={(e) => set("document", form.docType === "CPF" ? maskCpf(e.target.value) : form.docType === "CNH" ? onlyDigits(e.target.value).slice(0, 11) : e.target.value.toUpperCase())} placeholder={form.docType === "CPF" ? "000.000.000-00" : undefined} /></Field>
              </div>
            </div>
            <SectionTitle>Informações pessoais</SectionTitle>
            <div className="grid md:grid-cols-3 gap-x-6 gap-y-6">
              <Field label="Data de Nascimento" required><DateInput className={INPUT} value={String(form.birthDate)} onChange={(v) => set("birthDate", v)} /></Field>
              <Field label="Sexo" required>
                <SelectBusca className={SELECT} value={String(form.gender)} onChange={(e) => set("gender", e.target.value)}>
                  <option value="">Selecione</option>{["Feminino", "Masculino", "Outro"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="Filhos">
                <SelectBusca className={SELECT} value={String(form.children)} onChange={(e) => set("children", e.target.value)}>
                  <option value="">Selecione</option>{["Não", "Sim", "Não informado"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
            </div>
            <SectionTitle>Referência familiar</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Nome da Mãe"><input className={INPUT} value={String(form.motherName)} onChange={(e) => set("motherName", e.target.value)} /></Field>
              <Field label="Nome do Pai"><input className={INPUT} value={String(form.fatherName)} onChange={(e) => set("fatherName", e.target.value)} /></Field>
              <Field label="Tipo de Indicação">
                <SelectBusca className={SELECT} value={String(form.referralType)} onChange={(e) => set("referralType", e.target.value)}>
                  {["Normal", "Indicação", "Google", "Instagram", "Facebook", "Panfletagem", "Parceria", "Projeto Escola", "Site", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="Quem Indicou"><input className={INPUT} value={String(form.referredBy)} disabled /></Field>
              <Field label="Dia do Pagamento">
                <SelectBusca className={SELECT} value={String(form.paymentDay)} onChange={(e) => set("paymentDay", e.target.value)}>
                  <option value="">Selecione</option>{["1", "5", "10", "15", "20", "25", "30"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="Trabalha com">
                <SelectBusca className={SELECT} value={String(form.worksWith)} onChange={(e) => set("worksWith", e.target.value)}>
                  <option value="">Selecione</option>{["CLT", "Autônomo", "Empresário", "Servidor Público", "Aposentado", "Estudante", "Outros"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
            </div>
            <SectionTitle>Contato</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Código do país" required>
                <SelectBusca className={SELECT} value={String(form.countryCode1)} onChange={(e) => setCountry("countryCode1", "phone1", e.target.value)}>
                  {["+55 Brasil", "+1 EUA", "+351 Portugal", "+54 Argentina", "+595 Paraguai"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="Telefone 1" required><input className={`${INPUT} tabular-nums`} type="tel" inputMode="tel" autoComplete="tel" value={String(form.phone1)} onChange={(e) => setPhone("phone1", "countryCode1", e.target.value)} placeholder="(00) 00000-0000" /></Field>
              <Field label="Código do país">
                <SelectBusca className={SELECT} value={String(form.countryCode2)} onChange={(e) => setCountry("countryCode2", "phone2", e.target.value)}>
                  {["+55 Brasil", "+1 EUA", "+351 Portugal", "+54 Argentina", "+595 Paraguai"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="Telefone 2"><input className={`${INPUT} tabular-nums`} type="tel" inputMode="tel" autoComplete="tel" value={String(form.phone2)} onChange={(e) => setPhone("phone2", "countryCode2", e.target.value)} placeholder="(00) 00000-0000" /></Field>
              <div className="md:col-span-2 grid md:grid-cols-2 gap-x-6 gap-y-6">
                <Toggle label="Informar e-mail?" value={Boolean(form.informEmail)} onChange={(v) => set("informEmail", v)} />
                <Field label="E-mail" required={Boolean(form.informEmail)}><input type="email" inputMode="email" autoComplete="email" className={INPUT} value={String(form.email)} onChange={(e) => set("email", e.target.value)} placeholder="nome@email.com" /></Field>
              </div>
            </div>
            <SectionTitle>Endereço</SectionTitle>
            {addressFields(PATIENT_ADDRESS, true, false)}
          </div>)}

          {tab === 1 && (<div>
            <SectionTitle>Cônjuge</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Estado Civil">
                <SelectBusca className={SELECT} value={String(form.maritalStatus)} onChange={(e) => set("maritalStatus", e.target.value)}>
                  <option value="">Selecione</option>{["Solteiro(a)", "Casado(a)", "União Estável", "Divorciado(a)", "Viúvo(a)"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="Nome"><input className={INPUT} value={String(form.spouseName)} onChange={(e) => set("spouseName", e.target.value)} /></Field>
              <Field label="CPF"><input className={`${INPUT} tabular-nums`} inputMode="numeric" value={String(form.spouseCpf)} onChange={(e) => set("spouseCpf", maskCpf(e.target.value))} placeholder="000.000.000-00" /></Field>
              <Field label="Telefone"><input className={`${INPUT} tabular-nums`} type="tel" inputMode="tel" value={String(form.spousePhone)} onChange={(e) => set("spousePhone", maskPhone(e.target.value))} placeholder="(00) 00000-0000" /></Field>
            </div>
            <SectionTitle>Outras Informações do Cliente</SectionTitle>
            <div className="grid md:grid-cols-3 gap-x-6 gap-y-6">
              <Field label="Profissão"><input className={INPUT} value={String(form.profession)} onChange={(e) => set("profession", e.target.value)} /></Field>
              <Field label="Local de Trabalho"><input className={INPUT} value={String(form.workplace)} onChange={(e) => set("workplace", e.target.value)} /></Field>
              <Field label="Horário de Trabalho"><input className={`${INPUT} tabular-nums`} value={String(form.workHours)} onChange={(e) => set("workHours", e.target.value)} placeholder="08:00 às 18:00" /></Field>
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
          </div>)}

          {tab === 2 && (<div>
            {!form.guardianActive && <p className="text-slate-500 text-sm mt-2">Responsável desligado: esta aba é opcional e pode ficar em branco. Ligue o botão abaixo só se o paciente tiver um responsável.</p>}
            <div className="mt-4"><Toggle label="Responsável" value={Boolean(form.guardianActive)} onChange={(v) => set("guardianActive", v)} /></div>
            <SectionTitle>Dados Responsável</SectionTitle>
            <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
              <Field label="Nome Completo" required={Boolean(form.guardianActive)}><input className={INPUT} value={String(form.guardianName)} onChange={(e) => set("guardianName", e.target.value)} /></Field>
              <Field label="Data de Nascimento" required={Boolean(form.guardianActive)}><DateInput className={INPUT} value={String(form.guardianBirthDate)} onChange={(v) => set("guardianBirthDate", v)} /></Field>
              <Field label="Relação com o Paciente" required={Boolean(form.guardianActive)}>
                <SelectBusca className={SELECT} value={String(form.guardianRelation)} onChange={(e) => set("guardianRelation", e.target.value)}>
                  <option value="">Selecione</option>{["Pai", "Mãe", "Responsável Legal", "Cônjuge", "Outro"].map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </Field>
              <Field label="CPF" required={Boolean(form.guardianActive)}><input className={`${INPUT} tabular-nums`} inputMode="numeric" value={String(form.guardianCpf)} onChange={(e) => set("guardianCpf", maskCpf(e.target.value))} placeholder="000.000.000-00" /></Field>
              <Field label="Telefone" required={Boolean(form.guardianActive)}><input className={`${INPUT} tabular-nums`} type="tel" inputMode="tel" value={String(form.guardianPhone)} onChange={(e) => set("guardianPhone", maskPhone(e.target.value))} placeholder="(00) 00000-0000" /></Field>
              <Field label="E-mail" required={Boolean(form.guardianActive)}><input type="email" inputMode="email" autoComplete="email" className={INPUT} value={String(form.guardianEmail)} onChange={(e) => set("guardianEmail", e.target.value)} placeholder="nome@email.com" /></Field>
            </div>
            <SectionTitle>Endereço do Responsável</SectionTitle>
            {addressFields(GUARDIAN_ADDRESS, Boolean(form.guardianActive), Boolean(form.guardianActive))}
            <SectionTitle>Outras Informações de Cadastro</SectionTitle>
            {editing ? (
              <>
                <p className="text-sm text-slate-500">Cadastrado em: {fmtDate(String(initial?.createdAt ?? "")) || "—"}</p>
                <p className="text-sm text-slate-500 mt-1">Última alteração: {fmtDate(String(initial?.updatedAt ?? "")) || "—"}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">Cadastro novo, ainda não salvo. Registrado por {userName} ao salvar.</p>
            )}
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
