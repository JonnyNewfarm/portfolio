"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

const intro =
  "I design and develop custom websites, creative portfolios and interactive digital experiences for businesses, brands and individuals. Combining thoughtful design, modern technology and subtle animations, I create distinctive websites with a focus on detail, performance and usability.";

const approach =
  "My approach is rooted in simplicity and curiosity, exploring how typography, composition and interaction can work together to create meaningful and memorable digital experiences.";

function RevealText({
  text,
  offset = 0,
  reducedMotion,
}: {
  text: string;
  offset?: number;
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
              indent-0
              pb-[0.15em]
              -mb-[0.15em]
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
                delay: reducedMotion ? 0 : 0.15 + (offset + index) * 0.018,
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
          grid
          grid-cols-12
          gap-x-3
          gap-y-[0.7em]

          text-[clamp(10px,6vw,44px)]
          font-medium
          leading-[0.88]
          tracking-[-0.03em]

          md:gap-x-5
          md:text-[4.55vw]
        "
      >
        <h1
          className="
            col-span-12
            indent-[10.6667%]
            md:indent-[calc((100%+20px)/4)]
          "
        >
          <RevealText text={intro} reducedMotion={reducedMotion} />
        </h1>

        <p
          className="
            col-span-12
            md:col-span-8
          "
        >
          <RevealText
            text={approach}
            offset={intro.split(" ").length}
            reducedMotion={reducedMotion}
          />
        </p>
      </div>
    </section>
  );
}
