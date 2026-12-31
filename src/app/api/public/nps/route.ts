import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Pesquisa NPS pública: o link vai para o cliente (WhatsApp/e-mail) e
 * NÃO pede login. Só expõe o nome da campanha/unidade e grava a
 * resposta na campanha certa. Nada de dado de outros clientes.
 */

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("campanha") || "";
  if (!id) return NextResponse.json({ error: "Pesquisa não informada." }, { status: 400 });
  const survey = await prisma.npsSurvey.findUnique({
    where: { id },
    select: { id: true, campaign: true, unit: { select: { name: true } } },
  }).catch(() => null);
  if (!survey) return NextResponse.json({ error: "Pesquisa não encontrada ou encerrada." }, { status: 404 });
  return NextResponse.json({ campaign: survey.campaign, unitName: survey.unit?.name ?? "Oraldents" });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const surveyId = typeof body?.campanha === "string" ? body.campanha : "";
  const score = Number(body?.score);
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  const comment = typeof body?.comment === "string" ? body.comment.trim().slice(0, 1000) : "";
  if (!surveyId) return NextResponse.json({ error: "Pesquisa não informada." }, { status: 400 });
  if (!Number.isInteger(score) || score < 0 || score > 10) {
    return NextResponse.json({ error: "Escolha uma nota de 0 a 10." }, { status: 400 });
  }
  const survey = await prisma.npsSurvey.findUnique({ where: { id: surveyId }, select: { id: true } }).catch(() => null);
  if (!survey) return NextResponse.json({ error: "Pesquisa não encontrada ou encerrada." }, { status: 404 });
  await prisma.npsResponse.create({
    data: {
      surveyId,
      participantName: name || "Cliente (link da campanha)",
      score,
      comment: comment || null,
      origin: "Link da campanha",
    },
  });
  return NextResponse.json({ ok: true });
}
