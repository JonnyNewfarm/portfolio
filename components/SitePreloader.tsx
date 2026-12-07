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
const MIN_DISPLAY = 1100;
const EXIT_DURATION = 0.55;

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

    if (image.complete && image.naturalWidth > 0) decode();
  });
}

export default function SitePreloader({ children, entryPath }: Props) {
  // Use the initial route only; internal navigation never restarts the loader.
  const [initialPath] = useState(entryPath);
  const [hadIntro] = useState(() => !introCompleted);
  const [finished, setFinished] = useState(() => introCompleted);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const contentRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const countTextRef = useRef<HTMLSpanElement>(null);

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

  useLayoutEffect(() => {
    if (!hadIntro) return;

    const content = contentRef.current;
    const overlay = overlayRef.current;
    const countText = countTextRef.current;
    if (!content || !overlay || !countText) return;

    const isHomeEntry = initialPath === "/";
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let cancelled = false;
    let loadingFinished = false;
    let frame = 0;
    let safetyTimer = 0;
    let minimumTimer = 0;
    let exitTween: gsap.core.Tween | null = null;
    const startedAt = performance.now();
    const progress = { value: 1 };

    const renderProgress = () => {
      countText.textContent = `${Math.max(1, Math.round(Math.min(100, progress.value)))}\u2009%`;
    };

    renderProgress();

    const sources = isHomeEntry
      ? [
          ...new Set([
            "/portrait.jpg",
            ...PROJECTS.slice(0, 2).map((project) => project.images[0]),
          ]),
        ]
      : initialPath.startsWith("/services")
        ? ["/work/ker-1.jpg", "/work/cal-1.jpg", "/work/ker-5.jpg"]
        : [];

    const totalTasks = sources.length + 2;
    let completedTasks = 0;

    const advanceProgress = () => {
      if (cancelled || loadingFinished) return;
      completedTasks++;

      gsap.to(progress, {
        value: Math.min(96, (completedTasks / totalTasks) * 96),
        duration: reducedMotion ? 0 : 0.8,
        ease: "power2.out",
        overwrite: true,
        onUpdate: renderProgress,
      });
    };

    const waitForPage = () =>
      new Promise<void>((resolve) => {
        const began = performance.now();

        const check = () => {
          if (cancelled) {
            resolve();
            return;
          }

          let ready = false;

          if (isHomeEntry) {
            const hero = content.querySelector("main h1");
            const portrait = isMobile
              ? content.querySelector('img[src="/portrait.jpg"]')
              : content.querySelector(
                  'button[aria-label^="Portrait of Jonas Nygaard"] canvas',
                );
            const covers = isMobile
              ? content.querySelectorAll("#selected-work a")
              : content.querySelectorAll("[data-split-home-card] canvas");

            ready = Boolean(hero) && Boolean(portrait) && covers.length >= 2;
          } else if (initialPath.startsWith("/services")) {
            ready =
              Boolean(content.querySelector("#services")) &&
              (isMobile || Boolean(content.querySelector("#services canvas")));
          } else {
            ready = Boolean(content.querySelector("main"));
          }

          if (ready || performance.now() - began > 4000) {
            resolve();
            return;
          }

          frame = requestAnimationFrame(check);
        };

        check();
      });

    const finish = () => {
      if (cancelled) return;
      introCompleted = true;
      document.body.style.overflow = oldOverflow;
      setFinished(true);
    };

    const start = async () => {
      const tasks: Promise<unknown>[] = sources.map((src) =>
        preloadImage(src).then(advanceProgress),
      );

      tasks.push(
        document.fonts
          ? document.fonts.ready.then(advanceProgress, advanceProgress)
          : Promise.resolve().then(advanceProgress),
      );
      tasks.push(waitForPage().then(advanceProgress));

      const safety = new Promise<void>((resolve) => {
        safetyTimer = window.setTimeout(resolve, MAX_WAIT);
      });

      await Promise.race([Promise.allSettled(tasks), safety]);
      if (cancelled) return;

      loadingFinished = true;
      window.clearTimeout(safetyTimer);

      const remaining = Math.max(
        0,
        MIN_DISPLAY - (performance.now() - startedAt),
      );
      if (remaining) {
        await new Promise<void>((resolve) => {
          minimumTimer = window.setTimeout(resolve, remaining);
        });
      }
      if (cancelled) return;

      await new Promise<void>((resolve) => {
        gsap.to(progress, {
          value: 100,
          duration: reducedMotion ? 0 : 0.95,
          ease: "power2.inOut",
          overwrite: true,
          onUpdate: renderProgress,
          onComplete: resolve,
        });
      });
      if (cancelled) return;

      await new Promise<void>((resolve) => {
        minimumTimer = window.setTimeout(resolve, reducedMotion ? 0 : 220);
      });
      if (cancelled) return;

      // Counter-only intro: no name, portfolio text, flights or side movement.
      gsap.set(content, { autoAlpha: 1 });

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
      window.clearTimeout(minimumTimer);
      cancelAnimationFrame(frame);
      exitTween?.kill();
      gsap.killTweensOf(progress);
      document.body.style.overflow = oldOverflow;
    };
  }, [hadIntro, initialPath]);

  return (
    <>
      <PreloaderReadyContext.Provider value={finished}>
        <div ref={contentRef} style={finished ? undefined : { opacity: 0 }}>
          {children}
        </div>
      </PreloaderReadyContext.Provider>

      {!finished && (
        <div
          ref={overlayRef}
          role="status"
          aria-label="Loading portfolio"
          className="fixed inset-0 z-[20000] grid space-y-2 place-items-center overflow-hidden"
          style={{
            backgroundColor: theme === "dark" ? "#0c0c0c" : "#f4f2f2",
            color: theme === "dark" ? "#e7e3dd" : "#211f1e",
            touchAction: "none",
          }}
        >
          <div className="relative whitespace-nowrap text-center text-[16px] font-extrabold leading-none tracking-[-0.02em]  xl:text-[20px]">
            <span aria-hidden="true" className="invisible block">
              888
            </span>
            <span
              ref={countTextRef}
              className="absolute inset-0 flex items-center justify-center"
            >
              1%
            </span>
          </div>
        </div>
      )}
    </>
  );
}
