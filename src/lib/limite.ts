// Limite simples de requisições por IP, em memória.
// Na Vercel cada instância conta separado e reinicia do zero: é uma barreira básica,
// não uma garantia. Para algo rígido, usar um armazenamento compartilhado ou o firewall.

export function criarLimitador(maximo: number, janelaMs: number) {
  const registros = new Map<string, number[]>();

  // Retorna 0 se liberado, ou quantos segundos faltam para liberar
  return function consumir(chave: string, agora = Date.now()) {
    const recentes = (registros.get(chave) ?? []).filter((quando) => agora - quando < janelaMs);

    if (recentes.length >= maximo) {
      registros.set(chave, recentes);
      return Math.ceil((recentes[0] + janelaMs - agora) / 1000);
    }

    recentes.push(agora);
    registros.set(chave, recentes);

    // Descarta IPs antigos para a memória não crescer sem parar
    if (registros.size > 1000) {
      for (const [ip, momentos] of registros) {
        if (agora - momentos[momentos.length - 1] >= janelaMs) registros.delete(ip);
      }
    }
    return 0;
  };
}

// Na Vercel estes cabeçalhos são definidos pela plataforma
export function ipDaRequisicao(request: Request) {
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "desconhecido"
  );
}
