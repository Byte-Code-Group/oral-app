"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Cake, Pencil } from "lucide-react";
import { brl, fmtCell, fmtDate } from "@/lib/utils";
import Drawer from "./Drawer";
import type { ClientRow } from "./NovoClienteForm";

type Row = Record<string, unknown>;
const s = (v: unknown) => String(v ?? "");
const num = (v: unknown) => Number(v ?? 0) || 0;

async function fetchAll(model: string): Promise<Row[]> {
  const page = async (n: number) => {
    const r = await fetch(`/api/crud/${model}?take=500&page=${n}`);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "Não foi possível carregar o histórico.");
    return j as { rows: Row[]; total: number };
  };
  const first = await page(1);
  const pages = Math.min(10, Math.ceil((first.total || 0) / 500));
  const rest = pages > 1 ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => page(i + 2))) : [];
  return [first, ...rest].flatMap((j) => j.rows || []);
}

type History = { appts: Row[]; docs: Row[]; installments: Row[]; loyalty: Row[] };

/** Ficha do cliente: dados cadastrais + histórico real (agenda,
 *  documentos, parcelas/débitos e pontos), com alerta de débito
 *  vencido/bloqueio e aniversário próximo. */
export default function ClienteDetalhes({ client, onClose, onEdit }: { client: ClientRow; onClose: () => void; onEdit: () => void }) {
  const t = (k: string) => fmtCell(client[k] ?? "", k);
  const d = (k: string) => fmtDate(t(k));
  const [history, setHistory] = useState<History | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([fetchAll("appointments"), fetchAll("documents"), fetchAll("installments"), fetchAll("loyaltyMovements")])
      .then(([appts, docs, installments, loyalty]) => {
        if (!alive) return;
        const name = s(client.name).trim().toLowerCase();
        setHistory({
          appts: appts.filter((a) => s(a.clientId) === s(client.id))
            .sort((a, b) => `${s(b.date)}${s(b.time)}`.localeCompare(`${s(a.date)}${s(a.time)}`)),
          docs: docs.filter((doc) => s(doc.clientId) === s(client.id)),
          installments: installments.filter((i) => s(i.clientName).trim().toLowerCase() === name),
          loyalty: loyalty.filter((l) => s(l.clientName).trim().toLowerCase() === name),
        });
      })
      .catch((e) => { if (alive) setHistoryError(e instanceof Error ? e.message : "Falha ao carregar o histórico."); });
    return () => { alive = false; };
  }, [client.id, client.name]);

  const today = new Date().toISOString().slice(0, 10);
  const openInst = (history?.installments ?? []).filter((i) => num(i.remainingValue) > 0 && s(i.status) !== "Cancelado");
  const overdue = openInst.filter((i) => s(i.dueDate).slice(0, 10) && s(i.dueDate).slice(0, 10) < today && s(i.status) !== "Pago");
  const overdueTotal = overdue.reduce((acc, i) => acc + num(i.remainingValue), 0);
  const openTotal = openInst.reduce((acc, i) => acc + num(i.remainingValue), 0);
  const points = (history?.loyalty ?? []).reduce((acc, l) => acc + num(l.points), 0);
  const blocked = /bloque/i.test(s(client.notes));
  const birth = s(client.birthDate).slice(5, 10);
  const now = new Date();
  const birthdaySoon = (() => {
    if (!birth) return null;
    const [mm, dd] = birth.split("-").map(Number);
    let next = new Date(now.getFullYear(), mm - 1, dd);
    if (next < new Date(now.getFullYear(), now.getMonth(), now.getDate())) next = new Date(now.getFullYear() + 1, mm - 1, dd);
    const days = Math.round((next.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
    return days <= 30 ? days : null;
  })();
  const nextAppt = (history?.appts ?? []).filter((a) => s(a.date).slice(0, 10) >= today && !["Cancelado", "Falta"].includes(s(a.status)))
    .sort((a, b) => `${s(a.date)}${s(a.time)}`.localeCompare(`${s(b.date)}${s(b.time)}`))[0];

  const sections: [string, [string, string][]][] = [
    ["Identificação", [["Nome", t("name")], ["Data de nascimento", d("birthDate")], ["Sexo", t("gender")], ["Filhos", t("children")]]],
    ["Documentos", [["Nacionalidade", t("nationality")], ["CPF / CNPJ", t("cpfCnpj")], ["País do documento", t("docCountry")], ["Tipo de documento", t("docType")], ["Documento", t("docType") === "CPF" ? fmtCell(client.document ?? "", "cpf") : t("document")]]],
    ["Contato", [["Telefone 1", t("phone")], ["Telefone 2", t("phone2")], ["E-mail", t("email")]]],
    ["Endereço", [["CEP", t("cep")], ["UF", t("uf")], ["Cidade", t("city")], ["Endereço", t("address")], ["Bairro", t("district")], ["Número", t("number")], ["Complemento", t("complement")]]],
    ["Referência familiar", [["Nome da mãe", t("motherName")], ["Nome do pai", t("fatherName")], ["Tipo de indicação", t("referralType")], ["Quem indicou", t("referredBy")], ["Dia do pagamento", t("paymentDay")], ["Trabalha com", t("worksWith")]]],
    ["Cônjuge", [["Estado civil", t("maritalStatus")], ["Nome", t("spouseName")], ["CPF", t("spouseCpf")], ["Telefone", t("spousePhone")]]],
    ["Trabalho", [["Profissão", t("profession")], ["Local de trabalho", t("workplace")], ["Horário de trabalho", t("workHours")]]],
    ...(client.guardianActive ? [["Responsável", [
      ["Nome", t("guardianName")], ["Data de nascimento", d("guardianBirthDate")], ["Relação com o paciente", t("guardianRelation")], ["CPF", t("guardianCpf")], ["Telefone", t("guardianPhone")], ["E-mail", t("guardianEmail")],
      ["CEP", t("guardianCep")], ["UF", t("guardianState")], ["Cidade", t("guardianCity")], ["Endereço", t("guardianStreet")], ["Bairro", t("guardianDistrict")], ["Número", t("guardianNumber")], ["Complemento", t("guardianComplement")],
    ]] as [string, [string, string][]]] : []),
    ["Cadastro", [["Origem", t("origin")], ["Convênio", t("agreement")], ["Observações", t("notes")], ["Cadastrado em", d("createdAt")], ["Última alteração", d("updatedAt")]]],
  ];

  return (
    <Drawer
      title={t("name")}
      subtitle="Dados e histórico do cliente"
      onClose={onClose}
      size="xwide"
      footer={
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="btn-ghost">Fechar</button>
          <button onClick={onEdit} className="btn-primary"><Pencil size={16} aria-hidden="true" />Editar</button>
        </div>
      }
    >
      <div className="space-y-7">
        {(blocked || overdueTotal > 0 || birthdaySoon !== null) && (
          <div className="space-y-2">
            {blocked && (
              <p className="flex items-center gap-2 text-sm rounded-control px-3 py-2 bg-red-50 text-red-700" role="alert">
                <AlertTriangle size={16} /> Cliente com bloqueio registrado nas observações.
              </p>
            )}
            {overdueTotal > 0 && (
              <p className="flex items-center gap-2 text-sm rounded-control px-3 py-2 bg-red-50 text-red-700" role="alert">
                <AlertTriangle size={16} /> Débito vencido de {brl(overdueTotal)} em {overdue.length} parcela{overdue.length === 1 ? "" : "s"}.
              </p>
            )}
            {birthdaySoon !== null && (
              <p className="flex items-center gap-2 text-sm rounded-control px-3 py-2 bg-amber-50 text-amber-800">
                <Cake size={16} /> Aniversário {birthdaySoon === 0 ? "hoje" : `em ${birthdaySoon} dia${birthdaySoon === 1 ? "" : "s"}`} ({fmtDate(s(client.birthDate))}).
              </p>
            )}
          </div>
        )}

        <section>
          <h3 className="section-title pb-2 border-b border-slate-100">Histórico</h3>
          {historyError ? (
            <p className="text-sm text-red-600 mt-3">{historyError}</p>
          ) : !history ? (
            <div className="skeleton mt-3" aria-label="Carregando histórico"><div className="skeleton-row" /><div className="skeleton-row" /></div>
          ) : (
            <div className="space-y-5 mt-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  ["Agendamentos", String(history.appts.length)],
                  ["Atendidos", String(history.appts.filter((a) => s(a.status).startsWith("Atendido")).length)],
                  ["Em aberto (parcelas)", brl(openTotal)],
                  ["Pontos fidelidade", points.toLocaleString("pt-BR")],
                ].map(([label, value]) => (
                  <div key={label} className="card p-3">
                    <p className="text-lg font-bold text-slate-900">{value}</p>
                    <p className="text-xs text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
              {nextAppt && (
                <p className="text-sm text-slate-700">
                  Próximo agendamento: <strong>{fmtDate(s(nextAppt.date))} às {s(nextAppt.time)}</strong>
                  {nextAppt.procedureName ? ` — ${s(nextAppt.procedureName)}` : ""} ({s(nextAppt.status)})
                </p>
              )}
              <div>
                <h4 className="text-sm font-semibold text-slate-800 mb-2">Agendamentos recentes</h4>
                {history.appts.length === 0 ? <p className="text-sm text-slate-500">Nenhum agendamento registrado para este cliente.</p> : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {history.appts.slice(0, 8).map((a) => (
                      <li key={s(a.id)} className="py-2 flex flex-wrap gap-x-3">
                        <span className="font-medium">{fmtDate(s(a.date))} {s(a.time)}</span>
                        <span className="text-slate-600">{s(a.procedureName) || "Consulta"}{a.chairName ? ` · ${s(a.chairName)}` : ""}</span>
                        <span className="ml-auto text-slate-500">{s(a.status)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h4 className="text-sm font-semibold text-slate-800 mb-2">Parcelas e débitos</h4>
                {history.installments.length === 0 ? <p className="text-sm text-slate-500">Nenhuma parcela registrada em nome deste cliente.</p> : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {history.installments.slice(0, 8).map((i) => (
                      <li key={s(i.id)} className="py-2 flex flex-wrap gap-x-3">
                        <span className="font-medium">{s(i.description)}</span>
                        <span className="text-slate-600">vence {fmtDate(s(i.dueDate)) || "—"}</span>
                        <span className="ml-auto">{brl(num(i.remainingValue))} <span className="text-slate-500">({s(i.status)})</span></span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-5">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 mb-2">Documentos</h4>
                  {history.docs.length === 0 ? <p className="text-sm text-slate-500">Nenhum documento vinculado a este cliente.</p> : (
                    <ul className="divide-y divide-slate-100 text-sm">
                      {history.docs.slice(0, 6).map((doc) => (
                        <li key={s(doc.id)} className="py-2 flex gap-3">
                          <span className="font-medium">{s(doc.title)}</span>
                          <span className="ml-auto text-slate-500">{s(doc.kind)} · {fmtDate(s(doc.createdAt))}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-800 mb-2">Fidelidade</h4>
                  {history.loyalty.length === 0 ? <p className="text-sm text-slate-500">Sem movimentação de pontos.</p> : (
                    <ul className="divide-y divide-slate-100 text-sm">
                      {history.loyalty.slice(0, 6).map((l) => (
                        <li key={s(l.id)} className="py-2 flex gap-3">
                          <span>{s(l.reason)}</span>
                          <span className="ml-auto font-medium">{num(l.points) > 0 ? "+" : ""}{num(l.points)} pts</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {sections.map(([title, items]) => (
          <section key={title}>
            <h3 className="section-title pb-2 border-b border-slate-100">{title}</h3>
            <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-4 mt-4">
              {items.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="text-sm font-medium text-slate-900 mt-0.5 break-words">{value || "—"}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Drawer>
  );
}
