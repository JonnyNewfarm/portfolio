"use client";

import { useEffect, useState } from "react";

export default function ServicesFooter() {
  const [localTime, setLocalTime] = useState("--:--");

  useEffect(() => {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Oslo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });

    const updateTime = () => {
      setLocalTime(formatter.format(new Date()));
    };

    updateTime();

    const interval = window.setInterval(updateTime, 1000);

    return () => window.clearInterval(interval);
  }, []);

  const scrollToTop = () => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const backToTop = (
    <button
      type="button"
      onClick={scrollToTop}
      className="
        group
        inline-flex
        w-fit
        cursor-pointer
        items-center
        gap-1.5
        whitespace-nowrap
        transition-opacity
        duration-300
        hover:opacity-50
      "
    >
      Back to top
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="
          transition-transform
          duration-300
          group-hover:-translate-y-1
        "
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );

  return (
    <footer
      className="
        w-full
        px-3
        pb-4
        pt-6
        font-sans
        text-[14px]
        font-bold
        md:px-[3%]
        md:pb-8
        md:pt-8
        md:text-[clamp(12px,1.2vw,16px)]
      "
    >
      {/* MOBILE */}
      <div className="grid grid-cols-6 items-end gap-x-3 md:hidden">
        <div className="col-span-4 flex flex-col items-start gap-3">
          <span className="tabular-nums">Local time {localTime}</span>

          <span>Oslo, Norway</span>

          <span>© 2026 Jonas Nygaard</span>
        </div>

        <div className="col-span-2 flex justify-end self-end">{backToTop}</div>
      </div>

      {/* DESKTOP */}
      <div className="hidden items-center justify-between gap-4 md:flex">
        <span>© 2026 Jonas Nygaard</span>

        <span>Oslo, NORWAY</span>

        <span className="tabular-nums">Local time {localTime}</span>

        {backToTop}
      </div>
    </footer>
  );
}
