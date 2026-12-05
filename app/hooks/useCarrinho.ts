"use client";

import { useSyncExternalStore } from "react";
import { QTD_MAXIMA_POR_ITEM } from "@/src/data/catalog";
import { itemSchema, type ItemPedido } from "@/src/lib/schema";

export interface ImagemEnviada {
  id: string;
  miniatura: string; // data URL pequena, para o carrinho sobreviver ao recarregar
}

export interface ItemCarrinho {
  id: string;
  pedido: ItemPedido;
  imagem?: ImagemEnviada;
}

// Carrinho salvo no navegador. Dados pessoais de propósito não são salvos.
// v2: o formato antigo (catálogo anterior) é ignorado.
const CHAVE = "buttons-express:carrinho:v2";
const VAZIO: ItemCarrinho[] = [];
const ouvintes = new Set<() => void>();
let cache: ItemCarrinho[] | null = null;

function itemSalvoValido(item: ItemCarrinho) {
  const imagemOk =
    !item?.imagem ||
    (item.imagem.id === item.pedido?.imagemId &&
      typeof item.imagem.miniatura === "string" &&
      item.imagem.miniatura.startsWith("data:image/"));
  return typeof item?.id === "string" && itemSchema.safeParse(item.pedido).success && imagemOk;
}

function carregar(): ItemCarrinho[] {
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(CHAVE) || "[]");
    return Array.isArray(salvo) ? (salvo as ItemCarrinho[]).filter(itemSalvoValido) : VAZIO;
  } catch {
    return VAZIO;
  }
}

function ler() {
  cache ??= carregar();
  return cache;
}

function salvar(itens: ItemCarrinho[]) {
  cache = itens;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(itens));
  } catch {
    // Sem armazenamento (modo privado ou cheio): o carrinho segue só em memória
  }
  ouvintes.forEach((avisar) => avisar());
}

function assinar(avisar: () => void) {
  ouvintes.add(avisar);
  const outraAba = (evento: StorageEvent) => {
    if (evento.key !== CHAVE) return;
    cache = null;
    avisar();
  };
  window.addEventListener("storage", outraAba);
  return () => {
    ouvintes.delete(avisar);
    window.removeEventListener("storage", outraAba);
  };
}

export function useCarrinho() {
  const itens = useSyncExternalStore(assinar, ler, () => VAZIO);

  return {
    itens,
    adicionar(item: Omit<ItemCarrinho, "id">) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      salvar([...ler(), { ...item, id }]);
    },
    mudarQuantidade(id: string, quantidade: number) {
      if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > QTD_MAXIMA_POR_ITEM) return;
      salvar(ler().map((item) => (item.id === id ? { ...item, pedido: { ...item.pedido, quantidade } } : item)));
    },
    remover(id: string) {
      salvar(ler().filter((item) => item.id !== id));
    },
    limpar() {
      salvar(VAZIO);
    },
  };
}
