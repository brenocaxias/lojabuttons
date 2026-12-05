import { useState } from "react";
import { QTD_MAXIMA_POR_ITEM } from "@/src/data/catalog";

interface Props {
  valor: number;
  aoMudar: (quantidade: number) => void;
  rotulo: string;
  className: string;
}

export default function CampoQuantidade({ valor, aoMudar, rotulo, className }: Props) {
  // Texto em edição; null quando o campo mostra o valor atual
  const [rascunho, setRascunho] = useState<string | null>(null);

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
