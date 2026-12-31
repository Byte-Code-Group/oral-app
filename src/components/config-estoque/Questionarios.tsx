"use client";
import { useEffect, useState } from "react";
import { Check, ClipboardList, Plus } from "lucide-react";
import Drawer from "@/components/Drawer";
import CrudTable from "@/components/CrudTable";
import { toast } from "@/lib/toast";
import { apiSave, fetchAll, run, str, type Row } from "./api";
import { Field, Note, Pick, rowOptions } from "./ui";

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

/**
 * Modelos com perguntas (Anamnese, Questionários, Triagem): o modelo guarda
 * as perguntas (uma por linha) e o botão Aplicar abre o formulário de
 * respostas para um cliente, gravando o resultado como documento preenchido
 * na ficha (Documentos), amarrado ao modelo.
 *
 * Anamnese vive em documentTemplates (content = perguntas); Questionários e
 * Triagem em evaluations (questions). A tela é a mesma, a gravação muda.
 */
export function QuestionTemplates({ kind }: { kind: "anamnese" | "questionarios" | "triagem" }) {
  const [applying, setApplying] = useState<Row | null>(null);
  const isAnamnese = kind === "anamnese";
  const label = kind === "anamnese" ? "Anamnese" : kind === "triagem" ? "Triagem" : "Questionário";
  return (
    <div>
      <Note>
        Modelos de {label.toLowerCase()} com as perguntas uma por linha. Use o botão{" "}
        <strong>Aplicar</strong> na linha para responder com um cliente: as respostas ficam gravadas
        como documento na ficha dele.
      </Note>
      <CrudTable
        model={isAnamnese ? "documentTemplates" : "evaluations"}
        scopeFilter={kind}
        createLabel={`Novo modelo de ${label.toLowerCase()}`}
        columns={isAnamnese
          ? [{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }]
          : [{ key: "name", label: "Nome" }, { key: "type", label: "Tipo" }]}
        fields={isAnamnese
          ? [
              { key: "name", label: "Nome do modelo" },
              { key: "kind", label: "Tipo", options: ["Anamnese"], allowCustom: true },
              { key: "content", label: "Perguntas (uma por linha)", type: "textarea" },
            ]
          : [
              { key: "name", label: "Nome do modelo" },
              { key: "type", label: "Tipo", options: ["Odonto", "Orto", "Prótese", "Implante", "Geral"], allowCustom: true },
              { key: "description", label: "Descrição", type: "textarea" },
              { key: "questions", label: "Perguntas (uma por linha)", type: "textarea" },
            ]}
        fieldDefaults={isAnamnese ? { kind: "Anamnese" } : { type: "Geral" }}
        extraAction={(row) => (
          <button title={`Aplicar ${label.toLowerCase()}`} aria-label={`Aplicar ${str(row.name)}`} className="btn-icon btn-icon-sm"
            onClick={() => setApplying(row as Row)}>
            <ClipboardList size={15} />
          </button>
        )}
      />
      {applying && (
        <ApplyQuestions tpl={applying} label={label}
          questions={lines(str(isAnamnese ? applying.content : applying.questions))}
          onClose={() => setApplying(null)} />
      )}
    </div>
  );
}

function ApplyQuestions({ tpl, label, questions, onClose }: {
  tpl: Row; label: string; questions: string[]; onClose: () => void;
}) {
  const [clients, setClients] = useState<Row[]>([]);
  const [clientId, setClientId] = useState("");
  const [answers, setAnswers] = useState<string[]>(questions.map(() => ""));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAll("clients").then(setClients).catch(() => toast("Não foi possível carregar os clientes.", "err"));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);
    if (!client) { toast("Selecione o cliente.", "err"); return; }
    if (!questions.length) { toast("Este modelo ainda não tem perguntas. Edite o modelo e cadastre uma por linha.", "err"); return; }
    setSaving(true);
    const content = questions.map((q, i) => `${q}\n${answers[i]?.trim() || "(sem resposta)"}`).join("\n\n");
    const ok = await run(async () => {
      await apiSave("documents", {
        title: `${label} — ${str(tpl.name)} — ${str(client.name)}`,
        kind: label === "Anamnese" ? "Anamnese" : "Questionário",
        content, status: "Ativo", clientId: client.id, templateId: tpl.id,
      });
    }, `${label} de ${str(client.name)} gravada na ficha (Documentos).`);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Drawer title={`Aplicar — ${str(tpl.name)}`} subtitle="Responda com o cliente e salve na ficha dele." onClose={onClose} size="wide"
      footer={
        <div className="flex gap-2">
          <button type="submit" form="aplicar-questionario" disabled={saving} className="btn-primary flex-1">
            <Check size={16} />{saving ? "Salvando..." : "Salvar na ficha"}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="aplicar-questionario" onSubmit={save} className="space-y-4">
        <Field label="Cliente" required>
          <Pick label="Cliente" value={clientId} onChange={setClientId} required
            options={rowOptions(clients, "id", "phone")} placeholder="Buscar cliente..." />
        </Field>
        {questions.length === 0
          ? <p className="text-sm text-slate-500">Este modelo ainda não tem perguntas. Feche, edite o modelo e cadastre uma pergunta por linha.</p>
          : questions.map((q, i) => (
            <Field key={i} label={q}>
              <textarea className="input-box mt-1.5" rows={2} value={answers[i]}
                onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))}
                placeholder="Resposta do cliente" />
            </Field>
          ))}
      </form>
    </Drawer>
  );
}

