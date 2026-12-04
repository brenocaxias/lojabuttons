import { useEffect, useState } from "react";
import Image from "next/image";

export default function Navbar({ qtdItens, aoAbrirCarrinho }: { qtdItens: number; aoAbrirCarrinho: () => void }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 w-full z-40 transition-all duration-300 ${scrolled ? "bg-white/80 backdrop-blur-md shadow-sm py-3" : "bg-transparent py-4 md:py-6"}`}>
      <div className="max-w-6xl mx-auto px-4 md:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 md:w-14 md:h-14 shrink-0 overflow-hidden rounded-full border-2 border-white shadow-sm">
            <Image src="/logo.png" alt="Logo" fill sizes="56px" className="object-cover" />
          </div>
          <h1 className={`text-lg md:text-xl font-black tracking-tighter uppercase transition-colors duration-300 ${scrolled ? "text-brandRed" : "text-gray-800"}`}>Buttons Express</h1>
        </div>

        <button onClick={aoAbrirCarrinho} aria-label={`Ver carrinho (${qtdItens} un)`} className="relative p-2">
          <span className="text-2xl">🛍️</span>
          {qtdItens > 0 && (
            <span className="absolute top-0 right-0 bg-brandRed text-white text-[10px] font-bold min-w-5 h-5 px-1 flex items-center justify-center rounded-full shadow-md">
              {qtdItens}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}
