import { describe, expect, it } from "vitest";
import { calcularPrevisaoEntrega } from "@/src/lib/entrega";
import { calcularTotal } from "@/src/lib/pricing";
import { itemSchema, type ItemPedido } from "@/src/lib/schema";

const base = { tema: "t", quantidade: 1 };
const total = (...itens: ItemPedido[]) => calcularTotal(itens.map((item) => itemSchema.parse(item)));
const b38 = (quantidade: number, holografico = false): ItemPedido => ({ ...base, produto: "button-38", quantidade, holografico });

describe("preços", () => {
  it.each([[1, 3], [3, 9], [4, 10], [9, 22.5], [10, 26], [24, 62.4], [25, 58.75], [49, 115.15], [50, 112.5], [74, 166.5], [75, 161.25], [99, 212.85], [100, 200]])(
    "button 3,8 cm: %i un = %d",
    (quantidade, esperado) => expect(total(b38(quantidade))).toBe(esperado),
  );

  it("holográfico (+25%) e faixa pela soma do carrinho", () => {
    expect(total(b38(4, true))).toBe(12.5);
    expect(total(b38(1, true))).toBe(3.75);
    expect(total(b38(2), b38(2), b38(5))).toBe(22.5);
    expect(total(b38(5), b38(5, true))).toBe(29.25);
  });

  it.each([["comum", 7, 5], ["espelho", 10, 7], ["abridor", 12, 8]] as const)("58 mm %s: varejo e atacado", (modelo, varejo, atacado) => {
    expect(total({ ...base, produto: "button-58", modelo, quantidade: 9 })).toBe(varejo * 9);
    expect(total({ ...base, produto: "button-58", modelo, quantidade: 10 })).toBe(atacado * 10);
  });

  it("58 mm soma os modelos para o atacado", () => {
    expect(total(
      { ...base, produto: "button-58", modelo: "comum", quantidade: 5 },
      { ...base, produto: "button-58", modelo: "espelho", quantidade: 5 },
    )).toBe(60);
  });

  it("preços fixos e pixel art", () => {
    expect(total({ ...base, produto: "chaveiro-botton" })).toBe(10);
    expect(total({ ...base, produto: "chaveiro-acrilico" })).toBe(5);
    expect(total({ ...base, produto: "pixel-art", tamanho: "pequeno" })).toBe(5);
    expect(total({ ...base, produto: "pixel-art", tamanho: "medio" })).toBe(7);
    expect(total({ ...base, produto: "pixel-art", tamanho: "grande" })).toBe(10);
  });

  const folhasCaderno = [50, 80, 100, 150, 180, 200] as const;
  it.each([
    ["branco", [[37, 40], [42, 45], [47, 50], [53, 56], [58, 61], [62, 65]]],
    ["pautado", [[47, 50], [54, 57], [59, 62], [63, 65], [69, 72], [73, 76]]],
  ] as const)("caderno A5, miolo %s", (miolo, tabela) => {
    tabela.forEach(([semBolso, comBolso], i) => {
      const item = { ...base, produto: "caderno-a5", miolo, folhas: folhasCaderno[i], bolso: false, holografico: false } as const;
      expect(total(item)).toBe(semBolso);
      expect(total({ ...item, bolso: true })).toBe(comBolso);
      expect(total({ ...item, bolso: true, holografico: true, quantidade: 2 })).toBe((comBolso + 5) * 2);
    });
  });

  const folhasCaderneta = [40, 80, 100, 150, 200] as const;
  it.each([["branco", [15, 20, 23, 28, 35]], ["pautado", [20, 25, 28, 33, 40]]] as const)("caderneta A6, miolo %s", (miolo, valores) => {
    folhasCaderneta.forEach((folhas, i) => expect(total({ ...base, produto: "caderneta-a6", miolo, folhas })).toBe(valores[i]));
  });

  it("recusa entradas inválidas e ignora preço enviado", () => {
    const ruins = [
      b38(0), b38(0.01), b38(-1), b38(1001), { ...base, produto: "surpresa" },
      { ...base, produto: "caderneta-a6", miolo: "branco", folhas: 50 },
      { ...base, produto: "button-58" }, { ...b38(1), tema: "  " }, { ...b38(1), imagemId: "http://mal.com/x.jpg" },
    ];
    ruins.forEach((item) => expect(itemSchema.safeParse(item).success).toBe(false));
    expect(itemSchema.parse({ ...b38(1), preco: 0.01 })).not.toHaveProperty("preco");
  });
});

describe("previsão de entrega (Fortaleza)", () => {
  it.each([
    ["segunda", "2026-12-07T15:00:00Z", "14/12"],
    ["quarta", "2026-12-09T15:00:00Z", "14/12"],
    ["sábado", "2026-12-12T15:00:00Z", "14/12"],
    ["sábado 23h30 local", "2026-12-13T02:30:00Z", "14/12"],
    ["domingo", "2026-12-13T15:00:00Z", "21/12"],
    ["domingo 23h59 local", "2026-12-14T02:59:00Z", "21/12"],
    ["segunda 00h local", "2026-12-14T03:00:00Z", "21/12"],
    ["virada de ano", "2026-12-31T15:00:00Z", "04/01"],
  ])("%s", (_dia, instante, ddmm) => {
    expect(calcularPrevisaoEntrega(new Date(instante))).toContain(`Entregas a partir da segunda-feira seguinte (${ddmm})`);
  });
});
