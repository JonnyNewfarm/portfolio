"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { usePreloaderReady } from "@/components/SitePreloader";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const TITLE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

const NAV_DURATION = 850;
const NAV_STAGGER = 45;

const TITLE_DURATION = 1100;
const TITLE_DELAY = 140;

const LETTER_DELAYS = [
  100, // N
  210, // E
  35, // W
  0, // F
  155, // A
  65, // R
  115, // M
  240, // TM
];

const IMAGE_DURATION = 1150;
const IMAGE_DELAY = 220;
const IMAGE_STAGGER = 75;

const RISE_DISTANCE = 0.15;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

function easeOutQuart(t: number) {
  return 1 - Math.pow(1 - t, 4);
}

function smoothstep(t: number, min: number, max: number) {
  const x = clamp01((t - min) / (max - min));

  return x * x * (3 - 2 * x);
}

function imageKeyframes(distance: number): Keyframe[] {
  return Array.from({ length: 121 }, (_, index) => {
    const t = index / 120;
    const landing = easeOutQuart(t);

    return {
      offset: t,
      transform: `translateY(${distance * (1 - landing)}px)`,
      opacity: smoothstep(t, 0, 0.55),
    };
  });
}

function visible(element: HTMLElement | SVGElement) {
  return element.getClientRects().length > 0;
}

