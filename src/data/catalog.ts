// Catálogo oficial: produtos, opções e preços. Valores em reais.
// Para mudar um preço, mude só aqui; as contas ficam em src/lib/pricing.ts.

export const LIMITE_AUTOMATICO = 50; // unidades somadas; acima disso o pedido vai para o WhatsApp
export const ACEITANDO_PEDIDOS_AUTOMATICOS: boolean = true;
export const QTD_MAXIMA_POR_ITEM = 1000;
export const MAXIMO_DE_ITENS = 50;

/* ---------- Buttons 3,8 cm: faixa pela soma de todos os buttons 3,8 cm ---------- */
export const FAIXAS_BUTTON_38 = [
  { minimo: 100, preco: 2.0 },
  { minimo: 75, preco: 2.15 },
  { minimo: 50, preco: 2.25 },
  { minimo: 25, preco: 2.35 },
  { minimo: 10, preco: 2.6 },
  { minimo: 4, preco: 2.5 },
  { minimo: 1, preco: 3.0 },
] as const;
export const HOLOGRAFICO_BUTTON_38_PERCENTUAL = 25;

/* ---------- Buttons 58 mm: varejo x atacado ---------- */
export const MINIMO_ATACADO_58 = 10;
// true: soma comum + espelho + abridor para chegar ao atacado. false: conta cada modelo separado.
export const ATACADO_SOMA_MODELOS: boolean = true;

export const MODELOS_58 = ["comum", "espelho", "abridor"] as const;
export type Modelo58 = (typeof MODELOS_58)[number];
export const BUTTON_58: Record<Modelo58, { nome: string; varejo: number; atacado: number }> = {
  comum: { nome: "Button comum", varejo: 7, atacado: 5 },
  espelho: { nome: "Button espelho", varejo: 10, atacado: 7 },
  abridor: { nome: "Abridor magnético", varejo: 12, atacado: 8 },
};

/* ---------- Preço fixo ---------- */
export const PRECO_CHAVEIRO_BOTTON = 10;
export const PRECO_CHAVEIRO_ACRILICO = 5;

export const TAMANHOS_PIXEL = ["pequeno", "medio", "grande"] as const;
export type TamanhoPixel = (typeof TAMANHOS_PIXEL)[number];
export const PIXEL_ART: Record<TamanhoPixel, { nome: string; preco: number }> = {
  pequeno: { nome: "Pequeno", preco: 5 },
  medio: { nome: "Médio", preco: 7 },
  grande: { nome: "Grande", preco: 10 },
};

/* ---------- Cadernos e cadernetas ---------- */
export const MIOLOS = ["branco", "pautado"] as const;
export type Miolo = (typeof MIOLOS)[number];
export const NOME_MIOLO: Record<Miolo, string> = { branco: "Em Branco", pautado: "Pautado" };

export const FOLHAS_CADERNO = [50, 80, 100, 150, 180, 200] as const;
export type FolhasCaderno = (typeof FOLHAS_CADERNO)[number];
export const CADERNO_A5: Record<Miolo, Record<FolhasCaderno, { semBolso: number; comBolso: number }>> = {
  branco: {
    50: { semBolso: 37, comBolso: 40 },
    80: { semBolso: 42, comBolso: 45 },
    100: { semBolso: 47, comBolso: 50 },
    150: { semBolso: 53, comBolso: 56 },
    180: { semBolso: 58, comBolso: 61 },
    200: { semBolso: 62, comBolso: 65 },
  },
  pautado: {
    50: { semBolso: 47, comBolso: 50 },
    80: { semBolso: 54, comBolso: 57 },
    100: { semBolso: 59, comBolso: 62 },
    150: { semBolso: 63, comBolso: 65 },
    180: { semBolso: 69, comBolso: 72 },
    200: { semBolso: 73, comBolso: 76 },
  },
};
export const HOLOGRAFICO_CADERNO_FIXO = 5;

export const FOLHAS_CADERNETA = [40, 80, 100, 150, 200] as const;
export type FolhasCaderneta = (typeof FOLHAS_CADERNETA)[number];
export const CADERNETA_A6: Record<Miolo, Record<FolhasCaderneta, number>> = {
  branco: { 40: 15, 80: 20, 100: 23, 150: 28, 200: 35 },
  pautado: { 40: 20, 80: 25, 100: 28, 150: 33, 200: 40 },
};

/* ---------- Vitrine ---------- */
export const PRODUTOS_IDS = [
  "button-38",
  "button-58",
  "chaveiro-botton",
  "chaveiro-acrilico",
  "pixel-art",
  "caderno-a5",
  "caderneta-a6",
] as const;
export type ProdutoId = (typeof PRODUTOS_IDS)[number];

// Formato aproximado do produto, usado na pré-visualização da imagem
export type Formato = "circulo" | "quadrado" | "retangulo";

export interface Produto {
  id: ProdutoId;
  nome: string;
  categoria: string;
  descricao: string;
  formato: Formato;
  emoji: string; // mostrado quando não há foto
  foto?: string;
}

export const PRODUTOS: Record<ProdutoId, Produto> = {
  "button-38": {
    id: "button-38",
    nome: "Button 3,8 cm",
    categoria: "Buttons",
    descricao: "Quanto mais buttons, menor o preço por unidade. Laminação holográfica opcional.",
    formato: "circulo",
    emoji: "🔘",
    foto: "/custom.jpg",
  },
  "button-58": {
    id: "button-58",
    nome: "Button 58 mm",
    categoria: "Buttons",
    descricao: "Comum, espelho ou abridor magnético. Preço de atacado a partir de 10 unidades.",
    formato: "circulo",
    emoji: "🪞",
  },
  "chaveiro-botton": {
    id: "chaveiro-botton",
    nome: "Button Chaveiro Dupla Face",
    categoria: "Chaveiros",
    descricao: "Chaveiro de button com arte dos dois lados.",
    formato: "circulo",
    emoji: "🔑",
  },
  "chaveiro-acrilico": {
    id: "chaveiro-acrilico",
    nome: "Button de Acrílico Dupla Face",
    categoria: "Chaveiros",
    descricao: "Em acrílico, com arte dos dois lados.",
    formato: "retangulo",
    emoji: "💎",
  },
  "pixel-art": {
    id: "pixel-art",
    nome: "Pixel Art",
    categoria: "Pixel Art",
    descricao: "Sua arte em pixel art, em três tamanhos.",
    formato: "quadrado",
    emoji: "👾",
  },
  "caderno-a5": {
    id: "caderno-a5",
    nome: "Caderno Personalizado A5",
    categoria: "Papelaria",
    descricao: "Capa dura, wire-o metálico e laminação fosca inclusa.",
    formato: "retangulo",
    emoji: "📔",
  },
  "caderneta-a6": {
    id: "caderneta-a6",
    nome: "Caderneta Personalizada A6",
    categoria: "Papelaria",
    descricao: "Compacta, com a capa no tema que você quiser.",
    formato: "retangulo",
    emoji: "📒",
  },
};
