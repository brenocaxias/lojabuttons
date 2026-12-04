import { MercadoPagoConfig, Payment } from 'mercadopago';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import {
  ACEITANDO_PEDIDOS_AUTOMATICOS,
  LIMITE_AUTOMATICO,
  calcularTotal,
  contarBotoes,
  formatarReais,
  itemValido,
} from '@/lib/pedido';
import { cpfValido, emailValido, escaparHtml } from '@/lib/validacao';

function erro(mensagem: string, status = 400) {
  return NextResponse.json({ status: 'erro', mensagem }, { status });
}

function texto(valor: unknown) {
  return typeof valor === 'string' ? valor.trim() : '';
}

export async function POST(request: Request) {
  const token = process.env.MP_ACCESS_TOKEN;
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;
  const URL_DO_SEU_SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://loja-buttons.vercel.app';

  // Tudo que vem do navegador é validado antes de chegar ao Mercado Pago ou ao e-mail.
  const corpo = await request.json().catch(() => null);
  if (!corpo || typeof corpo !== 'object') return erro('Requisição inválida.');

  const itens: unknown = corpo.itens;
  if (!Array.isArray(itens) || itens.length === 0) return erro('Carrinho vazio.');
  if (itens.length > 50 || !itens.every(itemValido)) return erro('Item inválido no carrinho.');

  if (!ACEITANDO_PEDIDOS_AUTOMATICOS || contarBotoes(itens) > LIMITE_AUTOMATICO) {
    return erro('Este pedido precisa ser confirmado pelo WhatsApp.');
  }

  const nome = texto(corpo.nome);
  const email = texto(corpo.email);
  const cpf = texto(corpo.cpf).replace(/\D/g, '');
  const pedido = texto(corpo.pedido);

  if (!nome || nome.length > 80) return erro('Nome inválido.');
  if (!emailValido(email)) return erro('E-mail inválido.');
  if (!cpfValido(cpf)) return erro('CPF inválido.');
  if (!/^#\d{4}$/.test(pedido)) return erro('Código do pedido inválido.');

  const valor = calcularTotal(itens);

  try {
    if (!token || !emailUser || !emailPass) {
      throw new Error('Faltam variáveis de ambiente.');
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
        metadata: { email_cliente: email, nome_cliente: nome },
      },
    });

    const pixCopiaCola = result.point_of_interaction?.transaction_data?.qr_code;
    const pixBase64 = result.point_of_interaction?.transaction_data?.qr_code_base64;
    const idPagamento = result.id;

    if (!pixCopiaCola || !pixBase64) {
      throw new Error('Mercado Pago não retornou o código PIX.');
    }

    // Não diz "confirmado" antes de pagar
    const htmlEmail = `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #e63946;">Falta pouco, ${escaparHtml(nome)}! 🚀</h2>
        <p>Seu pedido #${idPagamento} foi gerado e aguarda o pagamento.</p>
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 10px; text-align: center; margin: 20px 0;">
          <h1 style="color: #2a9d8f; margin: 0;">${formatarReais(valor)}</h1>
        </div>
        <h3>👇 Código PIX (Copia e Cola):</h3>
        <div style="background-color: #eee; padding: 15px; word-break: break-all; font-size: 12px; border-radius: 5px; border: 1px dashed #999;">
          ${escaparHtml(pixCopiaCola)}
        </div>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
        <p style="text-align: center; color: #888; font-size: 12px;">Buttons Express</p>
      </div>
    `;

    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: emailUser, pass: emailPass },
      });
      await transporter.sendMail({
        from: `"Buttons Express" <${emailUser}>`,
        to: email,
        subject: `Pague seu Pedido #${idPagamento} ⚡`,
        html: htmlEmail,
      });
    } catch (emailError) {
      console.error('⚠️ Erro email inicial:', emailError);
    }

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
