import { NextResponse } from "next/server";

/**
 * Traduz erros do banco para mensagens claras em pt-BR.
 * O detalhe técnico fica no log do servidor — nunca vai para a tela,
 * onde apareceria como um texto gigante e incompreensível do Prisma.
 */
export function apiError(e: unknown, context: string): NextResponse {
  console.error(`${context}:`, e);
  const code = (e as { code?: string })?.code;
  const name = (e as { name?: string })?.name;
  if (code === "P2002") {
    return NextResponse.json(
      { error: "Já existe um registro com esse valor (ex.: usuário repetido). Altere e tente de novo." },
      { status: 409 }
    );
  }
  if (code === "P2025") {
    return NextResponse.json({ error: "Registro não encontrado. Ele pode já ter sido excluído." }, { status: 404 });
  }
  if (code === "P2003" || code === "P2014") {
    return NextResponse.json(
      { error: "Este registro está ligado a outros dados e não pode ser alterado ou excluído assim." },
      { status: 409 }
    );
  }
  if (name === "PrismaClientValidationError") {
    return NextResponse.json(
      { error: "Não foi possível salvar. Confira os campos obrigatórios (*) e os valores digitados." },
      { status: 400 }
    );
  }
  return NextResponse.json(
    { error: "Erro no servidor ao processar. Tente novamente; se continuar, avise o suporte." },
    { status: 500 }
  );
}
