
import ModulePageClient from "@/components/ModulePageClient";
export const dynamic = "force-dynamic";
const BLOCKS: string[] = ["Gestão de Documentos", "Configurações"];
const CONFIGS = [{"block": "Gestão de Documentos", "model": "digitalSignatures", "columns": [{"key": "documentTitle", "label": "Documento"}, {"key": "signerName", "label": "Assinante"}, {"key": "status", "label": "Status"}], "createLabel": "Novo Documento", "fields": [{"key": "documentTitle", "label": "Documento"}, {"key": "signerName", "label": "Assinante"}, {"key": "status", "label": "Status"}]}, {"block": "Configurações", "model": "documentTemplates", "columns": [{"key": "name", "label": "Nome"}, {"key": "kind", "label": "Tipo"}], "createLabel": "Novo Modelo", "fields": [{"key": "name", "label": "Nome"}, {"key": "kind", "label": "Tipo"}, {"key": "content", "label": "Texto"}]}] as never;
export default function Page() { return <ModulePageClient title="Assinaturas Digitais (Beta)" blocks={BLOCKS} configs={CONFIGS} intro="Controle e gerenciamento de Assinaturas de Documentos. Beta." />; }
