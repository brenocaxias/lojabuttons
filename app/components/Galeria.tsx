import Image from "next/image";

const fotosInstagram = [
  "/rock.jpg", "/imagem3.jpg", "/imagem1.jpg", "/box.jpg",
  "/imagem6.jpg", "/imagem4.jpg", "/imagem2.jpg", "/imagem5.jpg",
];

export default function Galeria() {
  return (
    <section className="bg-[#FAFAFA] py-16 border-t border-gray-200">
      <h3 className="px-4 mb-10 text-center text-2xl font-black uppercase text-gray-900">@buttons_express</h3>
      <div className="overflow-x-auto snap-x scrollbar-hide pb-8">
        {/* w-max + mx-auto: centraliza quando cabe, sem cortar as primeiras fotos quando não cabe */}
        <div className="flex w-max mx-auto gap-6 px-4">
          {fotosInstagram.map((src, index) => (
            <a key={src} href="https://www.instagram.com/buttons_express/" target="_blank" rel="noopener noreferrer" className="snap-center shrink-0 w-60 h-60 relative rounded-[2rem] overflow-hidden shadow-xl border-4 border-white group">
              <Image src={src} alt={`Post ${index + 1} do Instagram`} fill sizes="240px" className="object-cover group-hover:scale-110 transition duration-700" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
