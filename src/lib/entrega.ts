// Previsão de entrega, sempre no calendário de Fortaleza.

export const REGRA_ENTREGA = {
  fuso: "America/Fortaleza",
  // Pedido no domingo: true pula a segunda de amanhã e vai para a da semana seguinte (8 dias).
  domingoPulaParaSemanaSeguinte: true,
  avisoDomingo: "Pedidos feitos no domingo entram na programação da semana seguinte.",
};

export function calcularPrevisaoEntrega(dataPedido: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: REGRA_ENTREGA.fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(dataPedido);
  const parte = (tipo: Intl.DateTimeFormatPartTypes) => Number(partes.find((p) => p.type === tipo)?.value);

  // A partir daqui é só conta de calendário, feita em UTC
  const data = new Date(Date.UTC(parte("year"), parte("month") - 1, parte("day")));
  const diaDaSemana = data.getUTCDay(); // 0 = domingo
  const domingo = diaDaSemana === 0;

  let dias = (8 - diaDaSemana) % 7 || 7; // próxima segunda-feira, nunca o próprio dia
  if (domingo && REGRA_ENTREGA.domingoPulaParaSemanaSeguinte) dias += 7;
  data.setUTCDate(data.getUTCDate() + dias);

  const ddmm = `${String(data.getUTCDate()).padStart(2, "0")}/${String(data.getUTCMonth() + 1).padStart(2, "0")}`;
  const mensagem = `Entregas a partir da segunda-feira seguinte (${ddmm})`;
  return domingo && REGRA_ENTREGA.avisoDomingo ? `${mensagem}. ${REGRA_ENTREGA.avisoDomingo}` : mensagem;
}
