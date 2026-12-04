// Regras de negócio usadas pelo navegador (exibição) e pelo servidor (cobrança).

export const ACEITANDO_PEDIDOS_AUTOMATICOS: boolean = true;
export const LIMITE_AUTOMATICO = 50; // em buttons
export const QTD_BOTOES_NO_KIT = 5;
export const QTD_MAXIMA_POR_ITEM = 1000;

export const TABELA_SURPRESA: Record<number, number> = {
  1: 12, 2: 24, 3: 34, 4: 44, 5: 46,
};

export type TipoProduto = "personalizado" | "surpresa";

export interface ItemPedido {
  tipo: TipoProduto;
  quantidade: number; // kits para "surpresa", buttons para "personalizado"
}

export function quantidadeValida(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor >= 1 && valor <= QTD_MAXIMA_POR_ITEM;
}

export function itemValido(item: unknown): item is ItemPedido {
  if (!item || typeof item !== "object") return false;
  const { tipo, quantidade } = item as Record<string, unknown>;
  return (tipo === "personalizado" || tipo === "surpresa") && quantidadeValida(quantidade);
}

export function contarBotoes(itens: ItemPedido[]) {
  return itens.reduce(
    (total, item) => total + item.quantidade * (item.tipo === "surpresa" ? QTD_BOTOES_NO_KIT : 1),
    0,
  );
}

// Desconto por volume: soma as quantidades de cada tipo no carrinho inteiro.
export function calcularTotal(itens: ItemPedido[]) {
  let qtdNormal = 0;
  let qtdSurpresa = 0;
  itens.forEach((item) => {
    if (item.tipo === "surpresa") qtdSurpresa += item.quantidade;
    else qtdNormal += item.quantidade;
  });

  let precoUnitario = 3.0;
  if (qtdNormal >= 100) precoUnitario = 2.0;
  else if (qtdNormal >= 75) precoUnitario = 2.15;
  else if (qtdNormal >= 50) precoUnitario = 2.25;
  else if (qtdNormal >= 25) precoUnitario = 2.35;
  else if (qtdNormal >= 10) precoUnitario = 2.6;

  const totalSurpresa = qtdSurpresa > 0 ? TABELA_SURPRESA[qtdSurpresa] || qtdSurpresa * 12 : 0;

  return Math.round((qtdNormal * precoUnitario + totalSurpresa) * 100) / 100;
}

export function formatarReais(valor: number) {
  return `R$ ${valor.toFixed(2).replace(".", ",")}`;
}
