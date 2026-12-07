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
    id: "motion-design",
    title: "MOTION DESIGN",
    description:
      "Motion brings digital experiences to life. From subtle interactions to expressive animations and immersive WebGL experiences.",
  },
];

export default function ServicesShowcase() {
  const reducedMotion = useReducedMotion();

  return (
    <section id="services" className="w-full scroll-mt-28 px-3 md:px-5">
      <div className="flex flex-col gap-8 md:gap-[min(2vw,32px)]">
        {services.map((service) => (
          <motion.article
            key={service.id}
            id={service.id}
            initial={reducedMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reducedMotion ? 0 : 0.8, ease }}
            className="
              grid
              grid-cols-[repeat(24,minmax(0,1fr))]
              items-start
              text-[clamp(18px,4.8vw,28px)]
              font-medium
              leading-[1.06]
              tracking-[-0.035em]
              md:text-[min(3.45vw,44px)]
            "
          >
            <h2 className="col-start-3 col-end-25 row-start-1 font-black">
              {service.title}
            </h2>

            <p className="col-start-4 col-end-25 row-start-2 min-w-0 font-medium md:col-end-21">
              {service.description}
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
