"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { brToISO, fmtDate, maskDateBR } from "@/lib/utils";

/** Data sempre em dd/mm/aaaa. O <input type="date"> segue o idioma do
 *  navegador (mm/dd/yyyy em inglês), então a digitação é nossa e o nativo
 *  fica só para o calendário. Entra e sai em ISO (aaaa-mm-dd); "" = vazia
 *  ou incompleta. */
export default function DateInput({ value, onChange, className = "input-box", wrapClassName = "", required, label }: {
  value: string;
  onChange: (iso: string) => void;
  className?: string;
  wrapClassName?: string;
  required?: boolean;
  label?: string;
}) {
  const [text, setText] = useState(fmtDate(value));
  const input = useRef<HTMLInputElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const invalid = text !== "" && !brToISO(text);
  // Valor mudou por fora (calendário, "Hoje", outro registro).
  useEffect(() => { setText((t) => (brToISO(t) === value ? t : fmtDate(value))); }, [value]);
  useEffect(() => { input.current?.setCustomValidity(invalid ? "Data inválida. Use dd/mm/aaaa." : ""); }, [invalid]);

  return (
    <span className={`relative block ${wrapClassName}`}>
      <input
        ref={input}
        type="text"
        inputMode="numeric"
        maxLength={10}
        placeholder="dd/mm/aaaa"
        aria-label={label}
        aria-invalid={invalid || undefined}
        required={required}
        className={`${className} !pr-11`}
        value={text}
        onChange={(e) => {
          const v = e.target.value;
          // Corrigindo no meio do texto não reformata, para o cursor não pular.
          const t = e.target.selectionStart === v.length ? maskDateBR(v) : v.replace(/[^\d/]/g, "");
          setText(t);
          onChange(brToISO(t));
        }}
        onBlur={() => { if (value && brToISO(text) !== value) setText(fmtDate(value)); }}
      />
      <input ref={picker} type="date" tabIndex={-1} aria-hidden="true" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 pointer-events-none" />
      <button type="button" className="btn-icon btn-icon-sm absolute right-1.5 top-1/2 -translate-y-1/2" aria-label="Abrir calendário" title="Abrir calendário" onClick={() => picker.current?.showPicker?.()}>
        <CalendarDays size={16} aria-hidden="true" />
      </button>
    </span>
  );
}
