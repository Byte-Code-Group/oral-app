"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { Send, X } from "lucide-react";
import { ModuleIcon } from "@/components/icons";
import { CAPTACAO_BLOCKS } from "@/lib/modules";
import { usePageParam } from "@/lib/usePageParam";
import SectionHeader from "@/components/SectionHeader";
import VoltarButton from "@/components/VoltarButton";
import BlockHub from "@/components/BlockHub";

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
  const [msg, setMsg] = useState("");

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
    if (valid.length === 0) { setMsg("Informe ao menos o nome de um paciente."); return; }
    setSaving(true);
    try {
      for (const p of valid) {
        const r = await fetch("/api/crud/leads", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: p.name, phone: p.phone, origin: origem, interest: tratamento === "Selecione" ? "" : tratamento, status: "Novo", notes: `Campanha: ${campanha} | Filial: ${filial} | Tel2: ${p.phone2}` }),
        });
        if (!r.ok) throw new Error("lead");
      }
      setMsg(`${valid.length} lead(s) cadastrado(s) com sucesso.`);
      setTimeout(onClose, 1200);
    } catch { setMsg("Não foi possível salvar. Tente novamente."); }
    setSaving(false);
  }

  return (
    <div className="card p-5 sm:p-6 relative animate-fade-up">
      <button onClick={onClose} aria-label="Fechar" title="Fechar" className="btn-icon absolute top-4 right-5"><X size={20} /></button>
      <h2 className="text-xl text-slate-900 font-semibold">Cadastro Leads</h2>
        <div className="flex gap-4 flex-wrap items-end mt-5">
          <label className="text-xs font-bold">QTD Telefones:
            <select className="input-box !w-24 mt-1" value={qtd} onChange={(e) => setQtdN(Number(e.target.value))}>
              {Array.from({ length: 100 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold">Tipo Tratamento:
            <select className="input-box !w-56 mt-1" value={tratamento} onChange={(e) => setTratamento(e.target.value)}>
              {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
        </div>
        <div className="mt-6 space-y-5">
          {patients.slice(0, 10).map((p, i) => (
            <div key={i} className="grid md:grid-cols-6 gap-3 items-end">
              <label className="text-xs font-bold md:col-span-1">Nome Paciente {i + 1}:
                <input className="input-box mt-1" value={p.name} onChange={(e) => setPatient(i, "name", e.target.value)} />
              </label>
              <label className="text-xs font-bold">Origem:
                <select className="input-box mt-1" value={origem} onChange={(e) => setOrigem(e.target.value)}>
                  {ORIGENS.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold">Campanha:
                <input className="input-box mt-1" value={campanha} onChange={(e) => setCampanha(e.target.value)} />
              </label>
              <label className="text-xs font-bold">Tipo Tratamento:
                <select className="input-box mt-1" value={tratamento} onChange={(e) => setTratamento(e.target.value)}>
                  {TRATAMENTOS.map((t) => <option key={t}>{t}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold">Telefone:
                <input className="input-box mt-1" value={p.phone} onChange={(e) => setPatient(i, "phone", e.target.value)} />
              </label>
              <label className="text-xs font-bold">Telefone 2:
                <input className="input-box mt-1" value={p.phone2} onChange={(e) => setPatient(i, "phone2", e.target.value)} />
              </label>
            </div>
          ))}
          {qtd > 10 && <p className="text-xs text-slate-500">Exibindo 10 de {qtd} telefones.</p>}
          <label className="text-xs font-bold block">Filial:
            <select className="input-box !w-64 mt-1" value={filial} onChange={(e) => setFilial(e.target.value)}>
              {FILIAIS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
        {msg && <p className="text-sm text-blue-600 mt-4">{msg}</p>}
      <div className="mt-6 flex gap-2">
        <button onClick={enviar} disabled={saving} className="btn-primary inline-flex items-center gap-2 disabled:opacity-60">
          <Send size={16} />{saving ? "Enviando..." : "Enviar"}
        </button>
        <button onClick={onClose} className="btn-ghost">Cancelar</button>
      </div>
    </div>
  );
}

function CaptacaoPage() {
  const [open, setOpen] = useState(false);
  const [sub] = usePageParam("sub", CAPTACAO_BLOCKS);
  // Subaba da sidebar abre o formulário de lead direto.
  useEffect(() => { if (sub) setOpen(true); }, [sub]);
  return (
    <div>
      <SectionHeader title="Captação" icon={<ModuleIcon slug="captacao" size={20} />} />
      {open ? (
        <LeadForm onClose={() => setOpen(false)} />
      ) : (
        <>
          <BlockHub blocks={BLOCKS} onSelect={() => setOpen(true)} />
          <VoltarButton />
        </>
      )}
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
