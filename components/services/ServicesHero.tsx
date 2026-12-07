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
  "WHAT I OFFER ↓",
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
          <span
            className="
              inline-block
              align-top
              pb-[0.12em]
              -mb-[0.12em]
            "
            style={{
              clipPath: "inset(0 -0.15em)",
            }}
          >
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
      <h1
        className="
          text-[clamp(22px,4vw,44px)]
          font-black
          leading-[0.90]
          tracking-[-0.045em]
          md:text-[6.35vw]
        "
      >
        {lines.map((line, index) => {
          const offset = lines
            .slice(0, index)
            .reduce((total, item) => total + item.split(" ").length, 0);

          const indent =
            index === 4
              ? "ml-[8.3333%] md:ml-[calc((100%+20px)/12)]"
              : index >= 5
                ? "ml-[16.6667%] md:ml-[calc((100%+20px)/6)]"
                : "";

          return (
            <span key={index} className={`block ${indent}`}>
              <RevealLine
                text={line}
                offset={offset}
                reducedMotion={reducedMotion}
              />
            </span>
          );
        })}
      </h1>
    </section>
  );
}
