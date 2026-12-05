// Armazenamento das imagens. Só para o servidor (usa chaves secretas).
//
// UPLOAD_PROVIDER=supabase   -> Supabase Storage (bucket privado, links assinados)
// UPLOAD_PROVIDER=temporario -> pasta temporária do servidor (só para desenvolvimento)
// Sem a variável: "temporario" na sua máquina e desligado na Vercel, onde a pasta
// temporária não é compartilhada entre instâncias e os arquivos se perderiam.
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ID_DE_IMAGEM } from "./schema";
import { TAMANHO_MAXIMO_IMAGEM, TIPOS_DE_IMAGEM, detectarTipo, type TipoDeImagem } from "./imagem";

export type Provedor = "supabase" | "temporario";

export function provedor(): Provedor | null {
  const escolhido = process.env.UPLOAD_PROVIDER;
  if (escolhido === "supabase") {
    return process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : null;
  }
  if (escolhido === "temporario") return "temporario";
  return process.env.VERCEL ? null : "temporario";
}

export function novoId(tipo: TipoDeImagem) {
  return `${crypto.randomUUID()}.${TIPOS_DE_IMAGEM[tipo]}`;
}

const pastaTemporaria = () => process.env.UPLOAD_TMP_DIR || path.join(os.tmpdir(), "buttons-express-uploads");

export const bucket = () => process.env.SUPABASE_BUCKET || "artes";
const validadeDoLink = () => Number(process.env.UPLOAD_LINK_DIAS || 30) * 24 * 60 * 60;

async function supabase(caminho: string, init: RequestInit = {}) {
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  return fetch(`${process.env.SUPABASE_URL}/storage/v1${caminho}`, {
    ...init,
    headers: { apikey: chave, Authorization: `Bearer ${chave}`, ...init.headers },
    cache: "no-store",
  });
}

async function linkAssinado(id: string): Promise<string | null> {
  const resposta = await supabase(`/object/sign/${bucket()}/${id}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: validadeDoLink() }),
  });
  if (!resposta.ok) return null;
  const dados: { signedURL?: string } = await resposta.json();
  return dados.signedURL ? `${process.env.SUPABASE_URL}/storage/v1${dados.signedURL}` : null;
}

export async function salvar(id: string, bytes: Uint8Array<ArrayBuffer>, tipo: TipoDeImagem) {
  if (provedor() === "supabase") {
    const resposta = await supabase(`/object/${bucket()}/${id}`, {
      method: "POST",
      headers: { "Content-Type": tipo },
      body: bytes,
    });
    if (!resposta.ok) throw new Error(`Supabase recusou o arquivo (${resposta.status}).`);
    return;
  }
  await mkdir(pastaTemporaria(), { recursive: true });
  await writeFile(path.join(pastaTemporaria(), id), bytes);
}

// Endereço para ver a imagem, ou null se ela não existe.
// Usar só no servidor, ao montar e-mails: o link não vai para o navegador nem para o Mercado Pago.
export async function enderecoDaImagem(id: string, origem: string): Promise<string | null> {
  if (!ID_DE_IMAGEM.test(id)) return null;
  const atual = provedor();
  if (atual === "supabase") return linkAssinado(id);
  if (atual === "temporario") {
    const existe = await stat(path.join(pastaTemporaria(), id)).then(() => true, () => false);
    return existe ? `${origem}/api/upload/${id}` : null;
  }
  return null;
}

export async function lerTemporario(id: string) {
  if (provedor() !== "temporario" || !ID_DE_IMAGEM.test(id)) return null;
  return readFile(path.join(pastaTemporaria(), id)).catch(() => null);
}

// Link para o navegador enviar um arquivo grande direto ao Supabase
export async function criarEnvioAssinado(id: string) {
  const resposta = await supabase(`/object/upload/sign/${bucket()}/${id}`, { method: "POST" });
  if (!resposta.ok) throw new Error(`Supabase não gerou o link de envio (${resposta.status}).`);
  const dados: { url: string } = await resposta.json();
  return `${process.env.SUPABASE_URL}/storage/v1${dados.url}`;
}

// Confere um arquivo que foi direto ao Supabase; apaga se for inválido
export async function conferirEnvio(id: string): Promise<boolean> {
  const link = await linkAssinado(id);
  if (!link) return false;

  const resposta = await fetch(link, { headers: { Range: "bytes=0-11" }, cache: "no-store" });
  const tamanho = Number(resposta.headers.get("content-range")?.split("/")[1]);
  const inicio = resposta.status === 206 ? new Uint8Array(await resposta.arrayBuffer()) : new Uint8Array();
  const tipo = detectarTipo(inicio);

  if (tipo && id.endsWith(`.${TIPOS_DE_IMAGEM[tipo]}`) && tamanho <= TAMANHO_MAXIMO_IMAGEM) return true;

  await supabase(`/object/${bucket()}/${id}`, { method: "DELETE" });
  return false;
}
