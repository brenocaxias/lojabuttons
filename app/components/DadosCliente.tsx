import { mascararCpf } from "@/src/lib/validacao";

export interface Cliente {
  nome: string;
  email: string;
  cpf: string;
  endereco: string;
}

const campos = [
  { chave: "nome", rotulo: "Nome Completo", exemplo: "Ex: João Silva", type: "text", autoComplete: "name", maxLength: 80 },
  { chave: "email", rotulo: "E-mail", exemplo: "Ex: joao@email.com", type: "email", autoComplete: "email", maxLength: 254 },
  { chave: "cpf", rotulo: "CPF", exemplo: "000.000.000-00", type: "text", autoComplete: "off", maxLength: 14 },
  { chave: "endereco", rotulo: "Cidade e Bairro", exemplo: "Ex: Sobral, Centro", type: "text", autoComplete: "address-level2", maxLength: 120 },
] as const;

export default function DadosCliente({ cliente, aoMudar }: { cliente: Cliente; aoMudar: (cliente: Cliente) => void }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
      {campos.map((campo) => (
        <div key={campo.chave} className="text-left">
          <label htmlFor={`cliente-${campo.chave}`} className="text-[11px] font-bold text-gray-500 uppercase tracking-wider ml-1 mb-1 block">{campo.rotulo}</label>
          <input
            id={`cliente-${campo.chave}`}
            type={campo.type}
            inputMode={campo.chave === "cpf" ? "numeric" : undefined}
            autoComplete={campo.autoComplete}
            maxLength={campo.maxLength}
            placeholder={campo.exemplo}
            value={cliente[campo.chave]}
            onChange={(e) =>
              aoMudar({
                ...cliente,
                [campo.chave]: campo.chave === "cpf" ? mascararCpf(e.target.value) : e.target.value,
              })
            }
            className="w-full p-3 bg-gray-50 rounded-xl border-2 border-transparent focus:border-brandRed focus:bg-white outline-none transition font-semibold text-gray-700"
          />
        </div>
      ))}
    </div>
  );
}
