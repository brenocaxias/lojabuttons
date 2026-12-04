import { useState } from "react";
import Image from "next/image";
import type { TipoProduto } from "@/lib/pedido";
import type { ItemCarrinho } from "@/app/hooks/useCarrinho";
import SeletorQuantidade from "./SeletorQuantidade";

export interface Produto {
  id: number;
  nome: string;
  categoria: string;
  descricao: string;
  imagem: string;
  tipo: TipoProduto;
  destaque: boolean;
}

interface Props {
  produto: Produto;
  aoComprar: (item: Omit<ItemCarrinho, "id">) => void;
  aoErro: (mensagem: string) => void;
}

export default function ProdutoCard({ produto, aoComprar, aoErro }: Props) {
  const [quantidade, setQuantidade] = useState(1);
  const [textoCliente, setTextoCliente] = useState("");
  const isSurpresa = produto.tipo === "surpresa";
  const idTexto = `descricao-${produto.id}`;

  // Classes completas para o Tailwind conseguir detectá-las
  const cores = isSurpresa
    ? {
        botao: "bg-purple-600 hover:bg-purple-700",
        texto: "text-purple-600",
        borda: "hover:border-purple-600",
        fundo: "bg-purple-50",
        foco: "focus:border-purple-600 focus:ring-purple-600",
        selo: "bg-purple-600",
      }
    : {
        botao: "bg-brandRed hover:bg-red-700",
        texto: "text-brandRed",
        borda: "hover:border-brandRed",
        fundo: "bg-red-50",
        foco: "focus:border-brandRed focus:ring-brandRed",
        selo: "bg-brandRed",
      };

  const handleCompra = () => {
    if (!textoCliente.trim()) {
      aoErro("Ops! Escreva o tema ou descrição antes de adicionar.");
      return;
    }
    aoComprar({
      nome: produto.nome,
      tipo: produto.tipo,
      quantidade,
      detalhes: `[Nota: ${textoCliente.trim()}]`,
    });
    setTextoCliente("");
    setQuantidade(1);
  };

  return (
    <div className={`bg-white rounded-2xl shadow-xl overflow-hidden border-2 border-transparent ${cores.borda} transition flex flex-col h-full group transform hover:-translate-y-1 duration-300`}>
      <div className={`${cores.fundo} h-56 flex items-center justify-center p-6 relative overflow-hidden`}>
        <div className={`absolute inset-0 opacity-10 ${cores.selo} rounded-full blur-3xl transform scale-150`}></div>
        <Image src={produto.imagem} alt={produto.nome} fill sizes="(min-width: 768px) 500px, 100vw" className="object-contain p-4 group-hover:scale-110 transition duration-500 z-10" />
        {produto.destaque && (
          <span className={`absolute top-4 right-4 ${cores.selo} text-white text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full shadow-lg z-20`}>
            {isSurpresa ? "✨ Mágica" : "Destaque"}
          </span>
        )}
      </div>

      <div className="p-6 md:p-8 flex flex-col flex-grow gap-5">
        <div>
          <span className={`text-xs font-bold ${cores.texto} uppercase tracking-widest`}>{produto.categoria}</span>
          <h3 className="text-2xl font-black text-gray-900 leading-tight mt-2 mb-3">{produto.nome}</h3>
          <p className="text-gray-500 text-sm leading-relaxed font-medium">{produto.descricao}</p>
        </div>

        <div className="border-t border-gray-100 my-1"></div>

        <div>
          <label htmlFor={idTexto} className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-2">{isSurpresa ? "1. Qual o tema?" : "1. Descreva o pedido:"}</label>
          <textarea id={idTexto} rows={2} maxLength={300} value={textoCliente} onChange={(e) => setTextoCliente(e.target.value)} className={`w-full p-3 rounded-xl border border-gray-200 bg-gray-50 ${cores.foco} focus:bg-white focus:ring-2 outline-none text-base md:text-sm resize-none transition`} placeholder={isSurpresa ? "Ex: Animes anos 90..." : "Ex: Logo da empresa..."} />
        </div>

        <div>
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-2">Quantidade:</span>
          <SeletorQuantidade
            tipo={produto.tipo}
            valor={quantidade}
            aoMudar={setQuantidade}
            rotulo={`Quantidade de ${produto.nome}`}
            className={`w-full p-3 rounded-xl border border-gray-200 bg-gray-50 font-bold text-center text-lg text-gray-800 outline-none focus:ring-1 ${cores.foco} focus:bg-white transition`}
          />
        </div>

        <div className="mt-auto pt-4">
          <button onClick={handleCompra} className={`${cores.botao} text-white px-8 py-4 rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl active:scale-95 flex items-center gap-2 w-full justify-center`}>
            {isSurpresa && <span>✨</span>} Adicionar
          </button>
        </div>
      </div>
    </div>
  );
}