/**
 * Restrições Terapêuticas e Doenças: lista de referência (nome + orientação)
 * com ação de vincular ao cliente — grava a observação na ficha (notes) e um
 * documento de alerta, para a equipe ver antes de atender.
 */
export function ReferenceList({ kind }: { kind: "restricoes-terapeuticas" | "doencas" }) {
  const [linking, setLinking] = useState<Row | null>(null);
  const label = kind === "doencas" ? "Doença" : "Restrição terapêutica";
  return (
    <div>
      <Note>
        Lista de referência da clínica. O botão <strong>Vincular ao cliente</strong> registra o alerta
        na ficha do cliente (observações + documento), para aparecer antes do atendimento.
      </Note>
      <CrudTable
        model="documentTemplates"
        scopeFilter={kind}
        createLabel={`Nova ${label.toLowerCase()}`}
        columns={[{ key: "name", label: "Nome" }, { key: "kind", label: "Tipo" }]}
        fields={[
          { key: "name", label: "Nome" },
          { key: "kind", label: "Tipo", options: [label], allowCustom: true },
          { key: "content", label: "Orientação / cuidados", type: "textarea" },
        ]}
        fieldDefaults={{ kind: label }}
        extraAction={(row) => (
          <button title="Vincular ao cliente" aria-label={`Vincular ${str(row.name)} a um cliente`} className="btn-icon btn-icon-sm"
            onClick={() => setLinking(row as Row)}>
            <Plus size={15} />
          </button>
        )}
      />
      {linking && <LinkToClient item={linking} label={label} onClose={() => setLinking(null)} />}
    </div>
  );
}

function LinkToClient({ item, label, onClose }: { item: Row; label: string; onClose: () => void }) {
  const [clients, setClients] = useState<Row[]>([]);
  const [clientId, setClientId] = useState("");
  const [obs, setObs] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    fetchAll("clients").then(setClients).catch(() => toast("Não foi possível carregar os clientes.", "err"));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);
    if (!client) { toast("Selecione o cliente.", "err"); return; }
    setSaving(true);
    const stamp = new Date().toLocaleDateString("pt-BR");
    const alert = `[${label}] ${str(item.name)}${obs.trim() ? ` — ${obs.trim()}` : ""} (${stamp})`;
    const ok = await run(async () => {
      const notes = [str(client.notes), alert].filter(Boolean).join("\n");
      await apiSave("clients", { notes }, client.id);
      await apiSave("documents", {
        title: `${label}: ${str(item.name)} — ${str(client.name)}`,
        kind: "Alerta",
        content: [alert, str(item.content)].filter(Boolean).join("\n\n"),
        status: "Ativo", clientId: client.id, templateId: item.id,
      });
    }, `Alerta registrado na ficha de ${str(client.name)}.`);
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Drawer title={`Vincular — ${str(item.name)}`} subtitle="O alerta entra nas observações e como documento na ficha do cliente." onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="submit" form="vincular-cliente" disabled={saving} className="btn-primary flex-1">
            <Check size={16} />{saving ? "Salvando..." : "Vincular"}
          </button>
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
        </div>
      }>
      <form id="vincular-cliente" onSubmit={save} className="space-y-4">
        {str(item.content) && (
          <div className="bg-slate-50 border border-slate-200 rounded-card p-4 text-sm leading-6 text-slate-700 whitespace-pre-wrap">
            {str(item.content)}
          </div>
        )}
        <Field label="Cliente" required>
          <Pick label="Cliente" value={clientId} onChange={setClientId} required
            options={rowOptions(clients, "id", "phone")} placeholder="Buscar cliente..." />
        </Field>
        <Field label="Observação para este cliente">
          <textarea className="input-box mt-1.5" rows={3} value={obs} onChange={(e) => setObs(e.target.value)}
            placeholder="Ex.: usa anticoagulante, suspender antes de cirurgia" />
        </Field>
      </form>
    </Drawer>
  );
}
