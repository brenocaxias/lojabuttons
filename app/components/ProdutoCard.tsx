import { useState } from "react";
import Image from "next/image";
import {
  BUTTON_58,
  CADERNETA_A6,
  CADERNO_A5,
  FAIXAS_BUTTON_38,
  FOLHAS_CADERNETA,
  FOLHAS_CADERNO,
  HOLOGRAFICO_BUTTON_38_PERCENTUAL,
  HOLOGRAFICO_CADERNO_FIXO,
  MINIMO_ATACADO_58,
  MIOLOS,
  MODELOS_58,
  NOME_MIOLO,
  PIXEL_ART,
  PRECO_CHAVEIRO_ACRILICO,
  PRECO_CHAVEIRO_BOTTON,
  TAMANHOS_PIXEL,
  type Produto,
  type ProdutoId,
} from "@/src/data/catalog";
import { formatarReais } from "@/src/lib/pricing";
import { itemSchema } from "@/src/lib/schema";
import type { ImagemEnviada, ItemCarrinho } from "@/app/hooks/useCarrinho";
import CampoImagem from "./CampoImagem";
import CampoQuantidade from "./CampoQuantidade";

interface Props {
  produto: Produto;
  aoComprar: (item: Omit<ItemCarrinho, "id">) => void;
  aoErro: (mensagem: string) => void;
}

interface Opcao {
  campo: "modelo" | "tamanho" | "miolo" | "folhas" | "bolso";
  rotulo: string;
  valores: { valor: string; texto: string }[];
}

const opcaoMiolo: Opcao = { campo: "miolo", rotulo: "Miolo", valores: MIOLOS.map((m) => ({ valor: m, texto: NOME_MIOLO[m] })) };
const opcaoFolhas = (folhas: readonly number[]): Opcao => ({
  campo: "folhas",
  rotulo: "Folhas",
  valores: folhas.map((f) => ({ valor: String(f), texto: `${f} folhas` })),
});

// Opções obrigatórias de cada produto
const OPCOES: Record<ProdutoId, Opcao[]> = {
  "button-38": [],
  "button-58": [{ campo: "modelo", rotulo: "Modelo", valores: MODELOS_58.map((m) => ({ valor: m, texto: BUTTON_58[m].nome })) }],
  "chaveiro-botton": [],
  "chaveiro-acrilico": [],
  "pixel-art": [{
    campo: "tamanho",
    rotulo: "Tamanho",
    valores: TAMANHOS_PIXEL.map((t) => ({ valor: t, texto: `${PIXEL_ART[t].nome} - ${formatarReais(PIXEL_ART[t].preco)}` })),
  }],
  "caderno-a5": [
    opcaoMiolo,
    { campo: "bolso", rotulo: "Bolso interno", valores: [{ valor: "nao", texto: "Sem bolso" }, { valor: "sim", texto: "Com bolso" }] },
    opcaoFolhas(FOLHAS_CADERNO),
  ],
  "caderneta-a6": [opcaoMiolo, opcaoFolhas(FOLHAS_CADERNETA)],
};

const HOLOGRAFICO: Partial<Record<ProdutoId, string>> = {
  "button-38": `Laminação holográfica (+${HOLOGRAFICO_BUTTON_38_PERCENTUAL}%)`,
  "caderno-a5": `Laminação holográfica (+ ${formatarReais(HOLOGRAFICO_CADERNO_FIXO)} por caderno)`,
};

const menorPreco = (valores: number[]) => `A partir de ${formatarReais(Math.min(...valores))}`;
const PRECO_INICIAL: Record<ProdutoId, string> = {
  "button-38": menorPreco(FAIXAS_BUTTON_38.map((f) => f.preco)),
  "button-58": menorPreco(MODELOS_58.map((m) => BUTTON_58[m].atacado)),
  "chaveiro-botton": formatarReais(PRECO_CHAVEIRO_BOTTON),
  "chaveiro-acrilico": formatarReais(PRECO_CHAVEIRO_ACRILICO),
  "pixel-art": menorPreco(TAMANHOS_PIXEL.map((t) => PIXEL_ART[t].preco)),
  "caderno-a5": menorPreco(FOLHAS_CADERNO.map((f) => CADERNO_A5.branco[f].semBolso)),
  "caderneta-a6": menorPreco(FOLHAS_CADERNETA.map((f) => CADERNETA_A6.branco[f])),
};

function TabelaDePrecos({ id }: { id: ProdutoId }) {
  let linhas: string[];
  if (id === "button-38") {
    const crescente = [...FAIXAS_BUTTON_38].reverse();
    linhas = crescente.map((f, i) => {
      const proxima = crescente[i + 1];
      return `${proxima ? `${f.minimo} a ${proxima.minimo - 1}` : `${f.minimo} ou mais`} un: ${formatarReais(f.preco)} cada`;
    });
  } else if (id === "button-58") {
    linhas = MODELOS_58.map(
      (m) => `${BUTTON_58[m].nome}: ${formatarReais(BUTTON_58[m].varejo)} | ${MINIMO_ATACADO_58}+ un: ${formatarReais(BUTTON_58[m].atacado)}`,
    );
  } else return null;

  return (
    <details className="text-sm text-gray-600">
      <summary className="cursor-pointer font-bold text-gray-700">Ver preços por quantidade</summary>
      <ul className="mt-2 space-y-1">
        {linhas.map((linha) => <li key={linha}>{linha}</li>)}
      </ul>
    </details>
  );
}

