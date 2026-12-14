"use client";

import { useLayoutEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(SplitText, ScrollTrigger);

const ease = [0.16, 1, 0.3, 1] as const;

const services = [
  {
    id: "web-design",
    title: "Web design",
    description:
      "Distinctive digital experiences shaped around your identity. Thoughtful layouts, typography and carefully crafted interfaces that make an impression.",
  },
  {
    id: "web-development",
    title: "Web development",
    description:
      "Custom websites built from the ground up. Responsive, performant and developed with modern technologies to create seamless digital experiences.",
  },
  {
    id: "motion-design",
    title: "Animation",
    description:
      "Motion brings digital experiences to life. From subtle interactions and creative transitions to expressive animations and immersive web experiences.",
  },
];

function DescriptionReveal({
  text,
  reducedMotion,
}: {
  text: string;
  reducedMotion: boolean | null;
}) {
  const ref = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element || reducedMotion) return;

    const split = SplitText.create(element, {
      type: "lines",
      mask: "lines",
      autoSplit: true,

      onSplit(self) {
        return gsap.fromTo(
          self.lines,
          {
            yPercent: 110,
          },
          {
            yPercent: 0,
            duration: 0.85,
            stagger: 0.06,
            delay: 0.08,
            ease: "power3.out",

            scrollTrigger: {
              trigger: element,
              start: "top 95%",
              once: true,
            },
          },
        );
      },
    });

    return () => {
      split.revert();
    };
  }, [text, reducedMotion]);

  return (
    <p
      ref={ref}
      className="
  mt-3
  text-[clamp(16px,4.4vw,21px)]
  leading-[1.25]

  md:mt-2
  md:max-w-[75%]
  md:text-inherit
  md:leading-[1.1]
"
    >
      {text}
    </p>
  );
}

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
md:gap-[2em]          "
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

                {/* DESCRIPTION */}

                <DescriptionReveal
                  text={service.description}
                  reducedMotion={reducedMotion}
                />
              </motion.div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
