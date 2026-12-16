"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(SplitText, ScrollTrigger);

const EMAIL = "jonasnygaard96@gmail.com";

const description =
  "Have a project in mind or something you’d like to explore? Whether you have a clear direction or just an idea, I’d love to hear about it. I’m open to new projects, creative collaborations and interesting opportunities.";
export default function ServicesContact() {
  const textRef = useRef<HTMLParagraphElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle",
  );

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setCopyStatus("idle");
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const text = textRef.current;

    if (!text) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (reducedMotion) return;

    const split = SplitText.create(text, {
      type: "lines",
      mask: "lines",
      autoSplit: true,

      onSplit(self) {
        // Prevent clipping with tight line-height.
        gsap.set(self.masks, {
          paddingTop: "0.12em",
          paddingBottom: "0.2em",
          marginTop: "-0.12em",
          marginBottom: "-0.2em",
        });

        return gsap.from(self.lines, {
          yPercent: 120,
          duration: 0.9,
          stagger: 0.075,
          ease: "power4.out",

          scrollTrigger: {
            trigger: text,
            start: "top 90%",
            once: true,
          },
        });
      },
    });

    return () => {
      split.revert();
    };
  }, []);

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
        <p
          ref={textRef}
          className="
            col-start-1
            col-span-5

            text-left
            text-[clamp(22px,5vw,32px)]
            font-medium
            leading-[0.9]
            tracking-[-0.04em]

            md:col-span-7
            md:text-[2.9vw]
          "
        >
          {description}
        </p>

        {/* COPY EMAIL */}

        <div
          className="
            col-start-1
            col-span-6
            mt-6

            md:col-span-7
            md:mt-8
          "
        >
          <button
            type="button"
            onClick={copyEmail}
            aria-label={`Copy email address: ${EMAIL}`}
            className="
              w-fit
              cursor-pointer
              text-left
              text-[clamp(14px,1.3vw,22px)]
              font-semibold
              leading-none
              tracking-[-0.035em]
              underline
              underline-offset-4
              decoration-1

              transition-opacity
              duration-300
              hover:opacity-60
            "
          >
            {EMAIL}
          </button>

          <span
            aria-live="polite"
            className="
              ml-3
              text-[clamp(14px,1.3vw,22px)]
              font-medium
              tracking-[-0.035em]
              opacity-60
            "
          >
            {copyStatus === "copied"
              ? "Copied!"
              : copyStatus === "error"
                ? "Copy failed"
                : ""}
          </span>
        </div>
      </div>
    </section>
  );
}
