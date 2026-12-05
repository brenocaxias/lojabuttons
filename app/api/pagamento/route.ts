import { MercadoPagoConfig, Payment } from 'mercadopago';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { ACEITANDO_PEDIDOS_AUTOMATICOS, LIMITE_AUTOMATICO } from '@/src/data/catalog';
import { bucket, enderecoDaImagem } from '@/src/lib/armazenamento';
import { calcularPrevisaoEntrega } from '@/src/lib/entrega';
import { montarMetadata } from '@/src/lib/metadata';
import { calcularTotal, contarUnidades, descreverItem, formatarReais } from '@/src/lib/pricing';
import { pedidoSchema } from '@/src/lib/schema';
import { escaparHtml } from '@/src/lib/validacao';

function erro(mensagem: string, status = 400) {
  return NextResponse.json({ status: 'erro', mensagem }, { status });
}

export async function POST(request: Request) {
  const token = process.env.MP_ACCESS_TOKEN;
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  const URL_DO_SEU_SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://loja-buttons.vercel.app';

  // Preços vindos do navegador são ignorados: o schema só aceita produto, opções e quantidade
  const validacao = pedidoSchema.safeParse(await request.json().catch(() => null));
  if (!validacao.success) {
    const problema = validacao.error.issues[0];
    return erro(problema.path[0] === 'itens' ? 'Item inválido no carrinho.' : 'Confira os dados do pedido.');
  }
  const { itens, nome, email, endereco, pedido } = validacao.data;
  const cpf = validacao.data.cpf.replace(/\D/g, '');

  if (!ACEITANDO_PEDIDOS_AUTOMATICOS || contarUnidades(itens) > LIMITE_AUTOMATICO) {
    return erro('Este pedido precisa ser confirmado pelo WhatsApp.');
  }

  const valor = calcularTotal(itens);
  const entrega = calcularPrevisaoEntrega(new Date());

  try {
    if (!token || !emailUser || !emailPass) {
      throw new Error('Faltam variáveis de ambiente.');
    }

    const linhas = await Promise.all(
      itens.map(async (item) => ({
        descricao: descreverItem(item),
        imagem: item.imagemId ? await enderecoDaImagem(item.imagemId, new URL(URL_DO_SEU_SITE).origin) : '',
      })),
    );
    if (linhas.some((linha) => linha.imagem === null)) {
      return erro('Uma imagem não foi encontrada. Remova o item e envie a imagem de novo.');
    }

    const client = new MercadoPagoConfig({ accessToken: token });
    const payment = new Payment(client);
    const result = await payment.create({
      body: {
        transaction_amount: valor,
        description: `Pedido ${pedido} - Buttons Express`,
        payment_method_id: 'pix',
        payer: {
          email,
          first_name: nome,
          identification: { type: 'CPF', number: cpf },
        },
        notification_url: `${URL_DO_SEU_SITE}/api/webhook`,
        // Resumo compacto do pedido (não há banco de dados): caminhos, nunca links
        metadata: { ...montarMetadata({ email_cliente: email, nome_cliente: nome, pedido, endereco, entrega }, itens, bucket()) },
      },
    });

    const pixCopiaCola = result.point_of_interaction?.transaction_data?.qr_code;
    const pixBase64 = result.point_of_interaction?.transaction_data?.qr_code_base64;
    const idPagamento = result.id;

    if (!pixCopiaCola || !pixBase64) {
      throw new Error('Mercado Pago não retornou o código PIX.');
    }

    // Não diz "confirmado" antes de pagar
    const htmlCliente = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #e63946;">Falta pouco, ${escaparHtml(nome)}! 🚀</h2>
        <p>Seu pedido #${idPagamento} foi gerado e aguarda o pagamento.</p>
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 10px; text-align: center; margin: 20px 0;">
          <h1 style="color: #2a9d8f; margin: 0;">${formatarReais(valor)}</h1>
        </div>
        <p>🚚 ${escaparHtml(entrega)}</p>
        <h3>👇 Código PIX (Copia e Cola):</h3>
        <div style="background-color: #eee; padding: 15px; word-break: break-all; font-size: 12px; border-radius: 5px; border: 1px dashed #999;">
          ${escaparHtml(pixCopiaCola)}
        </div>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="text-align: center; color: #888; font-size: 12px;">Buttons Express</p>
      </div>
    `;

    const htmlLoja = `
      <div style="font-family: Arial, sans-serif; color: #333;">
        <h2>Pedido ${pedido} aguardando pagamento</h2>
        <p><strong>${escaparHtml(nome)}</strong> (${escaparHtml(email)})<br>${escaparHtml(endereco)}</p>
        <ul>
          ${linhas
            .map((l) => `<li>${escaparHtml(l.descricao)}${l.imagem ? `<br><a href="${escaparHtml(l.imagem)}">Ver imagem enviada</a>` : ''}</li>`)
            .join('')}
        </ul>
        <p><strong>Total: ${formatarReais(valor)}</strong> (pagamento ${idPagamento})<br>${escaparHtml(entrega)}</p>
      </div>
    `;

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: emailUser, pass: emailPass },
    });
    const remetente = `"Buttons Express" <${emailUser}>`;
    const envios = await Promise.allSettled([
      transporter.sendMail({ from: remetente, to: email, subject: `Pague seu Pedido #${idPagamento} ⚡`, html: htmlCliente }),
      transporter.sendMail({ from: remetente, to: process.env.EMAIL_LOJA || emailUser, subject: `Novo pedido ${pedido}`, html: htmlLoja }),
    ]);
    envios.forEach((envio) => {
      if (envio.status === 'rejected') console.error('⚠️ Erro ao enviar e-mail:', envio.reason);
    });

    return NextResponse.json({
      status: 'sucesso',
      qr_code: pixCopiaCola,
      qr_code_base64: pixBase64,
      id_pagamento: idPagamento,
    });
  } catch (error) {
    console.error('❌ ERRO NO BACKEND:', error);
    // Mensagem genérica para não vazar infraestrutura no frontend
    return erro('Erro interno ao processar solicitação.', 500);
  }
}
