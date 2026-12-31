import { redirect } from "next/navigation";

/** O NPS virou tela interna do ERP (sem login próprio). */
export default function NpsRedirect() {
  redirect("/oraldents/nps");
}
