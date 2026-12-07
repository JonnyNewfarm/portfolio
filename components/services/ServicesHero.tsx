"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

const lines = [
  "I'M AN INDEPENDENT",
  "DESIGNER AND DEVELOPER",
  "WITH A LOVE FOR TYPOGRAPHY,",
  "MOTION AND INTERACTION.",
  "I LIKE TO MAKE THE WEB",
  "FEEL LESS ORDINARY.",
];

function RevealLine({
  text,
  offset,
  reducedMotion,
}: {
  text: string;
  offset: number;
  reducedMotion: boolean;
}) {
  const words = text.split(" ");

  return (
    <>
      {words.map((word, index) => (
        <span key={index}>
          <span className="inline-block overflow-hidden align-top pb-[0.12em] -mb-[0.12em]">
            <motion.span
              className="inline-block"
              initial={reducedMotion ? false : { y: "115%" }}
              animate={{ y: "0%" }}
              transition={{
                duration: reducedMotion ? 0 : 0.65,
                delay: reducedMotion ? 0 : 0.15 + (offset + index) * 0.025,
                ease,
              }}
            >
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

export default function ServicesHero() {
  const reducedMotion = useReducedMotion() === true;

  return (
    <section
      className="
        relative
        w-full
        px-3
        pt-36
        pb-24
        md:px-5
        md:pt-[min(16vw,25.6svh,205px)]
        md:pb-[min(14vw,180px)]
      "
    >
      <div
        className="
          text-[clamp(22px,4vw,44px)]
          font-black
          leading-[0.94]
          tracking-[-0.045em]
          md:text-[min(6.25vw,10svh,80px)]
        "
      >
        <h1>
          {lines.map((line, index) => {
            const offset = lines
              .slice(0, index)
              .reduce((total, item) => total + item.split(" ").length, 0);

            return (
              <span
                key={index}
                className={`block ${index >= 4 ? "ml-[8.3333%]" : ""}`}
              >
                <RevealLine
                  text={line}
                  offset={offset}
                  reducedMotion={reducedMotion}
                />
              </span>
            );
          })}
        </h1>

        <a
          href="#services"
          aria-label="Explore my services"
          className="
            ml-[8.3333%]
            block
            w-fit
            transition-opacity
            duration-300
            hover:opacity-50
          "
        >
          <RevealLine
            text="WHAT I OFFER ↓"
            offset={lines.join(" ").split(" ").length}
            reducedMotion={reducedMotion}
          />
        </a>
      </div>
    </section>
  );
}
