import { redirect } from "next/navigation";

/** O Painel de Atendimento virou tela interna do ERP (sem login próprio). */
export default function PdvRedirect() {
  redirect("/oraldents/painel-atendimento");
}
