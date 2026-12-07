"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { usePreloaderReady } from "@/components/SitePreloader";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

const NAV_DURATION = 850;
const NAV_STAGGER = 45;

const TITLE_DURATION = 1050;
const TITLE_DELAY = 140;
const TITLE_STAGGER = 120;

const IMAGE_DURATION = 1150;
const IMAGE_DELAY = 220;
const IMAGE_STAGGER = 75;

const RISE_DISTANCE = 0.15;
const OVERSHOOT = 1.0;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

function easeOutBack(t: number) {
  const c = OVERSHOOT;

  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

function smoothstep(t: number, min: number, max: number) {
  const x = clamp01((t - min) / (max - min));

  return x * x * (3 - 2 * x);
}

function imageKeyframes(distance: number): Keyframe[] {
  return Array.from({ length: 121 }, (_, index) => {
    const t = index / 120;
    const landing = easeOutBack(t);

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

    const animations = new Map<Element, Animation[]>();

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

      const effects = [
        element.animate(keyframes ?? [from, to], {
          duration,
          delay,
          easing,
          fill: "both",
        }),
      ];

      animations.set(element, effects);

      effects.forEach((animation) => {
        animation.pause();
        animation.currentTime = 0;

        animation.finished.then(
          () => animation.cancel(),
          () => {},
        );

        if (started) animation.play();
      });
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

      // ========================================
      // MOBILE — HOME + PROJECT DETAILS
      // ========================================
      if (mobile) {
        if (mobilePrepared || started) return;

        const content = document.querySelector<HTMLElement>(
          pathname === "/" ? "[data-mobile-hero]" : "[data-mobile-project]",
        );

        const navTexts = Array.from(
          document.querySelectorAll<HTMLElement>("header [data-intro-nav]"),
        ).filter(visible);

        if (!content || !visible(content) || !navTexts.length) return;

        // Navbar — same reveal as desktop
        navTexts.forEach((element, index) => {
          add(element, textFrom, textTo, 850, index * 25);
        });

        // Typography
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

        // Image — same motion curve as desktop, shorter distance
        const image = content.querySelector<HTMLImageElement>("img");

        if (image) {
          add(
            image,
            imageFrom,
            imageTo,
            1050,
            40,
            "linear",
            imageKeyframes(window.innerHeight * 0.045),
          );
        }

        mobilePrepared = true;

        return;
      }

      // ========================================
      // DESKTOP — EXISTING ANIMATIONS
      // ========================================

      const navTexts = Array.from(
        document.querySelectorAll<HTMLElement>("header [data-intro-nav]"),
      ).filter(visible);

      navTexts.forEach((element, index) => {
        add(element, textFrom, textTo, NAV_DURATION, index * NAV_STAGGER);
      });

      const root = document.querySelector<HTMLElement>(
        "[data-home-reveal-root]",
      );

      const scope = root ?? document;

      const hero = scope.querySelector<HTMLElement>(
        '[aria-label="Introduction"] h1',
      );

      if (hero) {
        const spans = Array.from(hero.children).filter(
          (element): element is HTMLElement =>
            element instanceof HTMLElement && visible(element),
        );

        const lines = spans.length ? spans : [hero];

        lines.forEach((element, index) => {
          add(
            element,
            {
              ...textFrom,
              clipPath: "inset(0 0 100% 0)",
            },
            {
              ...textTo,
              clipPath: "inset(0)",
            },
            TITLE_DURATION,
            TITLE_DELAY + index * TITLE_STAGGER,
          );
        });
      }

      const cards = Array.from(
        scope.querySelectorAll<HTMLElement>("[data-split-home-card]"),
      ).slice(0, 2);

      cards.forEach((element, index) => {
        const cardIndex = Number(element.dataset.splitHomeCard ?? index);

        const revealIndex = cardIndex === 1 ? 0 : 1;

        addImage(element, revealIndex);
      });

      const portrait = scope.querySelector<HTMLElement>(
        'button[aria-label^="Portrait of"] > div',
      );

      if (portrait) {
        addImage(portrait, 2);
      }

      const arrow = scope.querySelector<SVGElement>(
        "#selected-work > div > svg",
      );

      if (arrow) {
        add(
          arrow,
          {
            transform: "translateY(20px)",
            opacity: 0,
          },
          imageTo,
          850,
          IMAGE_DELAY + 2 * IMAGE_STAGGER,
        );
      }

      scope
        .querySelectorAll<HTMLElement>("[data-intro-meta]")
        .forEach((element, index) => {
          add(
            element,
            textFrom,
            textTo,
            850,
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

      animations.forEach((effects) => {
        effects.forEach((animation) => animation.play());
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

      animations.forEach((effects) => {
        effects.forEach((animation) => animation.cancel());
      });
    };

    window.addEventListener("popstate", stopOnNavigation);

    return () => {
      startRef.current = null;

      observer?.disconnect();

      window.clearTimeout(stopTimer);

      window.removeEventListener("popstate", stopOnNavigation);

      animations.forEach((effects) => {
        effects.forEach((animation) => animation.cancel());
      });
    };
  }, [pathname]);

  return null;
}
