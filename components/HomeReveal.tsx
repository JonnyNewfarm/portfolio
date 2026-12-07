"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { usePreloaderReady } from "@/components/SitePreloader";

const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

// Times in milliseconds. All delays are relative to the preloader exit.
const NAV_DURATION = 850;
const NAV_STAGGER = 45;
const TITLE_DURATION = 1050;
const TITLE_DELAY = 140;
const TITLE_STAGGER = 120;
// Same motion and opacity curves as Kerimov's SceneImageReveal.
const IMAGE_DURATION = 1150;
const IMAGE_DELAY = 220;
const IMAGE_STAGGER = 75;
const RISE_DISTANCE = 0.1;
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
  // Sample the original curves, then interpolate linearly between samples.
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

  // Preparation happens on entry; playback waits for the counter to disappear.
  useLayoutEffect(() => {
    readyRef.current = ready;
    if (ready) startRef.current?.();
  }, [ready]);

  useLayoutEffect(() => {
    const previous = previousPath.current;
    previousPath.current = pathname;

    // Never replay on project open/close. SelectedWork owns those transitions.
    if (pathname !== "/" || previous?.startsWith("/projects/")) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof Element.prototype.animate !== "function") return;

    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const animations = new Map<Element, Animation[]>();
    let started = false;
    let observer: MutationObserver | null = null;
    let stopTimer: number | undefined;

    // Web Animations are used here so we never write or clear GSAP's inline
    // transforms on the project canvases. Only the intro animation is removed.
    const add = (
      element: HTMLElement | SVGElement,
      from: Keyframe,
      to: Keyframe,
      duration: number,
      delay: number,
      easing = EASE,
      keyframes?: Keyframe[],
    ) => {
      if (animations.has(element) || !visible(element)) return;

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

        // Remove only the intro effect, leaving CSS and GSAP intact.
        animation.finished.then(
          () => animation.cancel(),
          () => {},
        );

        if (started) animation.play();
      });
    };

    const textFrom = { transform: "translateY(105%)", opacity: 0 };
    const textTo = { transform: "translateY(0%)", opacity: 1 };
    const imageFrom = { transform: "translateY(0px)", opacity: 0 };
    const imageTo = { transform: "translateY(0px)", opacity: 1 };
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
      if (window.location.pathname !== "/") return;
      if (mobile) {
        const hero = document.querySelector<HTMLElement>("[data-mobile-hero]");

        const navbar = document.querySelector<HTMLElement>(
          "[data-portfolio-navbar]",
        );

        if (!hero || !navbar) return;

        const from = { opacity: 0 };
        const to = { opacity: 1 };

        const duration = 1000;
        const easing = "cubic-bezier(0.45, 0, 0.55, 1)";

        add(navbar, from, to, duration, 0, easing);
        add(hero, from, to, duration, 0, easing);

        return;
      }

      if (!previous?.startsWith("/services")) {
        const navTexts = Array.from(
          document.querySelectorAll<HTMLElement>("header [data-intro-nav]"),
        ).filter(visible);

        navTexts.forEach((element, index) => {
          add(element, textFrom, textTo, NAV_DURATION, index * NAV_STAGGER);
        });
      }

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
            { ...textFrom, clipPath: "inset(0 0 100% 0)" },
            { ...textTo, clipPath: "inset(0)" },
            TITLE_DURATION,
            TITLE_DELAY + index * TITLE_STAGGER,
          );
        });
      } else if (mobile) {
        const title = scope.querySelector<HTMLElement>("main h1");
        if (title) {
          add(
            title,
            { ...textFrom, clipPath: "inset(0 0 100% 0)" },
            { ...textTo, clipPath: "inset(0)" },
            TITLE_DURATION,
            TITLE_DELAY,
          );
        }
      }

      const cards = Array.from(
        scope.querySelectorAll<HTMLElement>(
          mobile ? "#selected-work a" : "[data-split-home-card]",
        ),
      ).slice(0, 2);

      cards.forEach((element, index) => {
        // Reveal the second cover first, regardless of desktop mount order.
        const cardIndex = mobile
          ? index
          : Number(element.dataset.splitHomeCard ?? index);
        const revealIndex = cardIndex === 1 ? 0 : 1;

        addImage(element, revealIndex);
      });

      // Animate the inner Canvas wrapper, not the fixed portrait button.
      // Its CSS centering and its hover coordinate system stay unchanged.
      if (!mobile) {
        const portrait = scope.querySelector<HTMLElement>(
          'button[aria-label^="Portrait of"] > div',
        );

        if (portrait) {
          addImage(portrait, 2);
        }
      }

      // The side arrow is decorative; animate just the SVG, not its anchor.
      const arrow = scope.querySelector<SVGElement>(
        "#selected-work > div > svg",
      );
      if (arrow) {
        add(
          arrow,
          { transform: "translateY(20px)", opacity: 0 },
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
      if (started || !readyRef.current || window.location.pathname !== "/")
        return;
      prepare();
      started = true;
      animations.forEach((effects) =>
        effects.forEach((animation) => animation.play()),
      );

      // A late-mounted Canvas is also revealed, but never observed indefinitely.
      stopTimer = window.setTimeout(() => observer?.disconnect(), 6000);
    };

    startRef.current = start;
    observer = new MutationObserver(prepare);
    observer.observe(document.body, { childList: true, subtree: true });
    prepare();
    start();

    // Native history navigation can begin before Next commits a new pathname.
    const stopOnProject = () => {
      if (window.location.pathname === "/") return;
      observer?.disconnect();
      animations.forEach((effects) =>
        effects.forEach((animation) => animation.cancel()),
      );
    };
    window.addEventListener("popstate", stopOnProject);

    return () => {
      startRef.current = null;
      observer?.disconnect();
      window.clearTimeout(stopTimer);
      window.removeEventListener("popstate", stopOnProject);
      animations.forEach((effects) =>
        effects.forEach((animation) => animation.cancel()),
      );
    };
  }, [pathname]);

  return null;
}
