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
        px-[5%]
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

          text-[clamp(24px,7.2vw,34px)]
          font-medium
          leading-[1.05]
          tracking-[-0.035em]

          md:grid-cols-12
          md:gap-x-[20px]
          md:text-[2.4vw]
          md:leading-[0.95]
        "
      >
        <div
          className="
            col-span-6
            flex
            flex-col
            gap-[13vw]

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

              <span
                className="
                  col-start-1
                  row-start-1
                  font-bold
                  tabular-nums

                  md:font-medium
                "
              >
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
                  className="
                    font-medium
                    md:font-semibold
                  "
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
                  className="
                    mt-3
                    text-[clamp(16px,4.4vw,21px)]
                    md:text-[clamp(16px,4.6vw,28px)]
                    leading-[1.25]

                    md:mt-1
                    md:text-inherit
                    md:leading-[1]
                  "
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
