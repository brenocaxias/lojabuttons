// Rotas de upload, pagamento e webhook, com Mercado Pago, e-mail e Supabase simulados.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { criarLimitador } from "@/src/lib/limite";
import { LIMITE_METADATA, montarMetadata } from "@/src/lib/metadata";
import type { ItemPedido } from "@/src/lib/schema";

const emails: { to: string; subject: string; html: string }[] = [];
let pagamentoCriado: { metadata: Record<string, unknown> };

vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: async (email: (typeof emails)[number]) => void emails.push(email) }) },
}));
vi.mock("mercadopago", () => ({
  MercadoPagoConfig: class {},
  Payment: class {
    async create({ body }: { body: typeof pagamentoCriado }) {
      pagamentoCriado = body;
      return { id: 99, point_of_interaction: { transaction_data: { qr_code: "pix", qr_code_base64: "abc" } } };
    }
    async get() {
      return { status: "approved", transaction_amount: 3, metadata: pagamentoCriado.metadata };
    }
  },
}));

const ID = "00000000-0000-4000-8000-000000000000.png";
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

beforeAll(() => {
  vi.stubEnv("MP_ACCESS_TOKEN", "teste");
  vi.stubEnv("EMAIL_USER", "loja@exemplo.com");
  vi.stubEnv("EMAIL_PASS", "teste");
  vi.stubEnv("UPLOAD_PROVIDER", "supabase");
  vi.stubEnv("SUPABASE_URL", "https://projeto.supabase.test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "chave");
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (url.includes("/object/sign/")) {
      expect(JSON.parse(String(init?.body))).toEqual({ expiresIn: 30 * 24 * 60 * 60 });
      return Response.json({ signedURL: `/object/sign/artes/${ID}?token=segredo` });
    }
    return Response.json({});
  });
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("limite de envios", () => {
  it("libera 15 por IP a cada 10 minutos", () => {
    const consumir = criarLimitador(15, 600_000);
    for (let i = 0; i < 15; i++) expect(consumir("a", 1000)).toBe(0);
    expect(consumir("a", 1000)).toBe(600);
    expect(consumir("b", 1000)).toBe(0);
    expect(consumir("a", 601_000)).toBe(0);
  });

  it("a rota responde 429 no 16º envio e não devolve links", async () => {
    const { POST } = await import("@/app/api/upload/route");
    const enviar = (ip: string) => {
      const formulario = new FormData();
      formulario.set("arquivo", new File([PNG], "a.png", { type: "image/png" }));
      return POST(new Request("http://teste/api/upload", { method: "POST", body: formulario, headers: { "x-real-ip": ip } }));
    };
    for (let i = 0; i < 15; i++) {
      const resposta = await enviar("10.0.0.1");
      expect(resposta.status).toBe(200);
      expect(Object.keys(await resposta.json()).sort()).toEqual(["id", "status"]);
    }
    const bloqueada = await enviar("10.0.0.1");
    expect(bloqueada.status).toBe(429);
    expect(Number(bloqueada.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await bloqueada.json()).mensagem).toContain("Tente de novo em");
    expect((await enviar("10.0.0.2")).status).toBe(200);
  });
});

describe("metadata do Mercado Pago", () => {
  const cabecalho = { email_cliente: "a@b.com", nome_cliente: "Teste", pedido: "#0001", endereco: "Sobral", entrega: "Entregas" };
  const item: ItemPedido = {
    produto: "caderno-a5", miolo: "pautado", bolso: true, folhas: 200, holografico: true,
    quantidade: 1, tema: "ç".repeat(300), imagemId: ID,
  };

  it.each([1, 5, 20, 50])("fica dentro do limite com %i itens grandes", (n) => {
    const metadata = montarMetadata(cabecalho, Array(n).fill(item), "artes");
    expect(new TextEncoder().encode(JSON.stringify(metadata)).length).toBeLessThanOrEqual(LIMITE_METADATA);
    expect(metadata.itens.length + (metadata.itens_omitidos ?? 0)).toBe(n);
    expect(metadata.itens[0].f).toBe(`artes/${ID}`);
  });

  it("leva caminhos curtos; os links aparecem só nos e-mails da loja", async () => {
    const { POST: pagar } = await import("@/app/api/pagamento/route");
    const { POST: notificar } = await import("@/app/api/webhook/route");

    const resposta = await pagar(new Request("http://teste/api/pagamento", {
      method: "POST",
      body: JSON.stringify({
        itens: [{ produto: "button-38", quantidade: 1, holografico: false, tema: "logo", imagemId: ID }],
        nome: "Teste", email: "cliente@exemplo.com", cpf: "52998224725", endereco: "Sobral", pedido: "#0001",
      }),
    }));
    expect(resposta.status).toBe(200);

    const metadata = JSON.stringify(pagamentoCriado.metadata);
    expect(metadata).toContain(`artes/${ID}`);
    expect(metadata).not.toMatch(/https?:|token/);
    expect(emails.find((e) => e.subject === "Novo pedido #0001")?.html).toContain("token=segredo");
    expect(emails.find((e) => e.to === "cliente@exemplo.com")?.html).not.toContain("token=segredo");

    emails.length = 0;
    await notificar(new Request("http://teste/api/webhook?type=payment&data.id=99", { method: "POST" }));
    const pago = emails.find((e) => e.subject.startsWith("PAGO"));
    expect(pago?.to).toBe("loja@exemplo.com");
    expect(pago?.html).toContain("token=segredo");
    expect(pago?.html).toContain("Tema: logo");
  });
});
