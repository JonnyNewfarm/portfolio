"use client";

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

const services = [
  {
    id: "web-design",
    title: "Web design",
    items: ["UI/UX design", "Typography"],
  },
  {
    id: "web-development",
    title: "Web development",
    items: ["Modern technologies", "Responsive layout", "Performance", "SEO"],
  },
  {
    id: "motion-design",
    title: "Animation",
    items: [
      "Motion design",
      "Micro interactions",
      "Creative transitions",
      "Interactivity",
    ],
  },
];

export default function ServicesShowcase() {
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="services"
      aria-label="Services"
      className="
        w-full
        scroll-mt-28
        px-3
        pt-10

        md:px-5
        md:pt-[5vw]
      "
    >
      <div
        className="
          grid
          grid-cols-6
          items-start
          gap-x-3

          text-[clamp(17px,4.5vw,26px)]
          font-medium
          leading-[0.95]
          tracking-[-0.035em]

          md:grid-cols-12
          md:gap-x-[20px]
          md:text-[2.4vw]
        "
      >
        <div
          className="
            col-span-6
            flex
            flex-col
            gap-6

            md:col-start-7
            md:col-span-6
            md:gap-[1em]
          "
        >
          {services.map((service, index) => (
            <motion.article
              key={service.id}
              id={service.id}
              initial={reducedMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: reducedMotion ? 0 : 0.8,
                delay: reducedMotion ? 0 : index * 0.04,
                ease,
              }}
              className="
                grid
                grid-cols-6
                items-start
                gap-x-3
                md:gap-x-[20px]
              "
            >
              {/* NUMBER */}

              <span className="col-start-1 row-start-1 tabular-nums">
                ({index + 1})
              </span>

              {/* SERVICE */}

              <div
                className="
                  col-start-2
                  col-span-5
                  row-start-1

                  md:col-start-3
                  md:col-span-4
                "
              >
                <h3 className="font-semibold">{service.title}</h3>

                <ul>
                  {service.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
