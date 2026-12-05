import Image from "next/image";
import type { Formato } from "@/src/data/catalog";

// Máscara aproximada do formato do produto
const mascaras: Record<Formato, string> = {
  circulo: "aspect-square rounded-full",
  quadrado: "aspect-square rounded-md",
  retangulo: "aspect-[148/210] rounded-lg",
};

export default function PreviaImagem({ src, formato, className }: { src: string; formato: Formato; className: string }) {
  return (
    <div className={`relative shrink-0 overflow-hidden border-2 border-white shadow-md bg-gray-100 ${mascaras[formato]} ${className}`}>
      <Image src={src} alt="Prévia da sua imagem" fill unoptimized className="object-cover" />
    </div>
  );
}
