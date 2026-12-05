// Motor de preços, usado pelo navegador (exibição) e pelo servidor (cobrança).
// As contas são feitas em centavos para não acumular erro de ponto flutuante.
import {
  ATACADO_SOMA_MODELOS,
  BUTTON_58,
  CADERNETA_A6,
  CADERNO_A5,
  FAIXAS_BUTTON_38,
  HOLOGRAFICO_BUTTON_38_PERCENTUAL,
  HOLOGRAFICO_CADERNO_FIXO,
  MINIMO_ATACADO_58,
  NOME_MIOLO,
  PIXEL_ART,
  PRECO_CHAVEIRO_ACRILICO,
  PRECO_CHAVEIRO_BOTTON,
  PRODUTOS,
} from "../data/catalog";
import type { ItemPedido } from "./schema";

const centavos = (reais: number) => Math.round(reais * 100);

export function contarUnidades(itens: ItemPedido[]) {
  return itens.reduce((total, item) => total + item.quantidade, 0);
}

function totalDaLinha(item: ItemPedido, itens: ItemPedido[]): number {
  switch (item.produto) {
    case "button-38": {
      const soma = contarUnidades(itens.filter((i) => i.produto === "button-38"));
      const faixa = FAIXAS_BUTTON_38.find((f) => soma >= f.minimo) ?? FAIXAS_BUTTON_38[FAIXAS_BUTTON_38.length - 1];
      const base = centavos(faixa.preco) * item.quantidade;
      // Arredonda o total da linha, não o preço unitário
      return item.holografico ? Math.round((base * (100 + HOLOGRAFICO_BUTTON_38_PERCENTUAL)) / 100) : base;
    }
    case "button-58": {
      const soma = contarUnidades(
        itens.filter((i) => i.produto === "button-58" && (ATACADO_SOMA_MODELOS || i.modelo === item.modelo)),
      );
      const preco = BUTTON_58[item.modelo][soma >= MINIMO_ATACADO_58 ? "atacado" : "varejo"];
      return centavos(preco) * item.quantidade;
    }
    case "chaveiro-botton":
      return centavos(PRECO_CHAVEIRO_BOTTON) * item.quantidade;
    case "chaveiro-acrilico":
      return centavos(PRECO_CHAVEIRO_ACRILICO) * item.quantidade;
    case "pixel-art":
      return centavos(PIXEL_ART[item.tamanho].preco) * item.quantidade;
    case "caderno-a5": {
      const preco = CADERNO_A5[item.miolo][item.folhas][item.bolso ? "comBolso" : "semBolso"];
      return centavos(preco + (item.holografico ? HOLOGRAFICO_CADERNO_FIXO : 0)) * item.quantidade;
    }
    case "caderneta-a6":
      return centavos(CADERNETA_A6[item.miolo][item.folhas]) * item.quantidade;
  }
}

// Total de um item considerando o carrinho inteiro (faixas e atacado)
export function calcularSubtotal(item: ItemPedido, itens: ItemPedido[]) {
  return totalDaLinha(item, itens) / 100;
}

export function calcularTotal(itens: ItemPedido[]) {
  return itens.reduce((total, item) => total + totalDaLinha(item, itens), 0) / 100;
}

export function formatarReais(valor: number) {
  return `R$ ${valor.toFixed(2).replace(".", ",")}`;
}

export function nomeDoItem(item: ItemPedido) {
  const nome = PRODUTOS[item.produto].nome;
  if (item.produto === "button-58") return `${nome} - ${BUTTON_58[item.modelo].nome}`;
  if (item.produto === "pixel-art") return `${nome} ${PIXEL_ART[item.tamanho].nome}`;
  return nome;
}

export function opcoesDoItem(item: ItemPedido) {
  switch (item.produto) {
    case "button-38":
      return item.holografico ? "Laminação holográfica" : "";
    case "caderno-a5":
      return [
        `Miolo ${NOME_MIOLO[item.miolo]}`,
        `${item.folhas} folhas`,
        item.bolso ? "Com bolso" : "Sem bolso",
        item.holografico ? "Laminação holográfica" : "",
      ].filter(Boolean).join(", ");
    case "caderneta-a6":
      return `Miolo ${NOME_MIOLO[item.miolo]}, ${item.folhas} folhas`;
    default:
      return "";
  }
}

// Uma linha de texto por item, para e-mails, WhatsApp e Mercado Pago
export function descreverItem(item: ItemPedido) {
  const opcoes = opcoesDoItem(item);
  return `${item.quantidade}x ${nomeDoItem(item)}${opcoes ? ` (${opcoes})` : ""} - Tema: ${item.tema}`;
}
