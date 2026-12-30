"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { fmtMonthBR, maskMonthBR, monthBRToISO } from "@/lib/masks";

/**
 * Mês sempre em mm/aaaa. O <input type="month"> mostra o mês por extenso no
 * idioma do navegador ("December 2026"), então a digitação é nossa, igual
 * ao DateInput. Entra e sai em "aaaa-mm"; "" = vazio ou incompleto.
 */
export default function MonthInput({ value, onChange, className = "input-box", label }: {
  value: string;
  onChange: (iso: string) => void;
  className?: string;
  label?: string;
}) {
  const [text, setText] = useState(fmtMonthBR(value));
  const input = useRef<HTMLInputElement>(null);
  const invalid = text !== "" && !monthBRToISO(text);
  useEffect(() => { setText((t) => (monthBRToISO(t) === value ? t : fmtMonthBR(value))); }, [value]);
  useEffect(() => {
    input.current?.setCustomValidity(invalid ? "Mês inválido. Use mm/aaaa, como 12/2026." : "");
  }, [invalid]);

  return (
    <span className="relative block">
      <input
        ref={input}
        type="text"
        inputMode="numeric"
        maxLength={7}
        placeholder="mm/aaaa"
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={`${className} !pr-11 tabular-nums`}
        value={text}
        onChange={(e) => {
          const t = maskMonthBR(e.target.value);
          setText(t);
          onChange(monthBRToISO(t));
        }}
        onBlur={() => { if (value && monthBRToISO(text) !== value) setText(fmtMonthBR(value)); }}
      />
      <CalendarDays size={16} aria-hidden="true" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </span>
  );
}