export default function HomeReveal() {
  const pathname = usePathname();
  const ready = usePreloaderReady();

  const previousPath = useRef<string | null>(null);
  const readyRef = useRef(ready);
  const startRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    readyRef.current = ready;

    if (ready) startRef.current?.();
  }, [ready]);

  useLayoutEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;

    const mobile = window.matchMedia("(max-width: 767px)").matches;

    if (mobile) {
      if (pathname !== "/" && !pathname.startsWith("/projects/")) {
        return;
      }
    } else {
      if (pathname !== "/" || previous?.startsWith("/projects/")) {
        return;
      }
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    if (typeof Element.prototype.animate !== "function") {
      return;
    }

    const animations = new Map<Element, Animation>();

    let started = false;
    let mobilePrepared = false;

    let observer: MutationObserver | null = null;
    let stopTimer: number | undefined;

    const add = (
      element: HTMLElement | SVGElement,
      from: Keyframe,
      to: Keyframe,
      duration: number,
      delay: number,
      easing = EASE,
      keyframes?: Keyframe[],
    ) => {
      if (
        previous?.startsWith("/services") &&
        pathname === "/" &&
        element.closest("header, [data-portfolio-navbar]")
      ) {
        return;
      }

      if (animations.has(element) || !visible(element)) {
        return;
      }

      const animation = element.animate(keyframes ?? [from, to], {
        duration,
        delay,
        easing,
        fill: "both",
      });

      animations.set(element, animation);

      animation.pause();
      animation.currentTime = 0;

      animation.finished.then(
        () => animation.cancel(),
        () => {},
      );

      if (started) animation.play();
    };

    const textFrom = {
      transform: "translateY(105%)",
      opacity: 0,
    };

    const textTo = {
      transform: "translateY(0%)",
      opacity: 1,
    };

    const imageFrom = {
      transform: "translateY(0px)",
      opacity: 0,
    };

    const imageTo = {
      transform: "translateY(0px)",
      opacity: 1,
    };

    const addImage = (element: HTMLElement, revealIndex: number) => {
      add(
        element,
        imageFrom,
        imageTo,
        IMAGE_DURATION,
        IMAGE_DELAY + revealIndex * IMAGE_STAGGER,
        "linear",
        imageKeyframes(window.innerHeight * RISE_DISTANCE),
      );
    };

    const prepare = () => {
      if (window.location.pathname !== pathname) return;

      const navTexts = Array.from(
        document.querySelectorAll<HTMLElement>("header [data-intro-nav]"),
      ).filter(visible);

      // MOBILE

      if (mobile) {
        if (mobilePrepared || started) return;

        const content = document.querySelector<HTMLElement>(
          pathname === "/" ? "[data-mobile-hero]" : "[data-mobile-project]",
        );

        if (!content || !visible(content) || !navTexts.length) {
          return;
        }

        navTexts.forEach((element, index) => {
          add(element, textFrom, textTo, NAV_DURATION, index * 25);
        });

        content
          .querySelectorAll<HTMLElement>("figcaption > span, h1")
          .forEach((element, index) => {
            add(
              element,
              {
                opacity: 0,
                transform: "translateY(35%)",
                clipPath: "inset(0 0 100% 0)",
              },
              {
                opacity: 1,
                transform: "translateY(0%)",
                clipPath: "inset(0)",
              },
              1000,
              40 + index * 30,
            );
          });

        const images = Array.from(
          content.querySelectorAll<HTMLImageElement>("img"),
        ).slice(0, pathname === "/" ? 1 : 3);

        const keyframes = imageKeyframes(window.innerHeight * 0.045);

        images.forEach((image, index) => {
          add(
            image,
            imageFrom,
            imageTo,
            1050,
            40 + index * IMAGE_STAGGER,
            "linear",
            keyframes,
          );
        });

        mobilePrepared = true;

        return;
      }

      // DESKTOP NAVBAR

      navTexts.forEach((element, index) => {
        add(element, textFrom, textTo, NAV_DURATION, index * NAV_STAGGER);
      });

      // NEWFARM

      const letters = Array.from(
        document.querySelectorAll<HTMLElement>("[data-intro-letter]"),
      ).filter(visible);

      letters.forEach((letter, index) => {
        add(
          letter,
          {
            transform: "translateY(115%)",
          },
          {
            transform: "translateY(0%)",
          },
          TITLE_DURATION,
          TITLE_DELAY + (LETTER_DELAYS[index] ?? 0),
          TITLE_EASE,
        );
      });

      // PORTRAIT

      const portrait = document.querySelector<HTMLElement>(
        "[data-intro-portrait]",
      );

      if (portrait) {
        add(
          portrait,
          {
            transform: "translateY(105%)",
          },
          {
            transform: "translateY(0%)",
          },
          1150,
          TITLE_DELAY + 180,
          TITLE_EASE,
        );
      }

      const scope =
        document.querySelector<HTMLElement>("[data-home-reveal-root]") ??
        document.querySelector<HTMLElement>("main");

      if (!scope) return;

      // PROJECT IMAGES

      const cards = Array.from(
        scope.querySelectorAll<HTMLElement>("[data-split-home-card]"),
      );

      cards.forEach((element, index) => {
        const cardIndex = Number(element.dataset.splitHomeCard ?? index);

        addImage(
          element,
          cardIndex === 0 ? 1 : cardIndex === 1 ? 0 : cardIndex,
        );
      });

      // ARROW

      // SELECTED WORK LABEL

      const label = scope.querySelector<HTMLElement>(
        "[data-selected-work-label]",
      );

      if (label) {
        add(
          label,
          imageFrom,
          imageTo,
          IMAGE_DURATION,
          IMAGE_DELAY,
          "linear",
          imageKeyframes(window.innerHeight * 0.045),
        );
      }

      // OSLO / LOCAL TIME

      scope
        .querySelectorAll<HTMLElement>("[data-intro-meta]")
        .forEach((element, index) => {
          add(
            element,
            textFrom,
            textTo,
            NAV_DURATION,
            TITLE_DELAY + index * NAV_STAGGER,
          );
        });
    };

    const start = () => {
      if (
        started ||
        !readyRef.current ||
        window.location.pathname !== pathname
      ) {
        return;
      }

      prepare();

      if (mobile && !mobilePrepared) return;

      started = true;

      animations.forEach((animation) => {
        animation.play();
      });

      if (mobile) {
        observer?.disconnect();
      } else {
        stopTimer = window.setTimeout(() => observer?.disconnect(), 6000);
      }
    };

    startRef.current = start;

    observer = new MutationObserver(() => {
      prepare();
      start();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    prepare();
    start();

    const stopOnNavigation = () => {
      if (window.location.pathname === pathname) return;

      observer?.disconnect();

      animations.forEach((animation) => {
        animation.cancel();
      });
    };

    window.addEventListener("popstate", stopOnNavigation);

    return () => {
      startRef.current = null;

      observer?.disconnect();

      window.clearTimeout(stopTimer);

      window.removeEventListener("popstate", stopOnNavigation);

      animations.forEach((animation) => {
        animation.cancel();
      });
    };
  }, [pathname]);

  return null;
}
