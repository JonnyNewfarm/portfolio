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
            <article
              key={service.id}
              id={service.id}
              className="
                grid
                grid-cols-6
                items-start
                gap-x-3
                md:gap-x-[20px]
              "
            >
              {/* STATIC NUMBER */}

              <span className="col-start-1 row-start-1 tabular-nums">
                ({index + 1})
              </span>

              {/* SERVICE */}

              <motion.div
                initial={reducedMotion ? false : "hidden"}
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className="
                  col-start-2
                  col-span-5
                  row-start-1

                  md:col-start-3
                  md:col-span-4
                "
              >
                {/* TITLE */}

                <motion.h3
                  className="font-semibold"
                  variants={{
                    hidden: {
                      opacity: 0,
                      y: 20,
                    },
                    visible: {
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: reducedMotion ? 0 : 0.8,
                        delay: reducedMotion ? 0 : index * 0.04,
                        ease,
                      },
                    },
                  }}
                >
                  {service.title}
                </motion.h3>

                {/* DESCRIPTION REVEAL */}

                <motion.ul
                  variants={{
                    hidden: {},
                    visible: {
                      transition: {
                        delayChildren: reducedMotion ? 0 : 0.08,
                        staggerChildren: reducedMotion ? 0 : 0.06,
                      },
                    },
                  }}
                >
                  {service.items.map((item) => (
                    <li
                      key={item}
                      className="
                        overflow-hidden
                        pb-[0.15em]
                        -mb-[0.15em]
                      "
                    >
                      <motion.span
                        className="block"
                        variants={{
                          hidden: {
                            y: "110%",
                          },
                          visible: {
                            y: "0%",
                            transition: {
                              duration: reducedMotion ? 0 : 0.85,
                              ease,
                            },
                          },
                        }}
                      >
                        {item}
                      </motion.span>
                    </li>
                  ))}
                </motion.ul>
              </motion.div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
