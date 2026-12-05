// Lado do navegador do envio de imagens.
import { TAMANHO_MAXIMO_ENVIO_DIRETO } from "@/src/lib/imagem";

interface Resposta {
  status: "sucesso" | "erro" | "direto" | "assinado";
  mensagem?: string;
  id?: string;
  urlEnvio?: string;
}

async function chamar(init: RequestInit): Promise<Resposta> {
  const resposta = await fetch("/api/upload", init);
  const dados: Resposta = await resposta.json().catch(() => ({ status: "erro" }));
  if (dados.status === "erro") throw new Error(dados.mensagem || "Não foi possível enviar a imagem.");
  return dados;
}

const json = (corpo: object) => ({ headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });

export async function enviarImagem(arquivo: File): Promise<{ id: string }> {
  if (arquivo.size > TAMANHO_MAXIMO_ENVIO_DIRETO) {
    const plano = await chamar({ method: "POST", ...json({ tipo: arquivo.type, tamanho: arquivo.size }) });
    if (plano.status === "assinado") {
      const envio = await fetch(plano.urlEnvio!, { method: "PUT", headers: { "Content-Type": arquivo.type }, body: arquivo });
      if (!envio.ok) throw new Error("Não foi possível enviar a imagem.");
      const conferido = await chamar({ method: "PATCH", ...json({ id: plano.id }) });
      return { id: conferido.id! };
    }
  }

  const formulario = new FormData();
  formulario.set("arquivo", arquivo);
  const dados = await chamar({ method: "POST", body: formulario });
  return { id: dados.id! };
}

// Miniatura leve (JPEG) para o carrinho
export async function criarMiniatura(arquivo: File) {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 160 / Math.max(imagem.width, imagem.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(imagem.width * escala));
  tela.height = Math.max(1, Math.round(imagem.height * escala));
  const contexto = tela.getContext("2d")!;
  contexto.fillStyle = "#fff"; // fundo para PNG transparente
  contexto.fillRect(0, 0, tela.width, tela.height);
  contexto.drawImage(imagem, 0, 0, tela.width, tela.height);
  imagem.close();
  return tela.toDataURL("image/jpeg", 0.8);
}
