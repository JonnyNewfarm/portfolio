"use client";

import gsap from "gsap";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { PROJECTS } from "@/lib/projects";

const MAX_WAIT = 8500;
const COUNT_DURATION = 1.5;
const FINAL_DURATION = 0.3;
const EXIT_DURATION = 0.65;

let introCompleted = false;

const PreloaderReadyContext = createContext(true);

export function usePreloaderReady() {
  return useContext(PreloaderReadyContext);
}

type Props = {
  children: ReactNode;
  entryPath: string;
};

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve) => {
    const image = new window.Image();

    let settled = false;

    const done = () => {
      if (settled) return;

      settled = true;

      image.onload = null;
      image.onerror = null;

      resolve();
    };

    const decode = () => {
      if (typeof image.decode === "function") {
        image.decode().then(done, done);
      } else {
        done();
      }
    };

    image.onload = decode;
    image.onerror = done;
    image.src = src;

    if (image.complete && image.naturalWidth > 0) {
      decode();
    }
  });
}

export default function SitePreloader({ children, entryPath }: Props) {
  const [initialPath] = useState(entryPath);
  const [hadIntro] = useState(() => !introCompleted);

  const [ready, setReady] = useState(() => introCompleted);
  const [finished, setFinished] = useState(() => introCompleted);

  const [theme, setTheme] = useState<"light" | "dark">("light");

  const contentRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const countTextRef = useRef<HTMLSpanElement>(null);

  /*
   * THEME
   */

  useLayoutEffect(() => {
    const html = document.documentElement;

    const updateTheme = () => {
      const stored = localStorage.getItem("theme");

      const next =
        html.dataset.theme === "light" || html.dataset.theme === "dark"
          ? html.dataset.theme
          : stored === "light" || stored === "dark"
            ? stored
            : window.matchMedia("(prefers-color-scheme: dark)").matches
              ? "dark"
              : "light";

      setTheme(next);
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(html, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  /*
   * PRELOADER
   */

  useLayoutEffect(() => {
    if (!hadIntro) return;

    const content = contentRef.current;
    const overlay = overlayRef.current;
    const countText = countTextRef.current;

    if (!content || !overlay || !countText) return;

    const isHomeEntry = initialPath === "/";

    const isMobile = window.matchMedia("(max-width: 767px)").matches;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const oldOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    let cancelled = false;
    let frame = 0;
    let safetyTimer = 0;

    let exitTween: gsap.core.Tween | null = null;

    const progress = { value: 0 };

    /*
     * COUNTER
     */

    const renderProgress = () => {
      const value = Math.max(0, Math.min(100, Math.floor(progress.value)));

      countText.textContent = String(value).padStart(3, "0");
    };

    renderProgress();

    const animateCount = (value: number, duration: number) =>
      new Promise<void>((resolve) => {
        gsap.to(progress, {
          value,
          duration: reducedMotion ? 0 : duration,
          ease: "none",
          overwrite: true,
          onUpdate: renderProgress,
          onComplete: resolve,
        });
      });

    /*
     * PRELOAD ASSETS
     */

    const sources = isHomeEntry
      ? [
          ...new Set([
            "/portrait.jpg",
            ...PROJECTS.slice(0, 2).map((project) => project.images[0]),
          ]),
        ]
      : [];

    /*
     * WAIT FOR PAGE
     */

    const waitForPage = () =>
      new Promise<void>((resolve) => {
        const began = performance.now();

        const check = () => {
          if (cancelled) {
            resolve();
            return;
          }

          let pageReady = false;

          if (isHomeEntry) {
            const hero = content.querySelector("main h1");

            const portrait = content.querySelector<HTMLImageElement>(
              'img[alt="Portrait of Jonas Nygaard"], img[src="/portrait.jpg"]',
            );

            const portraitReady = Boolean(
              portrait && portrait.complete && portrait.naturalWidth > 0,
            );

            const covers = isMobile
              ? content.querySelectorAll("#selected-work a")
              : content.querySelectorAll("[data-split-home-card] canvas");

            pageReady = Boolean(hero) && portraitReady && covers.length >= 2;
          } else if (initialPath.startsWith("/services")) {
            pageReady = Boolean(content.querySelector("#services"));
          } else {
            pageReady = Boolean(content.querySelector("main"));
          }

          if (pageReady || performance.now() - began > 4000) {
            resolve();
            return;
          }

          frame = requestAnimationFrame(check);
        };

        check();
      });

    /*
     * FINISH
     */

    const finish = () => {
      if (cancelled) return;

      introCompleted = true;

      document.body.style.overflow = oldOverflow;

      setFinished(true);
    };

    /*
     * START
     */

    const start = async () => {
      const tasks: Promise<unknown>[] = sources.map((src) => preloadImage(src));

      tasks.push(document.fonts ? document.fonts.ready : Promise.resolve());

      tasks.push(waitForPage());

      const safety = new Promise<void>((resolve) => {
        safetyTimer = window.setTimeout(resolve, MAX_WAIT);
      });

      const assetsReady = Promise.race([Promise.allSettled(tasks), safety]);

      // Count smoothly while assets are loading.

      await Promise.all([animateCount(90, COUNT_DURATION), assetsReady]);

      if (cancelled) return;

      window.clearTimeout(safetyTimer);

      // Finish counter.

      await animateCount(100, FINAL_DURATION);

      if (cancelled) return;

      progress.value = 100;

      renderProgress();

      // Reveal website.

      gsap.set(content, {
        autoAlpha: 1,
      });

      setReady(true);

      if (reducedMotion) {
        finish();
        return;
      }

      exitTween = gsap.to(overlay, {
        autoAlpha: 0,
        duration: EXIT_DURATION,
        ease: "power2.inOut",
        onComplete: finish,
      });
    };

    void start();

    return () => {
      cancelled = true;

      window.clearTimeout(safetyTimer);

      cancelAnimationFrame(frame);

      exitTween?.kill();

      gsap.killTweensOf(progress);

      document.body.style.overflow = oldOverflow;
    };
  }, [hadIntro, initialPath]);

  return (
    <>
      <PreloaderReadyContext.Provider value={ready}>
        <div ref={contentRef} style={ready ? undefined : { opacity: 0 }}>
          {children}
        </div>
      </PreloaderReadyContext.Provider>

      {!finished && (
        <div
          ref={overlayRef}
          role="status"
          aria-label="Loading portfolio"
          className="
            fixed
            inset-0
            z-[20000]
            grid
            place-items-center
            overflow-hidden
          "
          style={{
            backgroundColor: theme === "dark" ? "#0c0c0c" : "#fafafa",

            color: theme === "dark" ? "#e7e3dd" : "#0c0c0c",

            touchAction: "none",
          }}
        >
          <span
            ref={countTextRef}
            aria-hidden="true"
            className="
              w-[3ch]
              text-right
              text-[20px]
              font-bold
              tabular-nums
              leading-none
              tracking-normal
              md:text-[24px]
            "
          >
            000
          </span>
        </div>
      )}
    </>
  );
}
