// Recebe as imagens dos clientes.
// POST multipart (campo "arquivo"): arquivos pequenos, ou qualquer um no modo temporário.
// POST JSON {tipo, tamanho}: arquivos grandes no Supabase; devolve um link de envio direto.
// PATCH JSON {id}: confere o arquivo enviado pelo link direto.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  conferirEnvio,
  criarEnvioAssinado,
  novoId,
  provedor,
  salvar,
} from '@/src/lib/armazenamento';
import {
  TAMANHO_MAXIMO_ENVIO_DIRETO,
  TAMANHO_MAXIMO_IMAGEM,
  detectarTipo,
  tipoPermitido,
} from '@/src/lib/imagem';
import { criarLimitador, ipDaRequisicao } from '@/src/lib/limite';
import { ID_DE_IMAGEM } from '@/src/lib/schema';

const grandeSchema = z.object({
  tipo: z.string().refine(tipoPermitido),
  tamanho: z.number().int().positive().max(TAMANHO_MAXIMO_IMAGEM),
});

function erro(mensagem: string, status = 400) {
  return NextResponse.json({ status: 'erro', mensagem }, { status });
}

// 15 envios por IP a cada 10 minutos
const consumirEnvio = criarLimitador(15, 10 * 60 * 1000);

function limiteExcedido(segundos: number) {
  const minutos = Math.ceil(segundos / 60);
  const resposta = erro(
    `Você enviou muitas imagens em pouco tempo. Tente de novo em ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}.`,
    429,
  );
  resposta.headers.set('Retry-After', String(segundos));
  return resposta;
}

const INDISPONIVEL = 'Envio de imagens indisponível no momento. Use o formulário após gerar o pedido.';
const INVALIDA = 'Envie uma imagem JPG, PNG ou WEBP de até 10 MB.';

// Devolve só o identificador: links de acesso são gerados apenas nos e-mails
const sucesso = (id: string) => NextResponse.json({ status: 'sucesso', id });

export async function POST(request: Request) {
  const atual = provedor();
  if (!atual) return erro(INDISPONIVEL, 503);

  try {
    if (request.headers.get('content-type')?.includes('application/json')) {
      const dados = grandeSchema.safeParse(await request.json().catch(() => null));
      if (!dados.success || !tipoPermitido(dados.data.tipo)) return erro(INVALIDA);
      // No modo temporário não há link externo: o arquivo vem por aqui mesmo
      // (esse pedido não conta no limite; o envio que vem em seguida conta)
      if (atual === 'temporario') return NextResponse.json({ status: 'direto' });

      const espera = consumirEnvio(ipDaRequisicao(request));
      if (espera) return limiteExcedido(espera);

      const id = novoId(dados.data.tipo);
      return NextResponse.json({ status: 'assinado', id, urlEnvio: await criarEnvioAssinado(id) });
    }

    // Conta antes de ler o corpo, inclusive tentativas inválidas
    const espera = consumirEnvio(ipDaRequisicao(request));
    if (espera) return limiteExcedido(espera);

    // Recusa cedo corpos grandes demais (a folga cobre o envelope multipart)
    if (Number(request.headers.get('content-length')) > TAMANHO_MAXIMO_IMAGEM + 64 * 1024) {
      return erro(INVALIDA, 413);
    }

    const formulario = await request.formData().catch(() => null);
    const arquivo = formulario?.get('arquivo');
    if (!(arquivo instanceof File) || arquivo.size === 0) return erro(INVALIDA);
    if (arquivo.size > TAMANHO_MAXIMO_IMAGEM) return erro(INVALIDA, 413);
    if (atual === 'supabase' && arquivo.size > TAMANHO_MAXIMO_ENVIO_DIRETO) return erro(INVALIDA, 413);

    const bytes = new Uint8Array(await arquivo.arrayBuffer());
    const tipo = detectarTipo(bytes);
    // O conteúdo precisa ser uma imagem permitida e bater com o tipo declarado
    if (!tipo || tipo !== arquivo.type) return erro(INVALIDA, 415);

    const id = novoId(tipo);
    await salvar(id, bytes, tipo);
    return sucesso(id);
  } catch (error) {
    console.error('Erro no upload:', error);
    return erro('Não foi possível enviar a imagem.', 500);
  }
}

export async function PATCH(request: Request) {
  if (provedor() !== 'supabase') return erro(INDISPONIVEL, 503);

  const corpo = await request.json().catch(() => null);
  const dados = z.object({ id: z.string().regex(ID_DE_IMAGEM) }).safeParse(corpo);
  if (!dados.success) return erro(INVALIDA);

  try {
    if (!(await conferirEnvio(dados.data.id))) return erro(INVALIDA, 415);
    return sucesso(dados.data.id);
  } catch (error) {
    console.error('Erro ao conferir upload:', error);
    return erro('Não foi possível enviar a imagem.', 500);
  }
}
