"use client";

import { useEffect, useState, type ReactNode } from "react";

function IntroText({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex overflow-hidden align-top">
      <span data-intro-meta className="inline-block whitespace-nowrap">
        {children}
      </span>
    </span>
  );
}

export default function BottomMeta() {
  const [localTime, setLocalTime] = useState("--:--");
  const [timeZone, setTimeZone] = useState("CET");

  useEffect(() => {
    const updateTime = () => {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Oslo",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
        timeZoneName: "short",
      }).formatToParts(new Date());

      const getPart = (type: string) =>
        parts.find((part) => part.type === type)?.value ?? "";

      setLocalTime(`${getPart("hour")}:${getPart("minute")}`);
      setTimeZone(getPart("timeZoneName") || "CET");
    };

    updateTime();

    const interval = window.setInterval(updateTime, 30_000);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <>
      {/* DESKTOP LOCATION */}

      <div
        className="
          pointer-events-none
          absolute
          inset-x-0
          top-1/2
          z-20
          hidden
          -translate-y-1/2
          grid-cols-12
          gap-x-[20px]
          px-[20px]
          md:grid
        "
      >
        <div
          className="
            col-start-10
            col-span-3
            lg:col-start-9
            lg:ml-[4vw]
            flex
            flex-col
            items-start
            whitespace-nowrap
            font-semibold
            text-[clamp(11px,3.5vw,14px)]
            lg:text-[clamp(16px,1.25vw,22px)]
            leading-[1.1]
            tracking-[-0.035em]
          "
        >
          <IntroText>Oslo, Norway</IntroText>

          <IntroText>
            {localTime} {timeZone}
          </IntroText>
        </div>
      </div>

      {/* MOBILE / TABLET */}

      <div
        className="
          pointer-events-none
          fixed
          bottom-[2.5svh]
          left-[5vw]
          right-[5vw]
          z-20
          flex
          items-center
          justify-between
          gap-3
          whitespace-nowrap
          text-[12px]
          font-extrabold
          uppercase
          leading-none
          tracking-[-0.015em]
          md:hidden
        "
      >
        <IntroText>
          {localTime} ({timeZone})
        </IntroText>

        <IntroText>PORTFOLIO 2026</IntroText>
      </div>
    </>
  );
}
