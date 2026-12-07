"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

import NavbarLayer from "@/components/NavbarLayer";
import SitePreloader from "@/components/SitePreloader";
import HomeReveal from "@/components/HomeReveal";

const HomeRevealContext = createContext(false);

// Keep the existing public hook available for other components.
export function useHomeRevealOnNavigation() {
  return useContext(HomeRevealContext);
}

export default function PortfolioShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [entryPath] = useState(pathname);
  const [hasVisitedServices, setHasVisitedServices] = useState(
    entryPath.startsWith("/services"),
  );

  useEffect(() => {
    if (pathname.startsWith("/services")) {
      setHasVisitedServices(true);
    }
  }, [pathname]);

  return (
    <HomeRevealContext.Provider value={hasVisitedServices}>
      <SitePreloader entryPath={entryPath}>
        <NavbarLayer />
        {children}
        <HomeReveal />
      </SitePreloader>
    </HomeRevealContext.Provider>
  );
}
