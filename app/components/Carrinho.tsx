import { calcularTotal, contarBotoes, formatarReais } from "@/lib/pedido";
import type { ItemCarrinho } from "@/app/hooks/useCarrinho";
import SeletorQuantidade from "./SeletorQuantidade";

interface Props {
  itens: ItemCarrinho[];
  aoMudarQuantidade: (id: string, quantidade: number) => void;
  aoRemover: (id: string) => void;
  aoFinalizar: () => void;
}

export default function Carrinho({ itens, aoMudarQuantidade, aoRemover, aoFinalizar }: Props) {
  return (
    <div className="mt-6 border-t border-gray-100 pt-4 text-left">
      <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">🛒 Seu carrinho</h3>

      <ul className="divide-y divide-gray-100">
        {itens.map((item) => (
          <li key={item.id} className="py-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[12rem]">
              <p className="font-bold text-gray-800">{item.nome}</p>
              <p className="text-sm text-gray-500 break-words">{item.detalhes}</p>
            </div>
            <SeletorQuantidade
              tipo={item.tipo}
              valor={item.quantidade}
              aoMudar={(quantidade) => aoMudarQuantidade(item.id, quantidade)}
              rotulo={`Quantidade de ${item.nome}`}
              className="w-24 p-2 rounded-lg border border-gray-200 bg-gray-50 font-bold text-center text-gray-800 outline-none focus:border-brandRed"
            />
            <button onClick={() => aoRemover(item.id)} aria-label={`Remover ${item.nome}`} className="px-3 py-2 rounded-lg text-sm font-bold text-gray-500 hover:text-brandRed hover:bg-red-50 transition">
              Remover
            </button>
          </li>
        ))}
      </ul>

      <div className="border-t border-gray-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-gray-500 font-medium">
          <strong className="text-gray-800">{contarBotoes(itens)} un</strong> no carrinho. Total: <strong className="text-green-600 text-xl">{formatarReais(calcularTotal(itens))}</strong>
        </p>
        <button onClick={aoFinalizar} className="w-full sm:w-auto bg-gray-900 hover:bg-black text-white px-8 py-3 rounded-xl font-bold transition shadow-lg">
          Gerar Pedido ➔
        </button>
      </div>
    </div>
  );
}
