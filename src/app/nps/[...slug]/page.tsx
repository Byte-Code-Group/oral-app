import { redirect } from "next/navigation";

const BLOCKS: Record<string, string> = {
  dashboard: "Dashboard",
  unidade: "Dashboard",
  login: "Dashboard",
  callcenter: "Responder Pesquisa",
  relatorios: "Relatórios",
};

/** Rotas antigas do NPS externo caem no bloco interno equivalente. */
export default async function NpsSlugRedirect({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const block = BLOCKS[slug[0] ?? ""];
  redirect(block ? `/oraldents/nps?sub=${encodeURIComponent(block)}` : "/oraldents/nps");
}
