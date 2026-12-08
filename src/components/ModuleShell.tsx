import SectionHeader from "./SectionHeader";
import VoltarButton from "./VoltarButton";
export default function ModuleShell({ title, children, icon }: { title: string; children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div>
      <SectionHeader title={title} icon={icon} />
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">{children}</div>
      <VoltarButton />
    </div>
  );
}
