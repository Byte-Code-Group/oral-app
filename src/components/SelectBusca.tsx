"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type KeyboardEvent } from "react";

const ESTILO = {
  lista: "rounded-[10px] border border-[var(--line)] bg-white p-1 text-[var(--ink)] shadow-lg",
  opcao: "cursor-pointer rounded-md px-2.5 py-2 text-sm",
  ativa: "bg-[var(--brand-soft)]",
  apoio: "text-[var(--muted)]",
  botao: "px-1 text-[var(--muted)] hover:text-[var(--ink)]",
};

type Opcao = { indice: number; texto: string; grupo: string; vazia: boolean };

/** Ignora acento e maiúscula: "sao" acha "São". */
const simples = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

// Largura, margem e posição no layout valem para a caixa; o resto, para o campo.
const DE_FORA = /^(?:[\w-]+:)*!?-?(?:w-|min-w-|max-w-|m[trblxy]?-|flex-|grow|shrink|basis-|col-span-|self-|order-)/;

/** Campo de escolha com busca, no lugar do <select> do navegador. Aceita as mesmas props e <option>. */
export function SelectBusca({ id, className = "", autoFocus, style, title, required, children, ref, ...props }: ComponentPropsWithRef<"select">) {
  const proprio = useId();
  const campoId = id ?? proprio;
  // O <select> real continua no formulário, invisível: guarda o valor, valida e dispara o onChange.
  const select = useRef<HTMLSelectElement | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState({ indice: -1, texto: "", vazia: true, podeLimpar: false });
  const [aberta, setAberta] = useState(false);
  const [busca, setBusca] = useState<string | null>(null); // null = mostra a opção escolhida
  const [opcoes, setOpcoes] = useState<Opcao[]>([]);
  const [ativa, setAtiva] = useState(0);

  const filtradas = opcoes.filter((o) => simples(`${o.texto} ${o.grupo}`).includes(simples(busca ?? "")));

  function ler() {
    const s = select.current;
    if (!s) return;
    const o = s.options[s.selectedIndex];
    const novo = { indice: s.selectedIndex, texto: o?.text ?? "", vazia: !o?.value, podeLimpar: !!o?.value && Array.from(s.options).some((x) => !x.value && !x.disabled) };
    setAtual((a) => (a.indice === novo.indice && a.texto === novo.texto && a.vazia === novo.vazia && a.podeLimpar === novo.podeLimpar ? a : novo));
  }
  useLayoutEffect(ler);
  useEffect(() => {
    const form = select.current?.form;
    const aoLimpar = () => setTimeout(ler); // o navegador só troca os valores depois do evento
    form?.addEventListener("reset", aoLimpar);
    return () => form?.removeEventListener("reset", aoLimpar);
  }, []);

  // Lista na camada de cima (popover): modal ou tabela com rolagem não a corta.
  useEffect(() => {
    const l = lista.current;
    if (!aberta || !l) return;
    const posicionar = () => {
      const r = campo.current!.getBoundingClientRect();
      const cabeEmbaixo = innerHeight - r.bottom > l.offsetHeight + 8 || r.top < l.offsetHeight + 8;
      l.style.left = `${r.left}px`;
      l.style.minWidth = `${r.width}px`;
      l.style.top = `${cabeEmbaixo ? r.bottom + 4 : r.top - l.offsetHeight - 4}px`;
    };
    l.setAttribute("popover", "manual");
    l.showPopover?.();
    posicionar();
    addEventListener("scroll", posicionar, true);
    addEventListener("resize", posicionar);
    return () => {
      removeEventListener("scroll", posicionar, true);
      removeEventListener("resize", posicionar);
    };
  }, [aberta, filtradas.length]);
  useEffect(() => {
    if (aberta) document.getElementById(`${campoId}-${ativa}`)?.scrollIntoView({ block: "nearest" });
  }, [aberta, ativa, campoId]);

  function abrir(selecionarTexto = true) {
    const s = select.current;
    if (aberta || !s || campo.current?.disabled) return;
    const lidas = Array.from(s.options).flatMap((o, indice) =>
      o.disabled || o.hidden ? [] : [{ indice, texto: o.text, grupo: o.parentElement instanceof HTMLOptGroupElement ? o.parentElement.label : "", vazia: !o.value }]);
    setOpcoes(lidas);
    setAtiva(Math.max(0, lidas.findIndex((o) => o.indice === s.selectedIndex)));
    setAberta(true);
    if (selecionarTexto) campo.current?.select(); // digitar substitui o nome atual
  }
  function fechar() {
    setAberta(false);
    setBusca(null);
  }
  function escolher(indice: number) {
    const s = select.current;
    if (s && s.selectedIndex !== indice) {
      s.selectedIndex = indice;
      s.dispatchEvent(new Event("change", { bubbles: true }));
    }
    fechar();
  }

  function aoTeclar(e: KeyboardEvent) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberta) return abrir();
      if (filtradas.length) setAtiva((ativa + (e.key === "ArrowDown" ? 1 : -1) + filtradas.length) % filtradas.length);
    } else if (e.key === "Enter" && aberta) {
      e.preventDefault(); // não envia o formulário enquanto escolhe
      if (filtradas[ativa]) escolher(filtradas[ativa].indice);
    } else if (e.key === "Escape" && aberta) {
      e.preventDefault();
      e.stopPropagation(); // fecha só a lista, não o modal
      fechar();
    }
  }

  // Sem largura própria, ocupa a linha como os outros campos.
  const classes = className.split(/\s+/).filter(Boolean);
  const { "aria-label": rotulo, "aria-labelledby": rotuladoPor, "aria-describedby": descritoPor, "aria-invalid": invalido, ...resto } = props;

  return (
    <span className={`relative inline-block max-w-full align-middle ${classes.some((c) => /^!?w-/.test(c)) ? "" : "w-full"} ${classes.filter((c) => DE_FORA.test(c)).join(" ")}`} style={style}>
      <input
        ref={campo} id={campoId} type="text" role="combobox" autoComplete="off" autoFocus={autoFocus} title={title}
        className={`${classes.filter((c) => !DE_FORA.test(c)).join(" ")} w-full truncate`} style={{ paddingRight: atual.podeLimpar ? "3.5rem" : "2rem" }}
        aria-label={rotulo} aria-labelledby={rotuladoPor} aria-describedby={descritoPor} aria-invalid={invalido} required={required}
        aria-expanded={aberta} aria-controls={`${campoId}-lista`} aria-autocomplete="list"
        aria-activedescendant={aberta && filtradas[ativa] ? `${campoId}-${ativa}` : undefined}
        disabled={props.disabled} placeholder={atual.vazia ? atual.texto : undefined}
        value={busca ?? (atual.vazia ? "" : atual.texto)}
        onClick={() => abrir()} onBlur={fechar} onKeyDown={aoTeclar}
        onChange={(e) => {
          e.stopPropagation(); // a busca não é o valor do formulário
          if (!aberta) abrir(false);
          setBusca(e.target.value);
          setAtiva(0);
        }}
      />
      <select
        {...resto} tabIndex={-1} aria-hidden="true" onFocus={() => campo.current?.focus()}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, pointerEvents: "none" }}
        ref={(el) => {
          select.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
      >
        {children}
      </select>
      {atual.podeLimpar && !props.disabled && (
        <button
          type="button" tabIndex={-1} aria-label="Limpar escolha" className={ESTILO.botao}
          style={{ position: "absolute", right: "1.75rem", top: "50%", transform: "translateY(-50%)", lineHeight: 1 }}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => escolher(Array.from(select.current?.options ?? []).findIndex((o) => !o.value && !o.disabled))}
        >
          ×
        </button>
      )}
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        style={{ position: "absolute", right: "0.65rem", top: "50%", transform: `translateY(-50%) rotate(${aberta ? 180 : 0}deg)`, transition: "transform .2s", pointerEvents: "none", opacity: 0.7 }}>
        <path d="m6 9 6 6 6-6" />
      </svg>
      {aberta && (
        <div ref={lista} className={ESTILO.lista} style={{ position: "fixed", inset: "auto", margin: 0, maxHeight: "16rem", maxWidth: "calc(100vw - 1rem)", overflowY: "auto" }}
          onMouseDown={(e) => e.preventDefault()} // mantém o foco no campo
          onClick={(e) => e.preventDefault()} // dentro de <label>, o clique reabriria a lista
        >
          <div id={`${campoId}-lista`} role="listbox" aria-label={rotulo ?? "Opções"}>
            {filtradas.map((o, i) => (
              <div key={o.indice} id={`${campoId}-${i}`} role="option" aria-selected={o.indice === atual.indice}
                className={`${ESTILO.opcao} ${i === ativa ? ESTILO.ativa : ""}`} onMouseMove={() => setAtiva(i)} onClick={() => escolher(o.indice)}>
                {o.texto}
                {o.grupo && <span className={ESTILO.apoio}> · {o.grupo}</span>}
              </div>
            ))}
          </div>
          {!filtradas.length && <p role="status" className={`${ESTILO.opcao} ${ESTILO.apoio}`}>Nada encontrado</p>}
        </div>
      )}
    </span>
  );
}
