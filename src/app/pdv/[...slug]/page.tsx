import { redirect } from "next/navigation";

/** Rotas antigas do painel externo (inclusive o login) caem no painel interno. */
export default function PdvSlugRedirect() {
  redirect(`/oraldents/painel-atendimento?sub=${encodeURIComponent("Atendimentos do Dia")}`);
}
