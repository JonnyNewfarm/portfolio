"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

const description =
  "Have an idea, a project in mind, or a website that could be so much more? I design and develop thoughtful digital experiences, from custom websites to interactive details and animations.";

export default function ServicesContact() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="contact"
      className="
        relative
        w-full
        px-3
        pt-24
        pb-24
        md:px-5
        md:pt-[14vw]
        md:pb-[7vw]
      "
    >
      <motion.p
        initial={reducedMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reducedMotion ? 0 : 0.9, ease }}
        className="
          mt-2
          w-[90%]
          text-[clamp(17px,4.5vw,25px)]
          font-medium
          leading-[1.1]
          tracking-[-0.035em]
          md:mt-[0.8vw]
          md:w-[60%]
          md:text-[3.05vw]
        "
      >
        {description}
      </motion.p>
    </section>
  );
}
