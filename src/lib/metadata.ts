// Resumo do pedido guardado no `metadata` do pagamento no Mercado Pago.
// Leva só texto curto e caminhos de arquivo: nunca links assinados.
import { nomeDoItem, opcoesDoItem } from "./pricing";
import { ID_DE_IMAGEM, type ItemPedido } from "./schema";

// Margem própria e conservadora (o limite do Mercado Pago não está documentado)
export const LIMITE_METADATA = 3500; // bytes do JSON

export interface ItemResumido {
  d: string; // quantidade, produto e opções
  t?: string; // tema (pode vir encurtado)
  f?: string; // caminho do arquivo, ex.: artes/uuid.png
}

export interface MetadataPedido {
  email_cliente: string;
  nome_cliente: string;
  pedido: string;
  endereco: string;
  entrega: string;
  itens: ItemResumido[];
  itens_omitidos?: number;
}

type Cabecalho = Omit<MetadataPedido, "itens" | "itens_omitidos">;

const bytes = (valor: unknown) => new TextEncoder().encode(JSON.stringify(valor)).length;

const encurtar = (texto: string, tamanho: number) =>
  texto.length <= tamanho ? texto : `${texto.slice(0, tamanho - 1)}…`;

export function montarMetadata(cabecalho: Cabecalho, itens: ItemPedido[], bucket: string): MetadataPedido {
  const resumir = (tamanhoDoTema: number): ItemResumido[] =>
    itens.map((item) => {
      const opcoes = opcoesDoItem(item);
      return {
        d: `${item.quantidade}x ${nomeDoItem(item)}${opcoes ? ` (${opcoes})` : ""}`,
        ...(tamanhoDoTema ? { t: encurtar(item.tema, tamanhoDoTema) } : {}),
        ...(item.imagemId ? { f: `${bucket}/${item.imagemId}` } : {}),
      };
    });

  // Primeiro encurta os temas; se ainda não couber, corta itens do fim
  for (const tamanhoDoTema of [300, 80, 30, 0]) {
    const metadata = { ...cabecalho, itens: resumir(tamanhoDoTema) };
    if (bytes(metadata) <= LIMITE_METADATA) return metadata;
  }

  const todos = resumir(0);
  const metadata: MetadataPedido = { ...cabecalho, itens: [], itens_omitidos: todos.length };
  for (const item of todos) {
    const tentativa = { ...metadata, itens: [...metadata.itens, item], itens_omitidos: metadata.itens_omitidos! - 1 };
    if (bytes(tentativa) > LIMITE_METADATA) break;
    metadata.itens = tentativa.itens;
    metadata.itens_omitidos = tentativa.itens_omitidos;
  }
  return metadata;
}

// "artes/uuid.png" -> "uuid.png", ou null se não for um caminho nosso
export function idDoCaminho(caminho: unknown) {
  const id = typeof caminho === "string" ? caminho.slice(caminho.lastIndexOf("/") + 1) : "";
  return ID_DE_IMAGEM.test(id) ? id : null;
}
