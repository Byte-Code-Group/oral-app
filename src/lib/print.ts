/**
 * Imprime só a folha (relatório/documento) numa janela própria, com
 * estilo de papel: sem menu, sem filtros, tabela inteira na largura da
 * folha e cabeçalho repetindo nas páginas seguintes. É o que o botão
 * Imprimir usa; Ctrl+P na tela também só mostra a folha (globals.css).
 */
export function printSheet(el: HTMLElement | null, title: string) {
  if (!el) return;
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) {
    // Pop-up bloqueado: cai para a impressão da tela (só a folha aparece).
    window.print();
    return;
  }
  const css = `
    @page { margin: 14mm 12mm; }
    * { box-sizing: border-box; }
    body { font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; margin: 0; font-size: 13px; }
    header { display: flex; align-items: center; gap: 12px; padding-bottom: 14px; border-bottom: 2px solid #1e54d8; }
    header .logo { width: 40px; height: 40px; border-radius: 10px; background: #1e54d8; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    h2 { font-size: 19px; margin: 22px 0 4px; color: #0f172a; }
    p { margin: 4px 0; }
    .print-meta, .text-xs, .text-sm { color: #475569; }
    .text-xs { font-size: 11px; } .text-sm { font-size: 12px; }
    .font-bold { font-weight: 700; } .font-semibold { font-weight: 600; }
    .ml-auto { margin-left: auto; } .text-right { text-align: right; }
    .block { display: block; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 11.5px; }
    thead { display: table-header-group; }
    tfoot { display: table-footer-group; }
    tr { break-inside: avoid; }
    th button { background: none; border: 0; font: inherit; color: inherit; font-weight: 700; padding: 0; cursor: default; }
    th svg { display: none; }
    th { background: #eef3fe; color: #173a91; text-align: left; padding: 7px 8px; border-bottom: 2px solid #1e54d8; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
    tfoot td { border-top: 2px solid #1e54d8; font-weight: 700; }
    .whitespace-pre-wrap { white-space: pre-wrap; line-height: 1.75; font-size: 14px; margin-top: 18px; }
    footer { margin-top: 56px; }
    footer .assinatura { width: 288px; border-top: 1px solid #94a3b8; padding-top: 8px; color: #475569; }
    .no-print { display: none !important; }
    button:not(th button) { display: none !important; }
  `;
  win.document.write(`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${el.innerHTML}</body></html>`);
  win.document.close();
  win.focus();
  // Espera a fonte/layout assentar antes de abrir a caixa de impressão.
  setTimeout(() => { win.print(); }, 250);
}
