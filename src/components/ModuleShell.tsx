import SectionHeader from "./SectionHeader";
import VoltarButton from "./VoltarButton";
export default function ModuleShell({ title, children, icon, subtitle }: { title: string; children: React.ReactNode; icon?: React.ReactNode; subtitle?: string }) {
  return (
    <div className="animate-fade-up">
      <SectionHeader title={title} icon={icon} subtitle={subtitle} />
      <div className="card p-5 sm:p-6">{children}</div>
      <VoltarButton />
    </div>
  );
}
