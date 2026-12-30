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
import { isCompletePhone, maskPhone } from "@/lib/masks";

const BLOCKS = ["Cadastrar Leads Redes Sociais", "Cadastrar Leads Comércio"];
const ORIGENS = ["3S", "Facebook", "Google", "Indicação (Cap. Interna)", "Instagram", "Panfletagem", "Parceria (Urna)", "Projeto empresa (Convênio)", "Projeto Escola", "Site", "W3V"];
const TRATAMENTOS = ["Selecione", "Clínica Geral", "Implantodontia", "Ortodontia", "Prótese"];

function LeadForm({ onClose }: { onClose: () => void }) {
  const [qtd, setQtd] = useState(1);
  const [tratamento, setTratamento] = useState("Selecione");
  const [origem, setOrigem] = useState("3S");
  const [campanha, setCampanha] = useState("");
  // Filial = id da unidade; lista vem do banco (unidade nova aparece sozinha).
  const [filiais, setFiliais] = useState<{ id: string; name: string }[]>([]);
  const [filial, setFilial] = useState("");
  useEffect(() => {
    fetch("/api/crud/units?take=500").then((r) => r.json()).then((j) => {
      const units = ((j.rows || []) as { id: string; name: string }[]).sort((a, b) => a.name.localeCompare(b.name));
      setFiliais(units);
      setFilial((f) => f || units[0]?.id || "");
    }).catch(() => { /* sem lista: o lead vai para a unidade da sessão */ });
  }, []);
  const [patients, setPatients] = useState([{ name: "", phone: "", phone2: "" }]);
  const [saving, setSaving] = useState(false);

  function setQtdN(n: number) {
    setQtd(n);
    setPatients((ps) => {
      const next = [...ps];
      while (next.length < n) next.push({ name: "", phone: "", phone2: "" });
      return next.slice(0, n);
    });
  }
  function setPatient(i: number, k: "name" | "phone" | "phone2", v: string) {
    setPatients((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  }


  async function enviar() {
    const valid = patients.filter((p) => p.name.trim());
    if (valid.length === 0) { toast("Informe ao menos o nome de um paciente.", "err"); return; }
    const badPhone = valid.find((p) => (p.phone.trim() && !isCompletePhone(p.phone)) || (p.phone2.trim() && !isCompletePhone(p.phone2)));
    if (badPhone) { toast(`Confira o telefone de ${badPhone.name}: complete como em (00) 00000-0000.`, "err"); return; }
    setSaving(true);
    let saved = 0;
    const filialUnitId = filial || undefined;
    const filialName = filiais.find((f) => f.id === filial)?.name ?? "";
    try {
      for (const p of valid) {
        const r = await fetch("/api/crud/leads", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: p.name, phone: p.phone, origin: origem, interest: tratamento === "Selecione" ? "" : tratamento, status: "Novo", unitId: filialUnitId, notes: `Campanha: ${campanha} | Filial: ${filialName} | Tel2: ${p.phone2}` }),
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
            <Send size={16} />{saving ? "Enviando..." : "Enviar"}
          </button>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }
    >
        <div className="flex gap-4 flex-wrap items-end mt-5">
          <label className="field-label">QTD Telefones:
            <SelectBusca className="input-box !w-24 mt-1 block" value={qtd} onChange={(e) => setQtdN(Number(e.target.value))}>
              {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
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
                <SelectBusca className="input-box mt-1.5" value={origem} onChange={(e) => setOrigem(e.target.value)}>
                  {ORIGENS.map((o) => <option key={o}>{o}</option>)}
                </SelectBusca>
              </label>
              <label className="field-label">Campanha:
                <input className="input-box mt-1.5" value={campanha} onChange={(e) => setCampanha(e.target.value)} />
              </label>
              <label className="field-label">Tipo Tratamento:
                <SelectBusca className="input-box mt-1.5" value={tratamento} onChange={(e) => setTratamento(e.target.value)}>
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
          {qtd > 10 && <p className="text-xs text-slate-500">Exibindo 10 de {qtd} telefones.</p>}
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
  const [sub, setSub] = usePageParam("sub", CAPTACAO_BLOCKS);
  const searchParams = useSearchParams();
  // Subaba da sidebar ou ação rápida (?novo=1) abre o formulário direto.
  useEffect(() => { if (sub || searchParams.get("novo") === "1") setOpen(true); }, [sub, searchParams]);
  return (
    <div>
      <SectionHeader title="Captação" icon={<ModuleIcon slug="captacao" size={20} />} />
      <BlockHub blocks={BLOCKS} onSelect={() => setOpen(true)} />
      <VoltarButton />
      {open && <LeadForm onClose={() => { setOpen(false); if (sub) setSub(null); }} />}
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
