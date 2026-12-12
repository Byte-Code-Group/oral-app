"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { Check, Send } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { ModuleIcon } from "@/components/icons";
import { CAPTACAO_BLOCKS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";
import Drawer from "@/components/Drawer";

const BLOCKS = ["Cadastrar Leads Redes Sociais", "Cadastrar Leads Comércio"];
const ORIGENS = ["3S", "Facebook", "Google", "Indicação (Cap. Interna)", "Instagram", "Panfletagem", "Parceria (Urna)", "Projeto empresa (Convênio)", "Projeto Escola", "Site", "W3V"];
const TRATAMENTOS = ["Selecione", "Clínica Geral", "Implantodontia", "Ortodontia", "Prótese"];
const FILIAIS = ["OralDents - Arcos", "OralDents - Bambui", "OralDents - Formiga", "OralDents - Piumhi"];

function LeadForm({ onClose }: { onClose: () => void }) {
  const [qtd, setQtd] = useState(1);
  const [tratamento, setTratamento] = useState("Selecione");
  const [origem, setOrigem] = useState("3S");
  const [campanha, setCampanha] = useState("");
  const [filial, setFilial] = useState("OralDents - Arcos");
  const [patients, setPatients] = useState([{ name: "", phone: "", phone2: "" }]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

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

  async function unitIdForFilial(): Promise<string | undefined> {
    try {
      const r = await fetch("/api/crud/units?take=50");
      const j = await r.json().catch(() => ({}));
      const units = (j.rows || []) as { id: string; name: string }[];
      return units.find((u) => u.name === filial)?.id;
    } catch { return undefined; }
  }

  async function enviar() {
    const valid = patients.filter((p) => p.name.trim());
    if (valid.length === 0) { setMsg({ kind: "error", text: "Informe ao menos o nome de um paciente." }); return; }
    setSaving(true);
    setMsg(null);
    let saved = 0;
    const filialUnitId = await unitIdForFilial();
    try {
      for (const p of valid) {
        const r = await fetch("/api/crud/leads", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: p.name, phone: p.phone, origin: origem, interest: tratamento === "Selecione" ? "" : tratamento, status: "Novo", unitId: filialUnitId, notes: `Campanha: ${campanha} | Filial: ${filial} | Tel2: ${p.phone2}` }),
        });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          throw new Error(j.error || "Não foi possível salvar. Tente novamente.");
        }
        saved++;
      }
      setMsg({ kind: "ok", text: `${saved} ${saved === 1 ? "lead cadastrado" : "leads cadastrados"} com sucesso.` });
      setTimeout(onClose, 1200);
    } catch (e) {
      const detail = e instanceof Error && e.message ? e.message : "Não foi possível salvar. Tente novamente.";
      setMsg({ kind: "error", text: saved > 0 ? `${saved} ${saved === 1 ? "lead foi salvo" : "leads foram salvos"}, mas o restante falhou: ${detail}` : detail });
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
          <button onClick={enviar} disabled={saving} className="btn-primary flex-1 inline-flex items-center justify-center gap-2 disabled:opacity-60">
            <Send size={16} />{saving ? "Enviando..." : "Enviar"}
          </button>
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }
    >
        <div className="flex gap-4 flex-wrap items-end mt-5">
          <label className="text-xs font-bold block">QTD Telefones:
            <select className="input-box !w-24 mt-1 block" value={qtd} onChange={(e) => setQtdN(Number(e.target.value))}>
              {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold block">Tipo Tratamento:
            <select className="input-box !w-56 mt-1 block" value={tratamento} onChange={(e) => setTratamento(e.target.value)}>
              {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-6 space-y-5">
          {patients.slice(0, 10).map((p, i) => (
            <div key={i} className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 items-end border border-slate-100 rounded-2xl p-4">
              <label className="text-xs font-bold block">Nome Paciente {i + 1}:
                <input className="input-box mt-1" value={p.name} onChange={(e) => setPatient(i, "name", e.target.value)} />
              </label>
              <label className="text-xs font-bold block">Origem:
                <select className="input-box mt-1" value={origem} onChange={(e) => setOrigem(e.target.value)}>
                  {ORIGENS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold block">Campanha:
                <input className="input-box mt-1" value={campanha} onChange={(e) => setCampanha(e.target.value)} />
              </label>
              <label className="text-xs font-bold block">Tipo Tratamento:
                <select className="input-box mt-1" value={tratamento} onChange={(e) => setTratamento(e.target.value)}>
                  {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold block">Telefone:
                <input className="input-box mt-1" value={p.phone} onChange={(e) => setPatient(i, "phone", e.target.value)} />
              </label>
              <label className="text-xs font-bold block">Telefone 2:
                <input className="input-box mt-1" value={p.phone2} onChange={(e) => setPatient(i, "phone2", e.target.value)} />
              </label>
            </div>
          ))}
          {qtd > 10 && <p className="text-xs text-slate-500">Exibindo 10 de {qtd} telefones.</p>}
          <label className="text-xs font-bold block">Filial:
            <select className="input-box !w-64 mt-1 block" value={filial} onChange={(e) => setFilial(e.target.value)}>
              {FILIAIS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
        {msg && (
          <p role={msg.kind === "error" ? "alert" : "status"} className={`rounded-xl border text-sm px-3 py-2 mt-4 inline-flex items-center gap-2 ${msg.kind === "error" ? "bg-red-50 border-red-200 text-red-700" : "bg-emerald-50 border-emerald-200 text-emerald-700"}`}>
            {msg.kind === "ok" && <Check size={15} />}{msg.text}
          </p>
        )}
    </Drawer>
  );
}

function CaptacaoPage() {
  const [open, setOpen] = useState(false);
  const [sub] = usePageParam("sub", CAPTACAO_BLOCKS);
  const searchParams = useSearchParams();
  // Subaba da sidebar ou ação rápida (?novo=1) abre o formulário direto.
  useEffect(() => { if (sub || searchParams.get("novo") === "1") setOpen(true); }, [sub, searchParams]);
  return (
    <div>
      <SectionHeader title="Captação" icon={<ModuleIcon slug="captacao" size={20} />} />
      <BlockHub blocks={BLOCKS} onSelect={() => setOpen(true)} />
      <VoltarButton />
      {open && <LeadForm onClose={() => setOpen(false)} />}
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
