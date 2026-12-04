"use client";

import { useSyncExternalStore } from "react";
import { itemValido, quantidadeValida, type ItemPedido } from "@/lib/pedido";

export interface ItemCarrinho extends ItemPedido {
  id: string;
  nome: string;
  detalhes: string;
}

// Carrinho salvo no navegador, para não se perder ao recarregar a página.
// Dados pessoais (nome, CPF, e-mail) de propósito não são salvos.
const CHAVE = "buttons-express:carrinho";
const VAZIO: ItemCarrinho[] = [];
const ouvintes = new Set<() => void>();
let cache: ItemCarrinho[] | null = null;

function carregar(): ItemCarrinho[] {
  try {
    const salvo: unknown = JSON.parse(localStorage.getItem(CHAVE) || "[]");
    if (!Array.isArray(salvo)) return VAZIO;
    return salvo.filter(
      (item): item is ItemCarrinho =>
        itemValido(item) &&
        ["id", "nome", "detalhes"].every((campo) => typeof (item as unknown as Record<string, unknown>)[campo] === "string"),
    );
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
    // Sem armazenamento (modo privado): o carrinho segue só em memória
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
      if (!quantidadeValida(quantidade)) return;
      salvar(ler().map((item) => (item.id === id ? { ...item, quantidade } : item)));
    },
    remover(id: string) {
      salvar(ler().filter((item) => item.id !== id));
    },
    limpar() {
      salvar(VAZIO);
    },
  };
}
