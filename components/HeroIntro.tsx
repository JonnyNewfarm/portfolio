import Image from "next/image";

export default function HeroIntro() {
  return (
    <section
      aria-label="Introduction"
      className="
        pointer-events-none
        absolute
        z-10
        hidden
        md:inset-x-[20px]
        md:bottom-[20px]
        md:grid
        md:grid-cols-[minmax(0,1fr)_12%]
        md:items-end
        md:gap-x-[20px]
        md:[container-type:inline-size]
      "
    >
      <h1
        aria-label="NEWFARM™"
        className="
          relative
          -left-[0.05em]
          translate-y-[0.07em]
          inline-flex
          items-start
          whitespace-nowrap
          font-black
          text-[15.5cqw]
          leading-[0.85]
          tracking-[-0.035em]
        "
      >
        <span
          aria-hidden="true"
          className="block overflow-hidden -my-[0.08em] py-[0.08em]"
        >
          {"NEWFARM".split("").map((letter, index) => (
            <span key={index} data-intro-letter className="inline-block">
              {letter}
            </span>
          ))}
        </span>

        <span
          aria-hidden="true"
          className="
            ml-[0.12em]
            mt-[0.05em]
            overflow-hidden
            text-[0.42em]
            leading-none
            tracking-normal
          "
        >
          <span data-intro-letter className="block">
            ™
          </span>
        </span>
      </h1>

      <div
        className="
          relative
          font-black
          text-[15.5cqw]
          h-[1cap]
          w-full
          overflow-hidden
        "
      >
        <Image
          data-intro-portrait
          src="/portrait.jpg"
          alt="Portrait of Jonas Nygaard"
          fill
          priority
          sizes="12vw"
          className="object-cover"
        />
      </div>
    </section>
  );
}
