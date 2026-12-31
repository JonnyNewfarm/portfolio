"use client";

import { useLayoutEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

const THINKING_DELAYS = [100, 210, 35, 0, 155, 65, 115, 240, 80, 190, 40];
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
        block shrink-0 overflow-hidden whitespace-nowrap
        -my-[0.08em] py-[0.08em]
        pr-[0.06em] -mr-[0.06em]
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
          {letter === " " ? "\u00a0" : letter}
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
        md:pt-[clamp(140px,17svh,190px)]
        md:pb-[20px]
      "
    >
      <div
        className="
          relative
          [container-type:inline-size]
          md:mt-auto
        "
      >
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

          <span className="sr-only hidden md:block">
            Thinking in design and syntax.
          </span>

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

          {/* DESKTOP — DESIGN + VIDEO + AND / SYNTAX */}

          <span
            aria-hidden="true"
            className="
              hidden
              -ml-[0.05em]
              grid-cols-[max-content_14.25cqw_max-content]
              items-center
              justify-between
              gap-x-[0.8cqw]
              gap-y-0
              whitespace-nowrap
              md:grid
            "
          >
            {/* FIRST LINE — THINKING IN */}

            <span
              className="
                col-start-1
                col-span-3
                row-start-1
                block
                w-fit
                ml-[0.725cqw]
                text-[8cqw]
                tracking-[-0.025em]
              "
            >
              <RevealWord
                word="THINKING IN"
                delays={THINKING_DELAYS}
                reducedMotion={reducedMotion}
              />
            </span>

            {/* SECOND LINE — DESIGN */}

            <span className="col-start-1 row-start-2 block">
              <RevealWord
                word="DESIGN"
                delays={DESIGN_DELAYS}
                reducedMotion={reducedMotion}
              />
            </span>

            {/* VIDEO */}

            <span
              className="
                relative
                col-start-2
                row-start-2
                block
                h-[1cap]
                w-full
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
                    src="/car-over-tiny.mp4"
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

            <span className="col-start-3 row-start-2 block">
              <RevealWord
                word="AND"
                delays={AND_DELAYS}
                reducedMotion={reducedMotion}
              />
            </span>

            {/* BOTTOM LINE — SYNTAX */}

            <span className="col-span-3 col-start-1 row-start-3 ml-[25%] block w-fit">
              <RevealWord
                word="SYNTAX"
                delays={SYNTAX_DELAYS}
                reducedMotion={reducedMotion}
              />
            </span>
          </span>
        </h1>

        {/* DESKTOP INTRO */}

        <div
          className="
            absolute
            left-0
            bottom-[0.1em]
            hidden
            whitespace-nowrap
            font-medium
            text-[clamp(18px,1.25vw,22px)]
            leading-[1.05]
            tracking-[-0.035em]
            md:block
          "
        >
          {["A closer look", "at what I do"].map((line, index) => (
            <div key={line} className="overflow-hidden">
              <motion.span
                initial={reducedMotion ? false : { y: "110%" }}
                animate={{ y: "0%" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.9,
                  delay: reducedMotion ? 0 : 0.45 + index * 0.08,
                  ease: EASE,
                }}
                className="block"
              >
                {line}
              </motion.span>
            </div>
          ))}
        </div>

        {/* DESKTOP SCROLL INDICATOR */}

        <div
          className="
            absolute
            right-0
            bottom-[0.1em]
            hidden
            overflow-hidden
            whitespace-nowrap
            font-medium
            text-[clamp(18px,1.25vw,22px)]
            leading-[1.05]
            tracking-[-0.035em]
            md:block
          "
        >
          <motion.span
            initial={reducedMotion ? false : { y: "110%" }}
            animate={{ y: "0%" }}
            transition={{
              duration: reducedMotion ? 0 : 0.9,
              delay: reducedMotion ? 0 : 0.61,
              ease: EASE,
            }}
            className="block"
          >
            Scroll ↓
          </motion.span>
        </div>
      </div>

      {/* MOBILE INFORMATION */}

      <div
        className="
          mt-auto
          grid
          w-full
          grid-cols-6
          gap-x-3
          pt-16

          text-[16px]
          font-medium
          leading-[1.05]
          tracking-[-0.035em]

          md:hidden
        "
      >
        {/* SCROLL INTRO */}

        <div
          className="
            col-start-1
            col-span-6
            md:col-span-4
          "
        >
          {["A closer look", "at what I do"].map((line, index) => (
            <div key={line} className="overflow-hidden">
              <motion.span
                initial={reducedMotion ? false : { y: "110%" }}
                animate={{ y: "0%" }}
                transition={{
                  duration: reducedMotion ? 0 : 0.9,
                  delay: reducedMotion ? 0 : 0.45 + index * 0.08,
                  ease: EASE,
                }}
                className="block"
              >
                {line}
              </motion.span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
