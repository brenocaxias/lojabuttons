// Entrega imagens guardadas no modo temporário.
import { lerTemporario } from '@/src/lib/armazenamento';
import { TIPOS_DE_IMAGEM } from '@/src/lib/imagem';

export async function GET(_request: Request, { params }: { params: Promise<{ arquivo: string }> }) {
  const { arquivo } = await params;
  const bytes = await lerTemporario(arquivo);
  if (!bytes) return new Response('Não encontrado', { status: 404 });

  const tipo = Object.entries(TIPOS_DE_IMAGEM).find(([, extensao]) => arquivo.endsWith(`.${extensao}`))![0];
  return new Response(new Uint8Array(bytes), {
    headers: {
      'Content-Type': tipo,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
