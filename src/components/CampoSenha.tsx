"use client";

import { useState, type ComponentProps } from "react";

/** Campo de senha com botão de mostrar/ocultar. Aceita as mesmas props do <input>. */
export function CampoSenha({ className = "", ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visivel, setVisivel] = useState(false);
  return (
    <span className="relative mt-1.5 block">
      <input {...props} type={visivel ? "text" : "password"} className={`${className} w-full`} style={{ paddingRight: "2.75rem" }} />
      <button
        type="button"
        onClick={() => setVisivel((v) => !v)}
        aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
        className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center opacity-60 hover:opacity-100"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
          <circle cx="12" cy="12" r="3" />
          {visivel && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </span>
  );
}
