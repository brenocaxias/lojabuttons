// Formato de um item e do pedido. Os tipos TypeScript saem destes schemas.
import { z } from "zod";
import {
  FOLHAS_CADERNETA,
  FOLHAS_CADERNO,
  MAXIMO_DE_ITENS,
  MIOLOS,
  MODELOS_58,
  QTD_MAXIMA_POR_ITEM,
  TAMANHOS_PIXEL,
} from "../data/catalog";
import { cpfValido, emailValido } from "./validacao";

export const ID_DE_IMAGEM = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/;

const comum = {
  quantidade: z.number().int().min(1).max(QTD_MAXIMA_POR_ITEM),
  tema: z.string().trim().min(1, "Descreva o tema.").max(300),
  // Só o identificador: o endereço da imagem é montado no servidor
  imagemId: z.string().regex(ID_DE_IMAGEM).optional(),
};

export const itemSchema = z.discriminatedUnion("produto", [
  z.object({ ...comum, produto: z.literal("button-38"), holografico: z.boolean() }),
  z.object({ ...comum, produto: z.literal("button-58"), modelo: z.enum(MODELOS_58) }),
  z.object({ ...comum, produto: z.literal("chaveiro-botton") }),
  z.object({ ...comum, produto: z.literal("chaveiro-acrilico") }),
  z.object({ ...comum, produto: z.literal("pixel-art"), tamanho: z.enum(TAMANHOS_PIXEL) }),
  z.object({
    ...comum,
    produto: z.literal("caderno-a5"),
    miolo: z.enum(MIOLOS),
    bolso: z.boolean(),
    folhas: z.literal(FOLHAS_CADERNO),
    holografico: z.boolean(),
  }),
  z.object({
    ...comum,
    produto: z.literal("caderneta-a6"),
    miolo: z.enum(MIOLOS),
    folhas: z.literal(FOLHAS_CADERNETA),
  }),
]);

export type ItemPedido = z.infer<typeof itemSchema>;

export const pedidoSchema = z.object({
  itens: z.array(itemSchema).min(1, "Carrinho vazio.").max(MAXIMO_DE_ITENS),
  nome: z.string().trim().min(1, "Nome inválido.").max(80, "Nome inválido."),
  email: z.string().trim().refine(emailValido, "E-mail inválido."),
  cpf: z.string().refine(cpfValido, "CPF inválido."),
  endereco: z.string().trim().min(1, "Informe cidade e bairro.").max(120),
  pedido: z.string().regex(/^#\d{4}$/, "Código do pedido inválido."),
});
