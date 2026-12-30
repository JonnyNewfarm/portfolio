"use client";

import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Theme = "light" | "dark";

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

export default function Navbar() {
  const pathname = usePathname();
  const [browserPath, setBrowserPath] = useState<string | null>(null);

  // Use the visible URL after hydration, including production rewrites.
  // Sync before paint and whenever Next.js changes route.
  useLayoutEffect(() => {
    const syncPath = () => {
      setBrowserPath(window.location.pathname);
    };

    syncPath();
    window.addEventListener("popstate", syncPath);

    return () => window.removeEventListener("popstate", syncPath);
  }, [pathname]);

  const currentPath =
    (browserPath ?? pathname ?? "/").replace(/\/+$/, "") || "/";

  const isServices =
    currentPath === "/services" || currentPath.startsWith("/services/");

  // Index represents the portfolio and all of its project routes.
  const isHome = !isServices;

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

  const navLinkClass = `
    w-fit whitespace-nowrap
    font-[550] opacity-50
    transition-opacity duration-300
    hover:opacity-100
    focus-visible:opacity-100
    aria-[current=page]:font-[650]
    aria-[current=page]:opacity-100
  `;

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

          font-[550]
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
            lg:col-span-2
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
            lg:col-start-9
            lg:col-span-2
            lg:row-start-1
            lg:ml-[4vw]
          "
        >
          <IntroText>
            <button
              type="button"
              onClick={() => changeTheme("light")}
              aria-pressed={theme === null ? undefined : theme === "light"}
              className="
                mr-[0.28em]
                cursor-pointer
                opacity-35
                transition-opacity
                duration-300
                hover:opacity-70
                [html[data-theme=light]_&]:opacity-100
                [html[data-theme=light]_&]:hover:opacity-100
              "
            >
              Light<span aria-hidden="true">,</span>
            </button>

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
          className="
            col-start-6
            row-start-1
            flex
            flex-row
            items-start
            justify-self-end
            gap-x-[0.28em]

            lg:col-start-12
            lg:row-start-1
          "
        >
          <Link
            href="/"
            aria-current={isHome ? "page" : undefined}
            className={`${navLinkClass} hidden md:block`}
          >
            <IntroText>
              Index<span aria-hidden="true">,</span>
            </IntroText>
          </Link>

          <Link
            href="/services"
            aria-current={isServices ? "page" : undefined}
            className={navLinkClass}
          >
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
