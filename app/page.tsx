"use client";

import { useRef, useState } from "react";
import Carrinho from "./components/Carrinho";
import DadosCliente, { type Cliente } from "./components/DadosCliente";
import Finalizacao, { type Pix, type TipoEntrega } from "./components/Finalizacao";
import Galeria from "./components/Galeria";
import Navbar from "./components/Navbar";
import ProdutoCard, { type Produto } from "./components/ProdutoCard";
import { useCarrinho, type ItemCarrinho } from "./hooks/useCarrinho";
import {
  ACEITANDO_PEDIDOS_AUTOMATICOS,
  LIMITE_AUTOMATICO,
  calcularTotal,
  contarBotoes,
  formatarReais,
} from "@/lib/pedido";
import { cpfValido, emailValido } from "@/lib/validacao";

const NUMERO_WHATSAPP = "5588997274467";

const produtos: Produto[] = [
  {
    id: 1,
    nome: "Encomenda Personalizada",
    categoria: "Você Manda, a Gente Faz!",
    descricao: "Envie sua arte, foto ou logo e transformamos em buttons incríveis.",
    imagem: "/custom.jpg",
    tipo: "personalizado",
    destaque: false,
  },
  {
    id: 2,
    nome: "Caixinha Surpresa",
    categoria: "Kit Mágico (5 Buttons)",
    descricao: "Um kit com 5 buttons surpresa. Quanto mais kits você leva, maior o desconto!",
    imagem: "/imagemcaixasurpresa.jpg",
    tipo: "surpresa",
    destaque: true,
  },
];

