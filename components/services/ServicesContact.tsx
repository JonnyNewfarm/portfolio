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
        pt-[26vw]
        pb-[24vw]
        md:px-5
        md:pt-[12vw]
        md:pb-[12vw]
      "
    >
      <div
        className="
          grid
          grid-cols-6
          gap-x-3
          md:grid-cols-12
          md:gap-x-[20px]
        "
      >
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{
            duration: reducedMotion ? 0 : 0.9,
            ease,
          }}
          className="
            col-start-2
            col-span-5
            text-[clamp(17px,4.5vw,26px)]
            font-medium
            leading-[1.12]
            tracking-[-0.025em]
            md:col-start-7
            md:col-span-5
            md:text-[clamp(22px,2vw,34px)]
          "
        >
          {description}
        </motion.p>
      </div>
    </section>
  );
}
