"use client";

import { useLayoutEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

const DESIGN_DELAYS = [100, 210, 35, 0, 155, 65];
const AND_DELAYS = [140, 40, 190];
const SYNTAX_DELAYS = [155, 45, 210, 80, 0, 125];

const MOBILE_LINES = ["DESIGN,", "SYNTAX", "AND MOTION."];

function RevealWord({
  word,
  delays,
  reducedMotion,
}: {
  word: string;
  delays: number[];
  reducedMotion: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className="
        block
        shrink-0
        overflow-hidden
        whitespace-nowrap
        -my-[0.08em]
        py-[0.08em]
        pr-[0.06em]
        -mr-[0.06em]
      "
    >
      {word.split("").map((letter, index) => (
        <motion.span
          key={index}
          initial={reducedMotion ? false : { y: "115%" }}
          animate={{ y: "0%" }}
          transition={{
            duration: reducedMotion ? 0 : 1.1,
            delay: reducedMotion ? 0 : 0.14 + (delays[index] ?? 0) / 1000,
            ease: EASE,
          }}
          className="inline-block"
        >
          {letter}
        </motion.span>
      ))}
    </span>
  );
}

export default function ServicesTitleHero() {
  const reducedMotion = useReducedMotion() ?? false;

  const [isDesktop, setIsDesktop] = useState(false);

  useLayoutEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");

    const updateViewport = () => {
      setIsDesktop(media.matches);
    };

    updateViewport();

    media.addEventListener("change", updateViewport);

    return () => {
      media.removeEventListener("change", updateViewport);
    };
  }, []);

  return (
    <section
      className="
        relative
        flex
        min-h-svh
        w-full
        flex-col
        px-3
        pt-[100px]
        pb-5

        md:px-[20px]
        md:pt-[clamp(160px,24svh,250px)]
        md:pb-[20px]
      "
    >
      <div className="[container-type:inline-size]">
        <h1
          className="
            w-full
            text-left
            font-black
            uppercase
            text-[8.2cqw]
            leading-[0.92]
            tracking-[-0.025em]

            md:text-[14.5cqw]
            md:leading-[0.76]
            md:tracking-[-0.035em]
          "
        >
          <span className="sr-only md:hidden">Design, syntax and motion.</span>

          <span className="sr-only hidden md:block">Design and syntax</span>

          {/* MOBILE */}

          <span aria-hidden="true" className="block md:hidden">
            {MOBILE_LINES.map((line, index) => (
              <span
                key={line}
                className="
                  block
                  overflow-hidden
                  whitespace-nowrap
                  -my-[0.08em]
                  py-[0.08em]
                "
              >
                <motion.span
                  initial={reducedMotion ? false : { y: "115%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.9,
                    delay: reducedMotion ? 0 : 0.1 + index * 0.08,
                    ease: EASE,
                  }}
                  className="block"
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </span>

          {/* DESKTOP */}

          <span className="hidden md:block">
            {/* DESIGN — VIDEO — AND */}

            <span
              className="
                flex
                w-full
                items-center
                gap-[0.8cqw]
                whitespace-nowrap
              "
            >
              {/* DESIGN */}

              <span className="block w-fit shrink-0">
                <RevealWord
                  word="DESIGN"
                  delays={DESIGN_DELAYS}
                  reducedMotion={reducedMotion}
                />
              </span>

              {/* VIDEO */}

              <span
                aria-hidden="true"
                className="
                  relative
                  block
                  h-[1cap]
                  min-w-0
                  flex-1
                  overflow-hidden
                "
              >
                <motion.span
                  initial={reducedMotion ? false : { y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{
                    duration: reducedMotion ? 0 : 1.15,
                    delay: reducedMotion ? 0 : 0.32,
                    ease: EASE,
                  }}
                  className="relative block h-full w-full"
                >
                  {isDesktop && (
                    <video
                      src="/city.mp4"
                      autoPlay={!reducedMotion}
                      muted
                      loop
                      playsInline
                      poster="/city-poster.jpg"
                      preload="auto"
                      disablePictureInPicture
                      className="
                        pointer-events-none
                        absolute
                        inset-0
                        h-full
                        w-full
                        object-cover
                      "
                    />
                  )}
                </motion.span>
              </span>

              {/* AND */}

              <span className="block shrink-0">
                <RevealWord
                  word="AND"
                  delays={AND_DELAYS}
                  reducedMotion={reducedMotion}
                />
              </span>
            </span>

            {/* SYNTAX */}

            <span className="relative ml-[25%] block">
              <RevealWord
                word="SYNTAX"
                delays={SYNTAX_DELAYS}
                reducedMotion={reducedMotion}
              />
            </span>
          </span>
        </h1>
      </div>

      {/* SERVICES / SCROLL INDICATOR */}

      <div
        className="
          mt-auto
          flex
          w-full
          items-center
          gap-x-3
          pt-16
          text-[clamp(20px,2.4vw,40px)]
          font-semibold
          leading-none
          tracking-[-0.035em]

          md:grid
          md:grid-cols-12
          md:gap-x-5
        "
      >
        <div className="col-start-1 col-span-3 overflow-hidden md:col-span-6">
          <motion.span
            initial={reducedMotion ? false : { y: "110%" }}
            animate={{ y: "0%" }}
            transition={{
              duration: reducedMotion ? 0 : 0.9,
              delay: reducedMotion ? 0 : 0.45,
              ease: EASE,
            }}
            className="block"
          >
            Services
          </motion.span>
        </div>

        <div className="col-start-4 col-span-2 overflow-hidden md:col-start-7">
          <motion.div
            initial={reducedMotion ? false : { y: "110%" }}
            animate={{ y: "0%" }}
            transition={{
              duration: reducedMotion ? 0 : 0.9,
              delay: reducedMotion ? 0 : 0.55,
              ease: EASE,
            }}
          >
            <a
              href="#services-list"
              aria-label="Scroll to services"
              className="group hidden md:block w-fit"
            >
              <svg
                aria-hidden="true"
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="square"
                className="
                  h-6
                  w-6
                  shrink-0
                  transition-transform
                  duration-500
                  group-hover:translate-y-1

                  md:h-8
                  md:w-8
                "
              >
                <path d="M12 3V20M4 12L12 20L20 12" />
              </svg>
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
