"use client";

import gsap from "gsap";
import { useEffect, useRef, type RefObject } from "react";

type CursorMode = "close-project" | "scroll" | "square";
type Props = {
  disabled: boolean;
  panelRef: RefObject<HTMLElement | null>;
  coverRef: RefObject<HTMLDivElement | null>;
  onCloseProject: () => void;
};

const FOLLOW_SPEED = 10;
const MAX_TILT_DEG = 2.5;
const MAX_EXTRA_SPACING_EM = 0.35;
const SPREAD_AT_SPEED = 15;
const KINETIC_DAMPING = 11;
const BASE_SPACING_EM = 0.11;

const LABELS: Record<CursorMode, string> = {
  "close-project": "RETURN",
  scroll: "SCROLL",
  square: "",
};

export default function SplitProjectCursor({
  disabled,
  panelRef,
  coverRef,
  onCloseProject,
}: Props) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const kineticRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const squareRef = useRef<HTMLSpanElement>(null);

  const refreshRef = useRef<(() => void) | null>(null);

  const latest = useRef({ disabled, panelRef, coverRef, onCloseProject });
  latest.current = { disabled, panelRef, coverRef, onCloseProject };

  useEffect(() => {
    refreshRef.current?.();
  }, [disabled]);

  useEffect(() => {
    const cursor = cursorRef.current;
    const kinetic = kineticRef.current;
    const press = pressRef.current;
    const text = textRef.current;
    const label = labelRef.current;
    const square = squareRef.current;

    if (!cursor || !kinetic || !press || !text || !label || !square) return;

    const media = window.matchMedia("(hover: hover) and (pointer: fine)");

    if (!media.matches) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const html = document.documentElement;

    gsap.set(cursor, { autoAlpha: 0 });

    let initialized = false;
    let visible = false;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let tilt = 0;
    let spacing = 0;
    let animationFrame = 0;
    let refreshFrame = 0;
    let previousFrameTime = 0;

    let currentMode: CursorMode | null = null;

    let downPosition: {
      id: number;
      x: number;
      y: number;
      mode: CursorMode;
    } | null = null;

    const findMode = (x: number, y: number): CursorMode | null => {
      const panel = latest.current.panelRef.current;
      const rect = panel?.getBoundingClientRect();

      // Visibility and opacity do not affect the final gallery hit area.
      // If it has not mounted/measured yet, do not guess RETURN.
      if (!rect || rect.width <= 0 || rect.height <= 0) return null;

      const hit = document.elementFromPoint(x, y);
      if (
        hit?.closest("[data-split-blur-dialog]") &&
        hit.closest(
          "a,button,input,textarea,select,[role='button'],[data-project-info-panel]",
        )
      ) {
        return "square";
      }

      if (
        x >= rect.left &&
        x <= rect.right &&
        y >= rect.top &&
        y <= rect.bottom
      ) {
        return "scroll";
      }

      return "close-project";
    };

    const updateMode = (x: number, y: number): boolean => {
      const next = findMode(x, y);
      if (next === null) return false;
      if (next === currentMode) return true;

      currentMode = next;

      // Commit the label synchronously before revealing the cursor.
      // The previous project label must never appear for a frame.
      label.textContent = LABELS[next];
      label.style.display = next === "square" ? "none" : "block";
      square.style.display = next === "square" ? "block" : "none";

      gsap.fromTo(
        text,
        { y: reducedMotion ? 0 : 7, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: reducedMotion ? 0 : 0.42,
          ease: "expo.out",
          overwrite: true,
        },
      );

      return true;
    };

    const cancelRefresh = () => {
      if (refreshFrame) window.cancelAnimationFrame(refreshFrame);
      refreshFrame = 0;
    };

    const queueRefresh = () => {
      if (refreshFrame || latest.current.disabled) return;

      refreshFrame = window.requestAnimationFrame(() => {
        refreshFrame = 0;
        refreshRef.current?.();
      });
    };

    const positionCursor = (x: number, y: number) => {
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };

    const animateCursor = (time: number) => {
      animationFrame = 0;

      const delta = previousFrameTime
        ? Math.max(1, Math.min(50, time - previousFrameTime))
        : 1000 / 60;
      previousFrameTime = time;
      const seconds = delta / 1000;

      const follow = reducedMotion ? 1 : 1 - Math.exp(-FOLLOW_SPEED * seconds);

      const lastX = currentX;
      const lastY = currentY;
      currentX += (targetX - currentX) * follow;
      currentY += (targetY - currentY) * follow;

      const motionX = ((currentX - lastX) * (1 / 60)) / seconds;
      const motionY = ((currentY - lastY) * (1 / 60)) / seconds;
      const speed = Math.hypot(motionX, motionY);
      const strength = reducedMotion ? 0 : Math.min(speed / SPREAD_AT_SPEED, 1);

      const desiredTilt = reducedMotion
        ? 0
        : Math.max(
            -MAX_TILT_DEG,
            Math.min(MAX_TILT_DEG, motionX * 0.22 + motionY * 0.04),
          );
      const desiredSpacing = MAX_EXTRA_SPACING_EM * strength;

      const damping = reducedMotion
        ? 1
        : 1 - Math.exp(-KINETIC_DAMPING * seconds);

      tilt += (desiredTilt - tilt) * damping;
      spacing += (desiredSpacing - spacing) * damping;

      const positionSettled =
        Math.abs(targetX - currentX) < 0.1 &&
        Math.abs(targetY - currentY) < 0.1;
      const kineticSettled =
        Math.abs(tilt) < 0.015 && Math.abs(spacing) < 0.0003;

      if (positionSettled) {
        currentX = targetX;
        currentY = targetY;
      }
      if (kineticSettled && speed < 0.05) {
        tilt = 0;
        spacing = 0;
      }

      positionCursor(currentX, currentY);
      kinetic.style.transform = `rotate(${tilt}deg)`;
      text.style.letterSpacing = `${BASE_SPACING_EM + spacing}em`;

      if (!positionSettled || !kineticSettled) {
        animationFrame = window.requestAnimationFrame(animateCursor);
      } else {
        previousFrameTime = 0;
      }
    };

    const show = () => {
      if (visible || !initialized || latest.current.disabled) {
        return;
      }

      visible = true;
      html.classList.add("portfolio-cursor-active");

      gsap.to(cursor, {
        autoAlpha: 1,
        duration: reducedMotion ? 0 : 0.3,
        ease: "power2.out",
        overwrite: true,
      });
    };

    const hide = () => {
      cancelRefresh();
      if (!visible) return;

      visible = false;
      html.classList.remove("portfolio-cursor-active");
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      previousFrameTime = 0;

      gsap.to(cursor, {
        autoAlpha: 0,
        duration: reducedMotion ? 0 : 0.2,
        ease: "power2.out",
        overwrite: true,
      });
    };

    const updatePosition = (x: number, y: number) => {
      targetX = x;
      targetY = y;

      if (!initialized || latest.current.disabled) {
        currentX = x;
        currentY = y;
        positionCursor(x, y);
        initialized = true;
      }

      if (latest.current.disabled) return;
      if (!animationFrame) {
        animationFrame = window.requestAnimationFrame(animateCursor);
      }

      if (updateMode(x, y)) {
        cancelRefresh();
        show();
      } else {
        queueRefresh();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!e.isPrimary || e.pointerType === "touch") {
        return;
      }

      updatePosition(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (
        latest.current.disabled ||
        !e.isPrimary ||
        e.pointerType === "touch" ||
        e.button !== 0
      ) {
        return;
      }

      updatePosition(e.clientX, e.clientY);

      const nextMode = findMode(e.clientX, e.clientY);
      if (nextMode === null) return;

      downPosition = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        mode: nextMode,
      };

      gsap.to(press, {
        scale: 0.82,
        duration: reducedMotion ? 0 : 0.14,
        ease: "power2.out",
        overwrite: true,
      });
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!e.isPrimary || e.pointerType === "touch" || e.button !== 0) {
        return;
      }

      gsap.to(press, {
        scale: 1,
        duration: reducedMotion ? 0 : 0.33,
        ease: "expo.out",
        overwrite: true,
      });

      const start = downPosition;
      downPosition = null;

      if (!start || start.id !== e.pointerId || latest.current.disabled) {
        return;
      }

      const distance = Math.hypot(e.clientX - start.x, e.clientY - start.y);

      if (distance > 8) return;

      if (
        e.target instanceof Element &&
        e.target.closest("a,button,input,textarea,select,[role='button']")
      ) {
        return;
      }

      const action = findMode(e.clientX, e.clientY);

      if (start.mode === "close-project" && action === "close-project") {
        latest.current.onCloseProject();
      }
    };

    const onCancel = () => {
      downPosition = null;

      gsap.to(press, {
        scale: 1,
        duration: reducedMotion ? 0 : 0.2,
        overwrite: true,
      });
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!e.relatedTarget) hide();
    };

    refreshRef.current = () => {
      if (latest.current.disabled) {
        currentMode = null;
        downPosition = null;
        hide();
        return;
      }

      if (!initialized) return;

      if (!updateMode(targetX, targetY)) {
        queueRefresh();
        return;
      }

      cancelRefresh();

      currentX = targetX;
      currentY = targetY;
      positionCursor(currentX, currentY);
      tilt = 0;
      spacing = 0;
      kinetic.style.transform = "rotate(0deg)";
      text.style.letterSpacing = `${BASE_SPACING_EM}em`;

      show();
    };

    window.addEventListener("pointermove", onPointerMove, true);

    window.addEventListener("pointerdown", onPointerDown, true);

    window.addEventListener("pointerup", onPointerUp, true);

    window.addEventListener("pointercancel", onCancel, true);

    document.addEventListener("mouseout", onMouseOut, true);

    window.addEventListener("blur", hide);

    return () => {
      refreshRef.current = null;
      cancelRefresh();
      window.cancelAnimationFrame(animationFrame);

      window.removeEventListener("pointermove", onPointerMove, true);

      window.removeEventListener("pointerdown", onPointerDown, true);

      window.removeEventListener("pointerup", onPointerUp, true);

      window.removeEventListener("pointercancel", onCancel, true);

      document.removeEventListener("mouseout", onMouseOut, true);

      window.removeEventListener("blur", hide);

      gsap.killTweensOf(cursor);
      gsap.killTweensOf(press);
      gsap.killTweensOf(text);

      html.classList.remove("portfolio-cursor-active");
    };
  }, []);

  return (
    <>
      <style>{`
        @media (hover: hover) and (pointer: fine) {
          html.portfolio-cursor-active,
          html.portfolio-cursor-active * {
            cursor: none !important;
          }

          html.portfolio-cursor-active
          [data-project-native-close]:focus-visible,
          html.portfolio-cursor-active
          [data-project-live-link]:focus-visible {
            outline: 1px solid #ece9e4;
            outline-offset: 5px;
          }
        }
      `}</style>

      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[10010] mix-blend-difference opacity-0"
        style={{
          transform: "translate3d(-200px,-200px,0)",
          willChange: "transform, opacity",
        }}
      >
        <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
          <div ref={kineticRef} className="origin-center will-change-transform">
            <div ref={pressRef} className="origin-center will-change-transform">
              <span
                ref={textRef}
                className="block whitespace-nowrap font-sans text-[14px] font-semibold uppercase leading-none tracking-[0.11em] text-white will-change-transform"
              >
                <span
                  ref={squareRef}
                  className="block h-[11px] w-[11px] bg-white"
                />
                <span ref={labelRef} style={{ display: "none" }} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
