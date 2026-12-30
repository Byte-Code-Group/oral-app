"use client";
import { useEffect, useRef } from "react";
import { Clock } from "lucide-react";
import { isValidTime24, maskTime24, normalizeTime24 } from "@/lib/masks";

/**
 * Hora sempre em 24h (08:00, 20:00). O <input type="time"> mostra AM/PM
 * conforme o idioma do navegador, então a digitação é nossa, igual ao
 * DateInput: digita "0830" e aparece "08:30"; "8:30" ganha o zero ao sair
 * do campo; colar "08:00 PM" converte para "20:00".
 */
export default function TimeInput({ value, onChange, className = "input-box", wrapClassName = "", required, label }: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  wrapClassName?: string;
  required?: boolean;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const invalid = value !== "" && !isValidTime24(value);
  useEffect(() => {
    input.current?.setCustomValidity(invalid ? "Hora inválida. Use o formato 24h, como 08:00 ou 20:30." : "");
  }, [invalid]);

  return (
    <span className={`relative block ${wrapClassName}`}>
      <input
        ref={input}
        type="text"
        inputMode="numeric"
        maxLength={8}
        placeholder="08:00"
        aria-label={label}
        aria-invalid={invalid || undefined}
        required={required}
        className={`${className} !pr-11 tabular-nums`}
        value={value}
        onChange={(e) => onChange(maskTime24(e.target.value))}
        onBlur={() => {
          const normalized = normalizeTime24(value);
          if (normalized && normalized !== value) onChange(normalized);
        }}
      />
      <Clock size={16} aria-hidden="true" className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
    </span>
  );
}
