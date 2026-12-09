"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Theme = "light" | "dark";
type NavRoute = "/" | "/services";

const LINKEDIN_URL = "https://www.linkedin.com/in/jonas-nygaard-0aa767366";
const GITHUB_URL = "https://github.com/JonnyNewfarm";
const EMAIL = "jonasnygaard96@gmail.com";

function IntroText({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex overflow-hidden align-top">
      <span
        data-intro-nav
        className="inline-flex items-center whitespace-nowrap"
      >
        {children}
      </span>
    </span>
  );
}

function NavigationDot() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.span
      layoutId="navbar-active-dot"
      aria-hidden="true"
      initial={false}
      transition={
        reducedMotion
          ? { duration: 0 }
          : {
              type: "spring",
              stiffness: 450,
              damping: 35,
              mass: 0.8,
            }
      }
      className="
        pointer-events-none
        absolute
        -left-[0.7em]
        inset-y-0
        my-auto
        h-[0.25em]
        w-[0.25em]
        rounded-full
        bg-current
      "
    />
  );
}

export default function Navbar() {
  const pathname = usePathname();

  const isHome = pathname === "/";

  const isServices =
    pathname === "/services" || pathname.startsWith("/services/");

  const activeRoute: NavRoute | null = isHome
    ? "/"
    : isServices
      ? "/services"
      : null;

  const [hoveredRoute, setHoveredRoute] = useState<NavRoute | null>(null);
  const [focusedRoute, setFocusedRoute] = useState<NavRoute | null>(null);

  const indicatorRoute = hoveredRoute ?? focusedRoute ?? activeRoute;

  const [theme, setTheme] = useState<Theme | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const storedTheme = localStorage.getItem("theme");

    const initialTheme: Theme =
      storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";

    document.documentElement.dataset.theme = initialTheme;
    setTheme(initialTheme);
  }, []);

  useEffect(() => {
    if (!copied) return;

    const timeout = window.setTimeout(() => {
      setCopied(false);
    }, 2000);

    return () => window.clearTimeout(timeout);
  }, [copied]);

  const changeTheme = (nextTheme: Theme) => {
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("theme", nextTheme);

    setTheme(nextTheme);
  };

  const copyEmail = async () => {
    let success = false;

    try {
      await navigator.clipboard.writeText(EMAIL);
      success = true;
    } catch {
      const textarea = document.createElement("textarea");

      textarea.value = EMAIL;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";

      document.body.appendChild(textarea);
      textarea.select();

      success = document.execCommand("copy");

      textarea.remove();
    }

    setCopied(success);

    if (success) {
      window.dataLayer = window.dataLayer || [];

      window.dataLayer.push({
        event: "email_copy",
        contact_method: "email",
      });
    }
  };

  const linkClass = "w-fit transition-opacity duration-300 hover:opacity-50";

  const navLinkClass = "relative w-fit whitespace-nowrap";

  return (
    <header
      className="
        w-full
        px-3
        pt-5
        md:px-5
        lg:px-[20px]
        lg:pt-[20px]
      "
    >
      <nav
        aria-label="Main navigation"
        className="
          grid
          w-full
          grid-cols-6
          items-start
          gap-x-3
          whitespace-nowrap

          font-semibold
          text-[clamp(11px,3.5vw,14px)]
          leading-[1.2]
          tracking-[-0.025em]

          md:flex
          md:justify-between

          lg:grid
          lg:grid-cols-12
          lg:gap-x-[20px]
          lg:text-[clamp(16px,1.25vw,22px)]
        "
      >
        {/* NAME */}

        <div
          className="
            col-start-1
            col-span-3
            row-start-1
            flex
            flex-col
            items-start
            lg:col-start-1
            lg:col-span-3
            lg:row-start-1
          "
        >
          <Link href="/" className={linkClass}>
            <IntroText>Jonas Nygaard</IntroText>
          </Link>
        </div>

        {/* SERVICES */}

        <div
          className="
            hidden
            flex-col
            items-start
            lg:col-start-4
            lg:col-span-3
            lg:row-start-1
            lg:flex
          "
        >
          <IntroText>Web design</IntroText>
          <IntroText>Development</IntroText>
          <IntroText>Art direction</IntroText>
          <IntroText>Motion design</IntroText>
        </div>

        {/* SOCIALS */}

        <div
          className="
            hidden
            items-start
            gap-x-3
            md:flex
            lg:col-start-7
            lg:col-span-3
            lg:row-start-1
            lg:flex-col
            lg:gap-0
          "
        >
          <a
            href={LINKEDIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            <IntroText>LinkedIn</IntroText>
          </a>

          <button
            type="button"
            onClick={copyEmail}
            aria-label={`Copy email address ${EMAIL}`}
            className={`${linkClass} cursor-pointer text-left`}
          >
            <IntroText>{copied ? "Copied!" : "Email"}</IntroText>
          </button>

          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            <IntroText>Github</IntroText>
          </a>
        </div>

        {/* THEME */}

        <div
          aria-label="Color theme"
          className="
            col-start-4
            col-span-2
            row-start-1
            flex
            items-start
            lg:col-start-10
            lg:col-span-2
            lg:row-start-1
          "
        >
          <IntroText>
            <button
              type="button"
              onClick={() => changeTheme("light")}
              aria-pressed={theme === null ? undefined : theme === "light"}
              className="
                cursor-pointer
                opacity-35
                transition-opacity
                duration-300
                hover:opacity-70
                [html[data-theme=light]_&]:opacity-100
                [html[data-theme=light]_&]:hover:opacity-100
              "
            >
              Light
            </button>

            <span className="px-1 opacity-50">/</span>

            <button
              type="button"
              onClick={() => changeTheme("dark")}
              aria-pressed={theme === null ? undefined : theme === "dark"}
              className="
                cursor-pointer
                opacity-35
                transition-opacity
                duration-300
                hover:opacity-70
                [html[data-theme=dark]_&]:opacity-100
                [html[data-theme=dark]_&]:hover:opacity-100
              "
            >
              Dark
            </button>
          </IntroText>
        </div>

        {/* NAVIGATION */}

        <div
          onMouseLeave={() => setHoveredRoute(null)}
          className="
            col-start-6
            row-start-1
            flex
            items-start
            justify-self-end
            gap-x-3
            lg:col-start-12
            lg:row-start-1
            lg:flex-col
            lg:justify-self-end
            lg:gap-0
          "
        >
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            onMouseEnter={() => setHoveredRoute("/")}
            onFocus={() => setFocusedRoute("/")}
            onBlur={() => setFocusedRoute(null)}
            className={`${navLinkClass} hidden md:block`}
          >
            {indicatorRoute === "/" && <NavigationDot />}

            <IntroText>Home</IntroText>
          </Link>

          <Link
            href="/services"
            aria-current={isServices ? "page" : undefined}
            onMouseEnter={() => setHoveredRoute("/services")}
            onFocus={() => setFocusedRoute("/services")}
            onBlur={() => setFocusedRoute(null)}
            className={navLinkClass}
          >
            {indicatorRoute === "/services" && <NavigationDot />}

            <IntroText>Services</IntroText>
          </Link>
        </div>
      </nav>

      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Email copied to clipboard" : ""}
      </span>
    </header>
  );
}
