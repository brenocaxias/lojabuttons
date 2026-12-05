import { PRODUTOS } from "@/src/data/catalog";
import { calcularSubtotal, calcularTotal, contarUnidades, formatarReais, nomeDoItem, opcoesDoItem } from "@/src/lib/pricing";
import type { ItemCarrinho } from "@/app/hooks/useCarrinho";
import CampoQuantidade from "./CampoQuantidade";
import PreviaImagem from "./PreviaImagem";

interface Props {
  itens: ItemCarrinho[];
  previsaoEntrega: string;
  aoMudarQuantidade: (id: string, quantidade: number) => void;
  aoRemover: (id: string) => void;
  aoFinalizar: () => void;
}

export default function Carrinho({ itens, previsaoEntrega, aoMudarQuantidade, aoRemover, aoFinalizar }: Props) {
  const pedidos = itens.map((item) => item.pedido);

  return (
    <div className="mt-6 border-t border-gray-100 pt-4 text-left">
      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">🛒 Seu carrinho</h3>

      <ul className="divide-y divide-gray-100">
        {itens.map(({ id, pedido, imagem }) => (
          <li key={id} className="py-3 flex flex-wrap items-center gap-3">
            {imagem && <PreviaImagem src={imagem.miniatura} formato={PRODUTOS[pedido.produto].formato} className="w-14" />}
            <div className="flex-1 min-w-[10rem]">
              <p className="font-bold text-gray-800">{nomeDoItem(pedido)}</p>
              {opcoesDoItem(pedido) && <p className="text-sm text-gray-600">{opcoesDoItem(pedido)}</p>}
              <p className="text-sm text-gray-500 break-words">Tema: {pedido.tema}</p>
            </div>
            <CampoQuantidade
              valor={pedido.quantidade}
              aoMudar={(quantidade) => aoMudarQuantidade(id, quantidade)}
              rotulo={`Quantidade de ${nomeDoItem(pedido)}`}
              className="w-20 p-2 rounded-lg border border-gray-200 bg-gray-50 font-bold text-center text-gray-800 outline-none focus:border-brandRed"
            />
            <p className="w-24 text-right font-bold text-gray-800">{formatarReais(calcularSubtotal(pedido, pedidos))}</p>
            <button onClick={() => aoRemover(id)} aria-label={`Remover ${nomeDoItem(pedido)}`} className="px-3 py-2 rounded-lg text-sm font-bold text-gray-500 hover:text-brandRed hover:bg-red-50 transition">
              Remover
            </button>
          </li>
        ))}
      </ul>

      <p className="bg-blue-50 text-blue-800 rounded-xl px-4 py-3 text-sm font-bold mb-4">🚚 {previsaoEntrega}</p>

      <div className="border-t border-gray-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-gray-500 font-medium">
          <strong className="text-gray-800">{contarUnidades(pedidos)} un</strong> no carrinho. Total: <strong data-total className="text-green-600 text-xl">{formatarReais(calcularTotal(pedidos))}</strong>
        </p>
        <button onClick={aoFinalizar} className="w-full sm:w-auto bg-gray-900 hover:bg-black text-white px-8 py-3 rounded-xl font-bold transition shadow-lg">
          Gerar Pedido ➔
        </button>
      </div>
    </div>
  );
}
