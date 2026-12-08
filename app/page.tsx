import BottomMeta from "@/components/BottomMeta";
import HeroIntro from "@/components/HeroIntro";
import PortraitCard from "@/components/PortraitCard";

import SelectedWork from "@/components/projects/SelectedWork";
import ResponsiveViewport from "@/components/projects/ResponsiveViewport";

import { getProjects } from "@/sanity/getProjects";

export default async function Home() {
  const projects = await getProjects();

  return (
    <ResponsiveViewport projects={projects}>
      <main className="relative h-svh w-full overflow-clip">
        {" "}
        <div data-project-home-ui>
          <HeroIntro />
          <PortraitCard />
          <div className="md:hidden">
            <BottomMeta />
          </div>
        </div>
        <SelectedWork projects={projects} />
      </main>
    </ResponsiveViewport>
  );
}