const classeCampo = "w-full p-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-800 outline-none focus:border-brandRed focus:ring-1 focus:ring-brandRed focus:bg-white transition";

export default function ProdutoCard({ produto, aoComprar, aoErro }: Props) {
  const [quantidade, setQuantidade] = useState(1);
  const [tema, setTema] = useState("");
  const [escolhas, setEscolhas] = useState<Partial<Record<Opcao["campo"], string>>>({});
  const [holografico, setHolografico] = useState(false);
  const [imagem, setImagem] = useState<ImagemEnviada>();
  const [enviando, setEnviando] = useState(false);
  const [versao, setVersao] = useState(0); // troca para esvaziar o campo de imagem

  function adicionar() {
    const faltando = OPCOES[produto.id].find((opcao) => !escolhas[opcao.campo]);
    if (faltando) return aoErro(`Escolha: ${faltando.rotulo}.`);
    if (!tema.trim()) return aoErro("Ops! Escreva o tema desejado antes de adicionar.");

    const item = itemSchema.safeParse({
      produto: produto.id,
      quantidade,
      tema,
      imagemId: imagem?.id,
      modelo: escolhas.modelo,
      tamanho: escolhas.tamanho,
      miolo: escolhas.miolo,
      folhas: escolhas.folhas ? Number(escolhas.folhas) : undefined,
      bolso: escolhas.bolso === "sim",
      holografico,
    });
    if (!item.success) return aoErro("Confira as opções do produto.");

    aoComprar({ pedido: item.data, imagem });
    setQuantidade(1);
    setTema("");
    setEscolhas({});
    setHolografico(false);
    setImagem(undefined);
    setVersao((v) => v + 1);
  }

  return (
    <article className="bg-white rounded-2xl shadow-xl overflow-hidden border-2 border-transparent hover:border-brandRed transition flex flex-col h-full">
      <div className="bg-red-50 h-40 relative flex items-center justify-center">
        {produto.foto ? (
          <Image src={produto.foto} alt={produto.nome} fill sizes="(min-width: 1024px) 330px, (min-width: 640px) 50vw, 100vw" className="object-contain p-4" />
        ) : (
          <span aria-hidden className="text-7xl">{produto.emoji}</span>
        )}
      </div>

      <div className="p-6 flex flex-col flex-grow gap-4">
        <div>
          <span className="text-xs font-bold text-brandRed uppercase tracking-widest">{produto.categoria}</span>
          <h3 className="text-xl font-black text-gray-900 leading-tight mt-1 mb-2">{produto.nome}</h3>
          <p className="text-gray-500 text-sm font-medium">{produto.descricao}</p>
          <p className="text-green-600 font-black mt-2">{PRECO_INICIAL[produto.id]}</p>
        </div>

        <TabelaDePrecos id={produto.id} />

        {OPCOES[produto.id].map((opcao) => (
          <label key={opcao.campo} className="block">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">{opcao.rotulo}</span>
            <select
              value={escolhas[opcao.campo] ?? ""}
              onChange={(e) => setEscolhas({ ...escolhas, [opcao.campo]: e.target.value })}
              className={`cursor-pointer ${classeCampo}`}
            >
              <option value="" disabled>Selecione</option>
              {opcao.valores.map((v) => <option key={v.valor} value={v.valor}>{v.texto}</option>)}
            </select>
          </label>
        ))}

        {HOLOGRAFICO[produto.id] && (
          <label className="flex items-center gap-2 text-sm font-bold text-gray-700 cursor-pointer">
            <input type="checkbox" checked={holografico} onChange={(e) => setHolografico(e.target.checked)} className="w-5 h-5 accent-brandRed" />
            {HOLOGRAFICO[produto.id]}
          </label>
        )}

        <label className="block">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-wide block mb-1">Tema desejado</span>
          <textarea rows={2} maxLength={300} value={tema} onChange={(e) => setTema(e.target.value)} className={`resize-none text-base md:text-sm ${classeCampo}`} placeholder="Ex: Animes anos 90, logo da empresa..." />
        </label>

        <CampoImagem key={versao} id={`imagem-${produto.id}`} formato={produto.formato} aoMudar={setImagem} aoMudarEnvio={setEnviando} aoErro={aoErro} />

        <div className="mt-auto pt-2 flex gap-3">
          <CampoQuantidade valor={quantidade} aoMudar={setQuantidade} rotulo={`Quantidade de ${produto.nome}`} className={`!w-24 text-center font-bold text-lg ${classeCampo}`} />
          <button onClick={adicionar} disabled={enviando} className="flex-1 bg-brandRed hover:bg-red-700 disabled:opacity-60 disabled:cursor-wait text-white py-3 rounded-2xl font-bold transition-all shadow-lg active:scale-95">
            {enviando ? "Enviando imagem..." : "Adicionar"}
          </button>
        </div>
      </div>
    </article>
  );
}
