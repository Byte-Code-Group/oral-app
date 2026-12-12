/** Paleta única dos status de agendamento — agenda, dashboard e
 *  qualquer tela que mostre status usam daqui, para o mesmo status
 *  ter sempre a mesma cor. */
export type StatusStyle = { bg: string; border: string; pill: string; label: string };

export const STATUS_STYLE: Record<string, StatusStyle> = {
  Agendado: { bg: "#EFF6FF", border: "#2563EB", pill: "bg-blue-100 text-blue-700", label: "Agendado" },
  Confirmado: { bg: "#ECFDF5", border: "#059669", pill: "bg-emerald-100 text-emerald-700", label: "Confirmado" },
  Atendido: { bg: "#F0F9FF", border: "#0284C7", pill: "bg-sky-100 text-sky-700", label: "Atendido" },
  Chegou: { bg: "#FFFBEB", border: "#D97706", pill: "bg-amber-100 text-amber-700", label: "Chegou" },
  Falta: { bg: "#FEF2F2", border: "#DC2626", pill: "bg-red-100 text-red-700", label: "Faltou" },
  Faltou: { bg: "#FEF2F2", border: "#DC2626", pill: "bg-red-100 text-red-700", label: "Faltou" },
  Cancelado: { bg: "#F1F5F9", border: "#94A3B8", pill: "bg-slate-200 text-slate-600", label: "Cancelado" },
  Remarcado: { bg: "#F1F5F9", border: "#64748B", pill: "bg-slate-200 text-slate-700", label: "Remarcado" },
  "Atendido/Não Confirmado": { bg: "#F0F9FF", border: "#7DD3FC", pill: "bg-sky-50 text-sky-600", label: "Atendido/Não Confirmado" },
  Bloqueio: { bg: "#F8FAFC", border: "#334155", pill: "bg-slate-700 text-white", label: "Bloqueio" },
  "Em Atendimento": { bg: "#F5F3FF", border: "#7C3AED", pill: "bg-violet-100 text-violet-700", label: "Em Atendimento" },
  Retorno: { bg: "#F0FDF9", border: "#0D9488", pill: "bg-teal-100 text-teal-700", label: "Retorno" },
  Avaliação: { bg: "#FFF7ED", border: "#EA580C", pill: "bg-orange-100 text-orange-700", label: "Avaliação" },
  "Manutenção Ortodôntica": { bg: "#FDF2F8", border: "#DB2777", pill: "bg-pink-100 text-pink-700", label: "Manutenção Ortodôntica" },
  "Sala de Espera": { bg: "#FEFCE8", border: "#CA8A04", pill: "bg-yellow-100 text-yellow-700", label: "Sala de Espera" },
};

export function statusStyle(status: string): StatusStyle {
  return STATUS_STYLE[status] ?? STATUS_STYLE.Agendado;
}
