"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Heart } from "lucide-react";

/**
 * Página pública da pesquisa NPS: o cliente abre pelo link da campanha
 * (WhatsApp/e-mail) sem login, dá a nota de 0 a 10 e, se quiser, deixa
 * nome e comentário. A resposta cai direto na campanha do NPS interno.
 */
export default function PesquisaPublicaPage() {
  const params = useParams();
  const id = String(params?.id ?? "");
  const [info, setInfo] = useState<{ campaign: string; unitName: string } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    fetch(`/api/public/nps?campanha=${encodeURIComponent(id)}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Pesquisa não encontrada ou encerrada.");
        setInfo(j);
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : "Pesquisa não encontrada ou encerrada."));
  }, [id]);

  async function submit() {
    if (score === null) { setError("Escolha uma nota de 0 a 10 para enviar."); return; }
    setSending(true); setError("");
    try {
      const r = await fetch("/api/public/nps", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campanha: id, score, name, comment }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Não foi possível enviar. Tente de novo.");
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar. Tente de novo.");
    } finally { setSending(false); }
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] flex items-start sm:items-center justify-center p-4">
      <div className="card w-full max-w-xl p-6 sm:p-8 animate-fade-up">
        <header className="flex items-center gap-3 pb-5 border-b border-[var(--line)]">
          <span className="logo w-11 h-11 rounded-[12px] bg-[var(--brand)] text-white flex items-center justify-center font-bold text-xl">O</span>
          <span>
            <span className="block font-bold text-slate-900 leading-tight">Oraldents</span>
            <span className="block text-sm text-slate-500">{info?.unitName ?? "Pesquisa de satisfação"}</span>
          </span>
        </header>

        {loadError ? (
          <p className="mt-6 text-slate-600">{loadError}</p>
        ) : done ? (
          <div className="mt-8 text-center">
            <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
            <h1 className="page-title mt-4">Obrigado pela sua resposta!</h1>
            <p className="text-slate-500 mt-2">Sua nota foi registrada e ajuda a gente a melhorar o atendimento.</p>
          </div>
        ) : (
          <>
            <h1 className="page-title mt-6">Como foi seu atendimento?</h1>
            <p className="text-slate-500 mt-2">
              De 0 a 10, o quanto você recomendaria a {info?.unitName ?? "Oraldents"} para um amigo ou familiar?
            </p>

            <div className="grid grid-cols-6 sm:grid-cols-11 gap-2 mt-6" role="radiogroup" aria-label="Nota de 0 a 10">
              {Array.from({ length: 11 }, (_, n) => (
                <button
                  key={n} type="button" role="radio" aria-checked={score === n}
                  onClick={() => setScore(n)}
                  className={`h-12 rounded-[12px] border text-base font-semibold transition-all ${
                    score === n
                      ? "bg-[var(--brand)] border-[var(--brand)] text-white scale-105"
                      : "bg-white border-[var(--line)] text-slate-700 hover:border-[var(--brand)] hover:text-[var(--brand)]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-2">
              <span>0 — não recomendaria</span>
              <span>10 — recomendaria com certeza</span>
            </div>

            <div className="space-y-4 mt-6">
              <label className="block">
                <span className="field-label mb-1.5">Seu nome (opcional)</span>
                <input className="input-box" value={name} onChange={(e) => setName(e.target.value)}
                  placeholder="Como podemos te chamar?" autoComplete="name" />
              </label>
              <label className="block">
                <span className="field-label mb-1.5">Quer contar mais alguma coisa? (opcional)</span>
                <textarea className="input-box" rows={3} value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="O que foi bom, o que pode melhorar..." />
              </label>
            </div>

            {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
            <button type="button" onClick={submit} disabled={sending || score === null}
              className="btn-primary w-full mt-6">
              <Heart size={16} />{sending ? "Enviando..." : "Enviar minha resposta"}
            </button>
            <p className="text-xs text-slate-400 text-center mt-3">
              Leva menos de um minuto. Nenhum login necessário.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