function rolarPara(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export default function Home() {
  const carrinho = useCarrinho();
  const itens = carrinho.itens;

  const [cliente, setCliente] = useState<Cliente>({ nome: "", email: "", cpf: "", endereco: "" });
  const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega>("retirada");
  const [codigo, setCodigo] = useState("");
  const [toast, setToast] = useState<{ msg: string; tipo: "sucesso" | "erro" } | null>(null);
  const [carregandoPix, setCarregandoPix] = useState(false);
  const [pixGerado, setPixGerado] = useState<(Pix & { chave: string }) | null>(null);
  const [concluido, setConcluido] = useState(false);
  const timerToast = useRef<ReturnType<typeof setTimeout>>(undefined);

  const qtdBotoes = contarBotoes(itens);
  const total = calcularTotal(itens);
  const temPersonalizado = itens.some((item) => item.tipo === "personalizado");
  const modoOrcamento = tipoEntrega === "entrega" || !ACEITANDO_PEDIDOS_AUTOMATICOS || qtdBotoes > LIMITE_AUTOMATICO;

  // Um PIX só vale para o carrinho e os dados com que foi gerado: se algo mudar, ele some.
  const chavePedido = JSON.stringify([
    codigo,
    itens.map((item) => [item.tipo, item.quantidade]),
    cliente.nome,
    cliente.email,
    cliente.cpf,
  ]);
  const pix = pixGerado?.chave === chavePedido ? pixGerado : null;

  function mostrarAviso(msg: string, tipo: "sucesso" | "erro") {
    clearTimeout(timerToast.current);
    setToast({ msg, tipo });
    timerToast.current = setTimeout(() => setToast(null), 3000);
  }

  function adicionarAoCarrinho(item: Omit<ItemCarrinho, "id">) {
    carrinho.adicionar(item);
    setConcluido(false);
    mostrarAviso(`+ ${item.quantidade}x ${item.nome} adicionado!`, "sucesso");
  }

  function validarDados() {
    if (!cliente.nome.trim() || !cliente.email.trim() || !cliente.cpf.trim() || !cliente.endereco.trim()) {
      return "Preencha todos os dados e o endereço!";
    }
    if (!emailValido(cliente.email.trim())) return "Confira o e-mail digitado.";
    if (!cpfValido(cliente.cpf)) return "CPF inválido. Confira os números.";
    return null;
  }

  // Confere carrinho e dados; em caso de problema, avisa e leva até o formulário
  function podeContinuar() {
    const problema = itens.length === 0 ? "Adicione itens ao carrinho primeiro!" : validarDados();
    if (!problema) return true;
    mostrarAviso(problema, "erro");
    window.scrollTo({ top: 0, behavior: "smooth" });
    return false;
  }

  function gerarProtocolo() {
    if (!podeContinuar()) return;
    if (!codigo) {
      setCodigo(`#${Math.floor(Math.random() * 10000).toString().padStart(4, "0")}`);
    }
    setConcluido(false);
    setTimeout(() => rolarPara("area-finalizacao"), 100);
  }

  async function gerarPagamentoPix() {
    if (!podeContinuar()) return;
    setCarregandoPix(true);
    try {
      const resposta = await fetch("/api/pagamento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Envia apenas a estrutura, o servidor calcula o valor
          itens: itens.map(({ tipo, quantidade }) => ({ tipo, quantidade })),
          nome: cliente.nome,
          email: cliente.email,
          cpf: cliente.cpf,
          pedido: codigo,
        }),
      });
      const dados = await resposta.json();

      if (dados.status === "sucesso") {
        setPixGerado({
          chave: chavePedido,
          id: String(dados.id_pagamento),
          copiaCola: dados.qr_code,
          imagemBase64: dados.qr_code_base64,
        });
        mostrarAviso("QR Code gerado com sucesso!", "sucesso");
      } else {
        mostrarAviso(dados.mensagem || "Erro ao processar pagamento.", "erro");
      }
    } catch {
      mostrarAviso("Erro de conexão.", "erro");
    } finally {
      setCarregandoPix(false);
    }
  }

  async function copiar(texto: string, aviso: string) {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarAviso(aviso, "sucesso");
    } catch {
      mostrarAviso("Não foi possível copiar. Selecione o texto manualmente.", "erro");
    }
  }

  function iniciarNovoPedido() {
    carrinho.limpar();
    setCodigo("");
    setConcluido(false);
    setPixGerado(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function enviarParaWhatsApp() {
    if (!podeContinuar()) return;
    let statusMsg: string;
    let textoIntro: string;

    if (qtdBotoes > LIMITE_AUTOMATICO) {
      statusMsg = "📦 PEDIDO GRANDE: Aguardando confirmação de estoque/prazo.";
      textoIntro = `Olá! Preciso de uma GRANDE QUANTIDADE (${qtdBotoes} un). Gostaria de confirmar prazo e estoque.`;
    } else if (tipoEntrega === "entrega") {
      statusMsg = "🚚 PEDIDO COM ENTREGA: Aguardando cálculo de frete.";
      textoIntro = `Olá! Gostaria de encomendar com ENTREGA para: ${cliente.endereco}.`;
    } else if (pix) {
      statusMsg = `✅ PIX Gerado (ID: ${pix.id}) - Aguardando Confirmação.`;
      textoIntro = "Olá! Acabei de gerar o PIX no site e estou aguardando a confirmação do pagamento.";
    } else {
      statusMsg = "⚠️ Pagamento Pendente - Aguardando instruções.";
      textoIntro = "Olá! Gere meu pedido para retirada, aguardo instruções de pagamento.";
    }

    if (temPersonalizado) statusMsg += " + Artes enviadas no Formulário.";

    const linhas = itens.map((item) => `📦 ${item.nome}\n   └ Qtd: ${item.quantidade} ${item.tipo === "surpresa" ? "Kits" : "un."}\n   └ ${item.detalhes}`);
    const mensagem = `*NOVO PEDIDO: ${codigo}* 🚀\n${textoIntro}\n\n*Cliente:* ${cliente.nome}\n*Local:* ${cliente.endereco} (${tipoEntrega === "entrega" ? "Entrega" : "Retirada"})\n\n${linhas.join("\n\n")}\n\n💰 *Valor Produtos: ${formatarReais(total)}* (Sem frete)\n--------------------\n*Status:* ${statusMsg}`;

    window.open(`https://api.whatsapp.com/send?phone=${NUMERO_WHATSAPP}&text=${encodeURIComponent(mensagem)}`, "_blank");
    setConcluido(true);
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-gray-900 font-sans relative selection:bg-brandRed selection:text-white">
      <div aria-live="polite" className="fixed top-24 inset-x-4 sm:left-auto sm:right-5 z-50 pointer-events-none">
        {toast && (
          <div className={`animate-bounce-in border-l-4 px-6 py-4 rounded-xl shadow-2xl flex items-center gap-4 bg-white ${toast.tipo === "erro" ? "border-red-500" : "border-green-500"}`}>
            <div className={`p-2 rounded-full ${toast.tipo === "erro" ? "bg-red-100" : "bg-green-100"}`}>
              <span className="text-xl">{toast.tipo === "erro" ? "⚠️" : "🛒"}</span>
            </div>
            <div>
              <h4 className={`font-bold text-xs uppercase tracking-widest ${toast.tipo === "erro" ? "text-red-700" : "text-green-700"}`}>{toast.tipo === "erro" ? "Atenção" : "Sucesso!"}</h4>
              <p className="font-bold text-sm text-gray-800">{toast.msg}</p>
            </div>
          </div>
        )}
      </div>

      <Navbar qtdItens={qtdBotoes} aoAbrirCarrinho={() => rolarPara(itens.length ? "carrinho" : "produtos")} />

      <header className="relative pt-28 md:pt-32 pb-16 md:pb-20 px-4 bg-gradient-to-b from-[#FFFBF0] to-[#FAFAFA]">
        <div className="max-w-4xl mx-auto text-center mb-10">
          <h2 className="text-4xl md:text-6xl font-black text-gray-900 tracking-tight mb-4">
            Faça sua <span className="text-transparent bg-clip-text bg-gradient-to-r from-brandRed to-orange-500">Encomenda</span>
          </h2>
          <p className="text-lg text-gray-500 font-medium max-w-xl mx-auto">
            Buttons personalizados ou caixinhas surpresa. Preencha seus dados para começar.
          </p>
        </div>

        <div id="carrinho" className="max-w-4xl mx-auto bg-white p-5 md:p-8 rounded-3xl shadow-2xl border border-gray-100 relative z-10 scroll-mt-28">
          <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 whitespace-nowrap bg-gray-900 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg">Dados do Pedido</div>
          <DadosCliente cliente={cliente} aoMudar={setCliente} />
          {itens.length > 0 && (
            <Carrinho itens={itens} aoMudarQuantidade={carrinho.mudarQuantidade} aoRemover={carrinho.remover} aoFinalizar={gerarProtocolo} />
          )}
        </div>
      </header>

      <main id="produtos" className="max-w-5xl mx-auto px-4 pb-20 scroll-mt-24">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {produtos.map((produto) => (
            <ProdutoCard key={produto.id} produto={produto} aoComprar={adicionarAoCarrinho} aoErro={(msg) => mostrarAviso(msg, "erro")} />
          ))}
        </div>
      </main>

      <section id="area-finalizacao" className="bg-white py-16 border-t border-gray-100 min-h-[400px] scroll-mt-16">
        <div className="max-w-5xl mx-auto px-4 text-center">
          {!codigo || itens.length === 0 ? (
            <div className="opacity-60 py-10 grayscale">
              <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl">👇</div>
              <p className="text-xl font-bold text-gray-500">Adicione produtos e clique em <span className="text-black">&quot;Gerar Pedido&quot;</span>.</p>
            </div>
          ) : (
            <Finalizacao
              codigo={codigo}
              concluido={concluido}
              tipoEntrega={tipoEntrega}
              modoOrcamento={modoOrcamento}
              temPersonalizado={temPersonalizado}
              qtdBotoes={qtdBotoes}
              total={total}
              pix={pix}
              carregandoPix={carregandoPix}
              aoMudarEntrega={setTipoEntrega}
              aoGerarPix={gerarPagamentoPix}
              aoCopiar={copiar}
              aoEnviarWhatsApp={enviarParaWhatsApp}
              aoNovoPedido={iniciarNovoPedido}
            />
          )}
        </div>
      </section>

      <Galeria />

      <footer className="bg-white border-t border-gray-100 pt-10 pb-12 text-center">
        <p className="font-bold text-sm text-gray-400">Buttons Express © {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
}
