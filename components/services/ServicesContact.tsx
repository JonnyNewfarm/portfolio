"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const EMAIL = "jonasnygaard96@gmail.com";
const ease = [0.16, 1, 0.3, 1] as const;

const description =
  "Have an idea, a project in mind, or a website that could be so much more? I design and develop thoughtful digital experiences, from custom websites to interactive details and animations. Whether you have a clear direction or just something you'd like to explore, I'd love to hear about it. Send me a message, and we can take it from there.";

export default function ServicesContact() {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!copied && !error) return;
    const timeout = window.setTimeout(() => {
      setCopied(false);
      setError(false);
    }, 2500);
    return () => window.clearTimeout(timeout);
  }, [copied, error]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setError(false);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = EMAIL;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const success = document.execCommand("copy");
        document.body.removeChild(textarea);
        setCopied(success);
        setError(!success);
      } catch {
        setCopied(false);
        setError(true);
      }
    }
  };

  return (
    <section
      id="contact"
      className="relative mx-auto w-full px-[3%] pt-24 pb-24 md:pt-[clamp(100px,14vw,250px)] md:pb-[clamp(120px,16vw,290px)]"
    >
      <div className="text-[clamp(19px,2.1vw,36px)] font-medium leading-[1.17] tracking-[-0.035em]">
        <motion.p
          initial={reducedMotion ? false : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: reducedMotion ? 0 : 0.9, ease }}
          className="w-full md:w-[76%]"
        >
          {description}
        </motion.p>
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: reducedMotion ? 0 : 0.8, ease }}
          className="mt-4 flex flex-col items-start text-[clamp(16px,1.55vw,26px)] md:mt-[1.1vw]"
        >
          <button
            type="button"
            onClick={copyEmail}
            aria-label={`Copy email address: ${EMAIL}`}
            className="group inline-flex max-w-full cursor-pointer items-center gap-2 text-left transition-opacity duration-300 hover:opacity-50"
          >
            <span className="break-all">{EMAIL}</span>
            {copied ? (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0"
                aria-hidden="true"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>
            ) : (
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              >
                <rect x="8" y="8" width="12" height="12" rx="1" />
                <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
              </svg>
            )}
          </button>
          <span className="sr-only" role="status">
            {copied ? "Copied!" : error ? "Couldn't copy email." : null}
          </span>
        </motion.div>
      </div>
    </section>
  );
}
