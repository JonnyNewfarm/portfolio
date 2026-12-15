import { unstable_cache } from "next/cache";
import { client } from "./client";

export type Project = {
  slug: string;
  title: string;
  number: string;
  category: string;
  year: string;
  dev: string;
  design: string;
  intro: string;
  description: string;
  images: string[];
  liveUrl: string;
};

type SanityProject = Omit<
  Project,
  "number" | "dev" | "liveUrl"
> & {
  dev?: string | null;
  liveUrl?: string | null;
};

export const getProjects = unstable_cache(
  async (): Promise<Project[]> => {
    const query = `
      *[_type == "project" && defined(slug.current)]
      | order(order asc) {
        "slug": slug.current,
        title,
        category,
        year,
        dev,
        design,
        intro,
        description,
        "images": images[].asset->url,
        liveUrl
      }
    `;

    const projects = await client.fetch<SanityProject[]>(query);

    return projects.map((project, index) => ({
      ...project,
      dev: project.dev?.trim() ?? "",
      liveUrl: project.liveUrl?.trim() ?? "",
      images: (project.images ?? []).filter(Boolean),
      number: String(index + 1).padStart(2, "0"),
    }));
  },
  ["sanity-projects"],
  {
    revalidate: 60,
    tags: ["projects"],
  },
);