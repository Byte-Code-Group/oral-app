import { redirect } from "next/navigation";

/** O BI virou tela interna do ERP (sem login próprio). */
export default function BiRedirect() {
  redirect("/oraldents/bi");
}
