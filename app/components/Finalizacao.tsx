import Image from "next/image";
import { LIMITE_AUTOMATICO } from "@/src/data/catalog";
import { formatarReais } from "@/src/lib/pricing";

const LINK_DO_FORMULARIO = "https://forms.gle/Fb9ST4xetPw8rfWx7";

export type TipoEntrega = "retirada" | "entrega";

export interface Pix {
  id: string;
  copiaCola: string;
  imagemBase64: string;
}

interface Props {
  codigo: string;
  concluido: boolean;
  tipoEntrega: TipoEntrega;
  modoOrcamento: boolean;
  faltaImagem: boolean;
  resumo: { id: string; texto: string; subtotal: number }[];
  previsaoEntrega: string;
  qtdUnidades: number;
  total: number;
  pix: Pix | null;
  carregandoPix: boolean;
  aoMudarEntrega: (tipo: TipoEntrega) => void;
  aoGerarPix: () => void;
  aoCopiar: (texto: string, aviso: string) => void;
  aoEnviarWhatsApp: () => void;
  aoNovoPedido: () => void;
}

export default function Finalizacao(props: Props) {
  const { codigo, concluido, tipoEntrega, modoOrcamento, faltaImagem, qtdUnidades, total, pix, carregandoPix } = props;

  if (concluido) {
    return (
      <div className="bg-green-50 border border-green-200 p-8 md:p-10 rounded-[2rem] max-w-2xl mx-auto shadow-2xl text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-green-400 to-emerald-600"></div>
        <div className="w-24 h-24 bg-white text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 text-5xl shadow-md">🎉</div>
        <h3 className="text-4xl font-black text-green-800 mb-4 tracking-tight">Pedido Enviado!</h3>
        <p className="text-green-700 text-lg mb-8 font-medium">Aguarde nosso retorno no WhatsApp.</p>
        <button onClick={props.aoNovoPedido} className="bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-10 rounded-2xl transition shadow-xl w-full sm:w-auto">🛍️ Fazer Novo Pedido</button>
      </div>
    );
  }

  const botaoEntrega = (tipo: TipoEntrega, rotulo: string) => (
    <button onClick={() => props.aoMudarEntrega(tipo)} aria-pressed={tipoEntrega === tipo} className={`flex-1 py-3 rounded-xl font-bold text-sm transition-all ${tipoEntrega === tipo ? "bg-white text-gray-900 shadow-md" : "text-gray-500 hover:text-gray-700"}`}>
      {rotulo}
    </button>
  );

  return (
    <>
      <h3 className="text-3xl md:text-4xl font-black uppercase text-gray-800 tracking-tight mb-8">Como deseja receber?</h3>

      <div className="max-w-xl mx-auto bg-gray-50 p-2 rounded-2xl flex mb-10 border border-gray-200">
        {botaoEntrega("retirada", "📍 Retirar Grátis")}
        {botaoEntrega("entrega", "🚚 Entrega")}
      </div>

      <div className="max-w-2xl mx-auto mb-8 text-left bg-gray-50 border border-gray-200 rounded-2xl p-5">
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Resumo do pedido</h4>
        <ul className="space-y-2 text-sm text-gray-700">
          {props.resumo.map((linha) => (
            <li key={linha.id} className="flex justify-between gap-4">
              <span className="break-words min-w-0">{linha.texto}</span>
              <strong className="whitespace-nowrap">{formatarReais(linha.subtotal)}</strong>
            </li>
          ))}
        </ul>
        <p className="flex justify-between border-t border-gray-200 mt-3 pt-3 font-black text-gray-900">
          <span>Total (sem frete)</span>
          <span>{formatarReais(total)}</span>
        </p>
        <p className="mt-3 text-sm font-bold text-blue-800">🚚 {props.previsaoEntrega}</p>
      </div>

      {modoOrcamento ? (
        <div className="bg-orange-50 p-8 rounded-3xl border border-orange-200 max-w-2xl mx-auto shadow-xl">
          <div className="text-orange-600 text-5xl mb-4">{qtdUnidades > LIMITE_AUTOMATICO ? "📦" : "🚚"}</div>
          <h4 className="text-2xl font-black text-orange-900 mb-2">Pedido sob Consulta</h4>
          <p className="text-orange-800 mb-6 font-medium">
            {qtdUnidades > LIMITE_AUTOMATICO ? `Para ${qtdUnidades} un, confirmaremos o prazo e estoque antes do pagamento.` : "Confirmaremos a disponibilidade e frete."}
          </p>
          <button onClick={props.aoEnviarWhatsApp} className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-4 rounded-xl text-lg transition shadow-lg">💬 Enviar Pedido para Análise</button>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${faltaImagem ? "md:grid-cols-3" : "md:grid-cols-2 max-w-4xl"} gap-6 mx-auto mt-4 text-left`}>
          <div className={`bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-xl ${faltaImagem ? "order-1 md:order-2 md:scale-105 z-10" : "order-1"}`}>
            <Passo numero={1} titulo="Pagamento" cor="bg-green-100 text-green-700" />
            <div className="text-center">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Total a Pagar</p>
              <p className={`font-black text-green-600 mb-6 tracking-tighter whitespace-nowrap ${faltaImagem ? "text-4xl" : "text-5xl"}`}>{formatarReais(total)}</p>
              {!pix ? (
                <button onClick={props.aoGerarPix} disabled={carregandoPix} className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-60 disabled:cursor-wait text-white font-bold py-4 rounded-xl text-lg transition shadow-lg">
                  {carregandoPix ? "Gerando..." : "Gerar PIX ⚡"}
                </button>
              ) : (
                <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                  <Image src={`data:image/png;base64,${pix.imagemBase64}`} alt="QR Code PIX" width={192} height={192} unoptimized className="mx-auto mb-4 border-4 border-white rounded-xl" />
                  <button onClick={() => props.aoCopiar(pix.copiaCola, "Código PIX copiado!")} className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3 rounded-lg text-xs uppercase transition mb-3">📋 Copiar Código</button>
                  <textarea readOnly aria-label="Código PIX copia e cola" value={pix.copiaCola} onClick={(e) => e.currentTarget.select()} className="w-full h-16 text-[10px] text-gray-500 bg-white border border-gray-200 rounded-lg p-2 font-mono resize-none focus:outline-none" />
                </div>
              )}
            </div>
          </div>

          {faltaImagem && (
            <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-lg order-2 md:order-1">
              <Passo numero={2} titulo="Artes (opcional)" cor="bg-blue-100 text-blue-700" />
              <button onClick={() => props.aoCopiar(codigo, "Copiado!")} className="w-full bg-blue-50 border border-blue-200 rounded-xl p-3 mb-4 text-center">
                <span className="block text-[10px] font-bold text-blue-500 uppercase">Seu Código (toque para copiar)</span>
                <span className="block text-2xl font-black text-blue-700 tracking-wider">{codigo}</span>
              </button>
              <p className="text-sm text-gray-500 mb-6 font-medium">Há itens sem imagem. Se quiser mandar uma arte, copie o código acima e anexe no formulário.</p>
              <a href={LINK_DO_FORMULARIO} target="_blank" rel="noopener noreferrer" className="block w-full bg-blue-600 text-white hover:bg-blue-700 font-bold py-4 rounded-xl text-center shadow-lg">📂 Abrir Formulário</a>
            </div>
          )}

          <div className={`bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-lg ${faltaImagem ? "order-3" : "order-2"}`}>
            <Passo numero={faltaImagem ? 3 : 2} titulo="WhatsApp" cor="bg-orange-100 text-brandRed" />
            <p className="text-sm text-gray-500 mb-6 font-medium">Pagou? Avise a gente para agilizar a produção!</p>
            <button onClick={props.aoEnviarWhatsApp} className="block w-full bg-brandRed text-white font-bold py-4 rounded-xl hover:bg-red-700 text-center shadow-lg">🚀 Confirmar</button>
          </div>
        </div>
      )}
    </>
  );
}

function Passo({ numero, titulo, cor }: { numero: number; titulo: string; cor: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <span className={`${cor} rounded-xl w-10 h-10 flex items-center justify-center font-black text-lg shadow-sm`}>{numero}</span>
      <h4 className="font-bold text-gray-800 text-xl">{titulo}</h4>
    </div>
  );
}
