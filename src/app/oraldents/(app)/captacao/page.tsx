"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { Send } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { ModuleIcon } from "@/components/icons";
import { CAPTACAO_BLOCKS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import Drawer from "@/components/Drawer";
import { toast } from "@/lib/toast";
import { SelectBusca } from "@/components/SelectBusca";
import { isCompletePhone, maskPhone, onlyDigits } from "@/lib/masks";
import DateInput from "@/components/DateInput";
import { LEAD_ORIGENS, LEAD_TRATAMENTOS } from "@/lib/options";

const BLOCKS = ["Cadastrar Leads Redes Sociais", "Cadastrar Leads Comércio"];
const ORIGENS = LEAD_ORIGENS;
const TRATAMENTOS = ["Selecione", ...LEAD_TRATAMENTOS];

function LeadForm({ bloco, onClose }: { bloco?: string | null; onClose: () => void }) {
  // O bloco escolhido define a origem padrão: redes sociais x comércio.
  const origemPadrao = bloco === "Cadastrar Leads Comércio" ? "Panfletagem" : "Instagram";
  const [qtd, setQtd] = useState(1);
  const [tratamento, setTratamento] = useState("Selecione");
  const [origem, setOrigem] = useState(origemPadrao);
  const [campanha, setCampanha] = useState("");
  // Filial = id da unidade; lista vem do banco (unidade nova aparece sozinha).
  const [filiais, setFiliais] = useState<{ id: string; name: string }[]>([]);
  const [filial, setFilial] = useState("");
  useEffect(() => {
    // Filial padrão é a unidade da sessão, não a primeira da lista.
    Promise.all([
      fetch("/api/crud/units?take=500").then((r) => r.json()),
      fetch("/api/auth/unit").then((r) => r.json()).catch(() => ({})),
    ]).then(([j, atual]) => {
      const units = ((j.rows || []) as { id: string; name: string }[]).sort((a, b) => a.name.localeCompare(b.name));
      setFiliais(units);
      setFilial((f) => f || (units.some((u) => u.id === atual.id) ? atual.id : units[0]?.id || ""));
    }).catch(() => { /* sem lista: o lead vai para a unidade da sessão */ });
  }, []);
  const [patients, setPatients] = useState([{ name: "", phone: "", phone2: "", origem: origemPadrao, tratamento: "Selecione" }]);
  const [nextActionAt, setNextActionAt] = useState("");
  const [dupWarning, setDupWarning] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setQtdN(n: number) {
    setQtd(n);
    setPatients((ps) => {
      const next = [...ps];
      while (next.length < n) next.push({ name: "", phone: "", phone2: "", origem, tratamento });
      return next.slice(0, n);
    });
  }
  function setPatient(i: number, k: "name" | "phone" | "phone2" | "origem" | "tratamento", v: string) {
    setDupWarning(null);
    setPatients((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  }


  async function enviar() {
    const valid = patients.filter((p) => p.name.trim());
    if (valid.length === 0) { toast("Informe ao menos o nome de um paciente.", "err"); return; }
    const badPhone = valid.find((p) => (p.phone.trim() && !isCompletePhone(p.phone)) || (p.phone2.trim() && !isCompletePhone(p.phone2)));
    if (badPhone) { toast(`Confira o telefone de ${badPhone.name}: complete como em (00) 00000-0000.`, "err"); return; }
    // Deduplicação por telefone: avisa antes de gravar lead repetido
    // (mesmo telefone já em lead/cliente ou repetido no formulário).
    if (!dupWarning) {
      try {
        const [leadsR, clientsR] = await Promise.all([
          fetch("/api/crud/leads?take=500").then((r) => r.json()).catch(() => ({ rows: [] })),
          fetch("/api/crud/clients?take=500").then((r) => r.json()).catch(() => ({ rows: [] })),
        ]);
        const known = new Map<string, string>();
        for (const l of leadsR.rows || []) if (onlyDigits(String(l.phone ?? "")).length >= 10) known.set(onlyDigits(String(l.phone)).slice(-11), `lead ${l.name}`);
        for (const c of clientsR.rows || []) if (onlyDigits(String(c.phone ?? "")).length >= 10) known.set(onlyDigits(String(c.phone)).slice(-11), `cliente ${c.name}`);
        const seen = new Set<string>();
        const dups: string[] = [];
        for (const p of valid) {
          const digits = onlyDigits(p.phone).slice(-11);
          if (digits.length < 10) continue;
          if (seen.has(digits)) dups.push(`${p.name} (telefone repetido no formulário)`);
          else if (known.has(digits)) dups.push(`${p.name} (telefone já é do ${known.get(digits)})`);
          seen.add(digits);
        }
        if (dups.length) {
          setDupWarning(`Telefone já conhecido: ${dups.join("; ")}. Confira antes de duplicar — clique em Enviar mesmo assim se for intencional.`);
          return;
        }
      } catch { /* sem checagem, o envio segue */ }
    }
    setSaving(true);
    let saved = 0;
    const filialUnitId = filial || undefined;
    const filialName = filiais.find((f) => f.id === filial)?.name ?? "";
    try {
      for (const p of valid) {
        const r = await fetch("/api/crud/leads", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: p.name, phone: p.phone, origin: p.origem, interest: p.tratamento === "Selecione" ? "" : p.tratamento, status: "Novo", unitId: filialUnitId, nextActionAt: nextActionAt || null, notes: `Campanha: ${campanha} | Filial: ${filialName} | Tel2: ${p.phone2}` }),
        });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.error || "Não foi possível salvar. Tente novamente.");
        }
        saved++;
      }
      toast(`${saved} ${saved === 1 ? "lead cadastrado" : "leads cadastrados"} com sucesso.`);
      onClose();
    } catch (e) {
      const detail = e instanceof Error && e.message ? e.message : "Não foi possível salvar. Tente novamente.";
      toast(saved > 0 ? `${saved} ${saved === 1 ? "lead foi salvo" : "leads foram salvos"}, mas o restante falhou: ${detail}` : detail, "err");
    }
    setSaving(false);
  }

  return (
    <Drawer
      title="Cadastro de leads"
      subtitle="Preencha os pacientes captados e envie."
      onClose={onClose}
      size="xwide"
      footer={
        <div className="flex gap-2">
          <button onClick={enviar} disabled={saving} className="btn-primary flex-1">
            <Send size={16} />{saving ? "Enviando..." : dupWarning ? "Enviar mesmo assim" : "Enviar"}
          </button>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }
    >
        <div className="flex gap-4 flex-wrap items-end mt-5">
          <label className="field-label">QTD Telefones:
            <SelectBusca className="input-box !w-24 mt-1 block" value={qtd} onChange={(e) => setQtdN(Number(e.target.value))}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </SelectBusca>
          </label>
          <label className="field-label">Tipo Tratamento:
            <SelectBusca className="input-box !w-56 mt-1 block" value={tratamento} onChange={(e) => setTratamento(e.target.value)}>
              {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}
            </SelectBusca>
          </label>
        </div>
        <div className="mt-6 space-y-5">
          {patients.slice(0, 10).map((p, i) => (
            <div key={i} className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 items-end border border-slate-200/80 rounded-card p-4 bg-slate-50/50">
              <label className="field-label">Nome Paciente {i + 1}:
                <input className="input-box mt-1.5" value={p.name} onChange={(e) => setPatient(i, "name", e.target.value)} />
              </label>
              <label className="field-label">Origem:
                <SelectBusca className="input-box mt-1.5" value={p.origem} onChange={(e) => setPatient(i, "origem", e.target.value)}>
                  {ORIGENS.map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Campanha:
                <input className="input-box mt-1.5" value={campanha} onChange={(e) => setCampanha(e.target.value)} />
              </label>
              <label className="field-label">Tipo Tratamento:
                <SelectBusca className="input-box mt-1.5" value={p.tratamento} onChange={(e) => setPatient(i, "tratamento", e.target.value)}>
                  {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Telefone:
                <input className="input-box mt-1.5 tabular-nums" type="tel" inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={p.phone} onChange={(e) => setPatient(i, "phone", maskPhone(e.target.value))} />
              </label>
              <label className="field-label">Telefone 2:
                <input className="input-box mt-1.5 tabular-nums" type="tel" inputMode="tel" autoComplete="tel" placeholder="(00) 00000-0000" value={p.phone2} onChange={(e) => setPatient(i, "phone2", maskPhone(e.target.value))} />
              </label>
            </div>
          ))}
          
          {dupWarning && <p className="text-sm rounded-control px-3 py-2 bg-amber-50 text-amber-800" role="alert">{dupWarning}</p>}
          <label className="field-label">Próxima ação (retorno)
            <DateInput wrapClassName="mt-1.5 w-48" value={nextActionAt} onChange={setNextActionAt} label="Próxima ação" />
          </label>
          <label className="field-label">Filial:
            <SelectBusca className="input-box !w-64 mt-1 block" value={filial} onChange={(e) => setFilial(e.target.value)}>
              {filiais.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </SelectBusca>
          </label>
        </div>
    </Drawer>
  );
}

function CaptacaoPage() {
  const [open, setOpen] = useState(false);
  const [bloco, setBloco] = useState<string | null>(null);
  const [sub, setSub] = usePageParam("sub", CAPTACAO_BLOCKS);
  const searchParams = useSearchParams();
  // Subaba da sidebar ou ação rápida (?novo=1) abre o formulário direto.
  useEffect(() => { if (sub) setBloco(sub); if (sub || searchParams.get("novo") === "1") setOpen(true); }, [sub, searchParams]);
  return (
    <div>
      <SectionHeader title="Captação" icon={<ModuleIcon slug="captacao" size={20} />} />
      <BlockHub blocks={BLOCKS} onSelect={(b) => { setBloco(b); setOpen(true); }} />
      <VoltarButton />
      {open && <LeadForm bloco={bloco} onClose={() => { setOpen(false); if (sub) setSub(null); }} />}
    </div>
  );
}

/** O <Suspense> é exigido pelo useSearchParams (leitura da URL sem
 *  recarregar a página) usado dentro desta página. */
export default function CaptacaoPageWrapper() {
  return (
    <Suspense>
      <CaptacaoPage />
    </Suspense>
  );
}
