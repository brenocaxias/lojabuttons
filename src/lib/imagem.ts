// Regras de imagem usadas no navegador e no servidor.

export const TAMANHO_MAXIMO_IMAGEM = 10 * 1024 * 1024;
// A Vercel recusa corpos acima de ~4,5 MB: arquivos maiores vão direto ao Supabase
export const TAMANHO_MAXIMO_ENVIO_DIRETO = 4 * 1024 * 1024;

export const TIPOS_DE_IMAGEM = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export type TipoDeImagem = keyof typeof TIPOS_DE_IMAGEM;

export function tipoPermitido(tipo: string): tipo is TipoDeImagem {
  return Object.hasOwn(TIPOS_DE_IMAGEM, tipo);
}

// Descobre o tipo pelos primeiros bytes, sem confiar no que o navegador declarou
export function detectarTipo(bytes: Uint8Array): TipoDeImagem | null {
  const comeca = (assinatura: number[], inicio = 0) => assinatura.every((b, i) => bytes[inicio + i] === b);
  if (comeca([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (comeca([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (comeca([0x52, 0x49, 0x46, 0x46]) && comeca([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null;
}
