export default function HeroIntro() {
  return (
    <section
      aria-label="Introduction"
      className="
        pointer-events-none absolute left-[3.1%] top-[20%] z-10 w-[94%]
        md:inset-x-[20px] md:top-auto md:bottom-[20px] md:w-auto
      "
    >
      <h1
        className="
          font-black leading-[0.98] tracking-[-0.035em]
          text-[clamp(2rem,3.9vw,5.2rem)]
          md:grid md:grid-cols-12 md:items-end md:gap-x-[20px]
        "
      >
        <span className="block md:hidden">
          DESIGNER &amp; DEVELOPER
          <br />
          CRAFTING INTERACTIVE DIGITAL
          <br />
          EXPERIENCES.
        </span>

        <span
          className="
            hidden whitespace-nowrap md:col-start-1 md:col-span-8 md:inline-flex md:items-start
            font-black  text-[min(8.2vw,13svh)] leading-[0.85]
          "
        >
          NEWFARM
          <span className="ml-[0.12em] mt-[0.05em] text-[0.42em] leading-none tracking-normal">
            ™
          </span>
        </span>

        <span
          className="
            hidden whitespace-nowrap md:col-start-10 md:col-span-3 md:block
            font-medium text-[min(4.2vw,6.7svh)] leading-[0.85]
          "
        >
          2024 - 2026
        </span>
      </h1>
    </section>
  );
}
