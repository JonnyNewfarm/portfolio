"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

const services = [
  {
    id: "web-design",
    title: "WEB DESIGN",
    description:
      "Distinctive digital experiences shaped around your identity. Thoughtful layouts, bold typography and carefully crafted interfaces that make an impression.",
  },
  {
    id: "web-development",
    title: "WEB DEVELOPMENT",
    description:
      "Custom websites built from the ground up. Responsive, performant and developed with modern technologies to create seamless digital experiences.",
  },
  {
    id: "animations",
    title: "ANIMATION",
    description:
      "Motion brings digital experiences to life. From subtle interactions to expressive animations and immersive WebGL experiences.",
  },
];

export default function ServicesShowcase() {
  const reducedMotion = useReducedMotion();

  return (
    <section id="services" className="mx-auto w-full px-[3%]">
      <div className="flex flex-col gap-8 md:gap-[clamp(10px,0.9vw,18px)]">
        {services.map((service, index) => (
          <motion.article
            key={service.id}
            id={service.id}
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reducedMotion ? 0 : 0.8, ease }}
            className="grid grid-cols-[32px_minmax(0,1fr)] items-start text-[clamp(18px,2.05vw,36px)] font-medium leading-[1.15] tracking-[-0.035em] md:grid-cols-[repeat(100,minmax(0,1fr))]"
          >
            <span className="col-start-1 row-start-1 font-bold tabular-nums md:col-span-[8]">
              {index + 1}
            </span>
            <h2 className="col-start-2 row-start-1 min-w-0 font-bold md:col-start-[23] md:col-end-[81]">
              {service.title}
            </h2>
            <p className="col-start-2 row-start-2 ml-4 min-w-0 md:ml-0 md:col-start-[27] md:col-end-[81]">
              {service.description}
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
