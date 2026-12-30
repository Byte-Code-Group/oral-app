"use client";
import { Pencil } from "lucide-react";
import { fmtCell, fmtDate } from "@/lib/utils";
import Drawer from "./Drawer";
import type { ClientRow } from "./NovoClienteForm";

/** Ficha do cliente só para leitura; os campos abrem apenas pelo Editar. */
export default function ClienteDetalhes({ client, onClose, onEdit }: { client: ClientRow; onClose: () => void; onEdit: () => void }) {
  const t = (k: string) => fmtCell(client[k] ?? "", k);
  const d = (k: string) => fmtDate(t(k));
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
    ["Cadastro", [["Cadastrado em", d("createdAt")], ["Última alteração", d("updatedAt")]]],
  ];
  return (
    <Drawer
      title={t("name")}
      subtitle="Dados do cliente"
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
