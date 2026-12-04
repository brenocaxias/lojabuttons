import { useState } from "react";
import { QTD_MAXIMA_POR_ITEM, TABELA_SURPRESA, type TipoProduto } from "@/lib/pedido";

interface Props {
  tipo: TipoProduto;
  valor: number;
  aoMudar: (quantidade: number) => void;
  rotulo: string;
  className: string;
}

// Kits: lista fechada. Personalizado: número livre entre 1 e o máximo.
export default function SeletorQuantidade({ tipo, valor, aoMudar, rotulo, className }: Props) {
  // Texto em edição; null quando o campo mostra o valor atual
  const [rascunho, setRascunho] = useState<string | null>(null);

  if (tipo === "surpresa") {
    const opcoes = Object.keys(TABELA_SURPRESA).map(Number);
    return (
      <select aria-label={rotulo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} className={`cursor-pointer ${className}`}>
        {opcoes.map((qtd) => (
          <option key={qtd} value={qtd}>{qtd} {qtd === 1 ? "Kit" : "Kits"}</option>
        ))}
      </select>
    );
  }

  return (
    <input
      type="number"
      inputMode="numeric"
      min={1}
      max={QTD_MAXIMA_POR_ITEM}
      aria-label={rotulo}
      value={rascunho ?? valor}
      onChange={(e) => {
        setRascunho(e.target.value);
        const numero = Math.floor(Number(e.target.value));
        if (numero >= 1) aoMudar(Math.min(numero, QTD_MAXIMA_POR_ITEM));
      }}
      onBlur={() => setRascunho(null)}
      className={className}
    />
  );
}
