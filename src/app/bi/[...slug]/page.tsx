import { redirect } from "next/navigation";

const BLOCKS: Record<string, string> = {
  dashboard: "Indicadores",
  indicador: "Indicadores",
  "painel-supervisora": "Painel Supervisora",
  legado: "Mapa Estratégico",
  campeonatos: "Campeonatos",
};

/** Rotas antigas do BI externo caem no bloco interno equivalente. */
export default async function BiSlugRedirect({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const block = BLOCKS[slug[0] ?? ""];
  redirect(block ? `/oraldents/bi?sub=${encodeURIComponent(block)}` : "/oraldents/bi");
}
