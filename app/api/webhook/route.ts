import { MercadoPagoConfig, Payment } from 'mercadopago';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { formatarReais } from '@/lib/pedido';
import { emailValido, escaparHtml } from '@/lib/validacao';

const client = new MercadoPagoConfig({ accessToken: process.env.MP_ACCESS_TOKEN! });

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Evita e-mails repetidos para o mesmo pagamento. É só em memória: vale enquanto
// a instância do servidor estiver ativa. Uma garantia real exige um banco de dados.
const jaAvisados = new Set<string>();

export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const body = await request.json().catch(() => null);

  // Ignora notificações que não são de pagamento (ex.: merchant_order)
  const topico = params.get('type') || params.get('topic') || body?.type;
  if (topico && topico !== 'payment') return NextResponse.json({ status: 'ignorado' });

  const id = String(params.get('data.id') || params.get('id') || body?.data?.id || '');
  if (!/^\d+$/.test(id)) return NextResponse.json({ status: 'Sem ID' });

  return verificarPagamento(id);
}

async function verificarPagamento(paymentId: string) {
  try {
    // O status vem sempre da API do Mercado Pago, nunca da notificação
    const dadosPagamento = await new Payment(client).get({ id: paymentId });

    console.log(`💰 Status ${paymentId}: ${dadosPagamento.status}`);

    if (dadosPagamento.status === 'approved' && !jaAvisados.has(paymentId)) {
      // Prioridade: metadata (salvo na criação do pagamento) > payer
      const emailCliente: string = dadosPagamento.metadata?.email_cliente || dadosPagamento.payer?.email || '';
      const nomeCliente: string =
        dadosPagamento.metadata?.nome_cliente || dadosPagamento.payer?.first_name || 'Cliente';
      const valorPago = dadosPagamento.transaction_amount ?? 0;

      if (emailValido(emailCliente)) {
        const htmlEmailAprovado = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 10px; overflow: hidden;">
            <div style="background-color: #2a9d8f; padding: 20px; text-align: center; color: white;">
              <h1>Pagamento Confirmado! 🎉</h1>
            </div>
            <div style="padding: 20px; color: #333;">
              <h2>Olá, ${escaparHtml(nomeCliente)}!</h2>
              <p>O Mercado Pago confirmou seu pagamento de <strong>${formatarReais(valorPago)}</strong>.</p>
              <p>Seu pedido está sendo processado.</p>
              <br>
              <p style="text-align: center; color: #888; font-size: 12px;">Buttons Express</p>
            </div>
          </div>
        `;

        // Marca antes de enviar, para duas notificações simultâneas não duplicarem
        jaAvisados.add(paymentId);
        try {
          await transporter.sendMail({
            from: `"Buttons Express" <${process.env.EMAIL_USER}>`,
            to: emailCliente,
            subject: `Aprovado! Pedido #${paymentId} confirmado ✅`,
            html: htmlEmailAprovado,
          });
        } catch (emailError) {
          jaAvisados.delete(paymentId);
          throw emailError;
        }
        console.log(`✅ Confirmação enviada para o pagamento ${paymentId}`);
      } else {
        console.warn(`⚠️ Pagamento ${paymentId} aprovado, mas sem e-mail válido.`);
      }
    }

    return NextResponse.json({ status: 'ok', novoStatus: dadosPagamento.status });
  } catch (error) {
    console.error('Erro ao processar notificação:', error);
    // Status 500 faz o Mercado Pago tentar de novo
    return NextResponse.json({ status: 'erro' }, { status: 500 });
  }
}
