"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;
const WORD_DELAY = 0.025;
const WORD_DURATION = 0.65;

const description =
  "I design and develop custom websites, creative portfolios and interactive digital experiences for businesses, brands and individuals. Combining thoughtful design, modern technology and subtle animations, I create distinctive websites with a focus on detail, performance and usability.";

const words = description.split(/\s+/);

export default function ServicesHero() {
  const reducedMotion = useReducedMotion();
  const shouldReduceMotion = reducedMotion === true;

  return (
    <section className="relative mx-auto w-full px-[3%] pt-36 pb-20 text-inherit md:pt-[clamp(144px,16vw,290px)] md:pb-[clamp(120px,19vw,340px)]">
      <h1
        aria-label={description}
        className="w-full text-[clamp(1.7rem,3.8vw,4.25rem)] font-medium leading-[1.04] tracking-[-0.045em]"
      >
        {words.map((word, index) => (
          <span key={index} aria-hidden="true">
            <span className="inline-block overflow-hidden align-top leading-[1.04] pb-[0.13em] -mb-[0.13em]">
              <motion.span
                className="inline-block"
                initial={shouldReduceMotion ? false : { y: "115%" }}
                animate={{ y: "0%" }}
                transition={{
                  duration: shouldReduceMotion ? 0 : WORD_DURATION,
                  delay: shouldReduceMotion ? 0 : 0.15 + index * WORD_DELAY,
                  ease,
                }}
              >
                {word}
              </motion.span>
            </span>
            {index < words.length - 1 ? " " : null}
          </span>
        ))}
      </h1>
    </section>
  );
}
