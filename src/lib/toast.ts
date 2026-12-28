/** Aviso no canto da tela. A duração fica no CSS (--time em globals.css):
 *  a barra é o cronômetro e o aviso fecha quando a animação termina. */
export function toast(message: string, type: "ok" | "err" = "ok") {
  let stack = document.getElementById("toasts");
  if (!stack) {
    stack = document.createElement("div");
    stack.id = "toasts";
    stack.className = "toasts";
    document.body.append(stack);
  }
  // Mesmo aviso repetido (ex.: clicar Salvar de novo) recomeça em vez de empilhar.
  for (const old of [...stack.children]) if (old.querySelector(".toast__msg")?.textContent === message) old.remove();

  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.setAttribute("role", type === "err" ? "alert" : "status");

  const msg = document.createElement("span");
  msg.className = "toast__msg";
  msg.textContent = message;

  const x = document.createElement("button");
  x.className = "toast__x";
  x.type = "button";
  x.setAttribute("aria-label", "Fechar aviso");
  x.textContent = "×";

  const bar = document.createElement("span");
  bar.className = "toast__bar";

  const close = () => {
    el.classList.add("toast--out");
    setTimeout(() => el.remove(), 200);
  };
  bar.onanimationend = close;
  x.onclick = close;

  el.append(msg, x, bar);
  stack.append(el);
}
