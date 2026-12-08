import { requireAuth } from "@/lib/requireAuth";

export default async function NpsUnidadeLayout({ children }: { children: React.ReactNode }) {
  await requireAuth("/nps/login");
  return <>{children}</>;
}
