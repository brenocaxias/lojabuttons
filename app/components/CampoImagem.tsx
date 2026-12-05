import { useEffect, useRef, useState } from "react";
import type { Formato } from "@/src/data/catalog";
import type { ImagemEnviada } from "@/app/hooks/useCarrinho";
import { TAMANHO_MAXIMO_IMAGEM, TIPOS_DE_IMAGEM, tipoPermitido } from "@/src/lib/imagem";
import { criarMiniatura, enviarImagem } from "./enviarImagem";
import PreviaImagem from "./PreviaImagem";

interface Props {
  id: string;
  formato: Formato;
  aoMudar: (imagem: ImagemEnviada | undefined) => void;
  aoMudarEnvio: (enviando: boolean) => void;
  aoErro: (mensagem: string) => void;
}

export default function CampoImagem({ id, formato, aoMudar, aoMudarEnvio, aoErro }: Props) {
  const [previa, setPrevia] = useState("");
  const [enviando, setEnviando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  // Libera a memória da prévia anterior
  useEffect(() => () => {
    if (previa) URL.revokeObjectURL(previa);
  }, [previa]);

  function limpar() {
    setPrevia("");
    aoMudar(undefined);
    if (campo.current) campo.current.value = "";
  }

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    if (!tipoPermitido(arquivo.type) || arquivo.size > TAMANHO_MAXIMO_IMAGEM) {
      limpar();
      aoErro("Envie uma imagem JPG, PNG ou WEBP de até 10 MB.");
      return;
    }

    setPrevia(URL.createObjectURL(arquivo)); // prévia imediata, antes do envio terminar
    aoMudar(undefined);
    setEnviando(true);
    aoMudarEnvio(true);
    try {
      const miniatura = await criarMiniatura(arquivo);
      const enviada = await enviarImagem(arquivo);
      aoMudar({ ...enviada, miniatura });
    } catch (error) {
      limpar();
      aoErro(error instanceof Error ? error.message : "Não foi possível enviar a imagem.");
    } finally {
      setEnviando(false);
      aoMudarEnvio(false);
    }
  }

  return (
    <div>
      <label htmlFor={id} className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-2">Sua imagem (opcional)</label>
      <input
        ref={campo}
        id={id}
        type="file"
        accept={Object.keys(TIPOS_DE_IMAGEM).join(",")}
        disabled={enviando}
        onChange={(e) => escolher(e.target.files?.[0])}
        className="block w-full text-sm text-gray-500 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-900 file:px-4 file:py-2 file:font-bold file:text-white"
      />
      <p className="text-[11px] text-gray-500 mt-1">JPG, PNG ou WEBP, até 10 MB.</p>

      {previa && (
        <div className="mt-3 flex items-center gap-4">
          <PreviaImagem src={previa} formato={formato} className="w-28" />
          <div className="text-sm">
            <p aria-live="polite" className="font-bold text-gray-700">{enviando ? "Enviando..." : "Imagem pronta ✓"}</p>
            <p className="text-gray-500 text-xs mb-1">Prévia aproximada do formato.</p>
            {!enviando && (
              <button type="button" onClick={limpar} className="font-bold text-brandRed">Trocar ou remover</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
