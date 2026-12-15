import type { Metadata } from "next";
import { notFound } from "next/navigation";

import HomePage from "../../page";

import { getProjects } from "@/sanity/getProjects";
import { ProjectRouteProvider } from "@/components/projects/ProjectRouteContext";

type Props = {
  params: Promise<{
    slug: string;
  }>;
};

export const dynamicParams = true;

export async function generateStaticParams() {
  const projects = await getProjects();

  return projects.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const projects = await getProjects();

  const project = projects.find((item) => item.slug === slug);

  if (!project) {
    return {};
  }

  return {
    title: `${project.title} — Jonas Nygaard`,
    description: project.description,
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const projects = await getProjects();

  const project = projects.find((item) => item.slug === slug);

  if (!project) {
    notFound();
  }

  return (
    <ProjectRouteProvider initialSlug={project.slug}>
      <HomePage />
    </ProjectRouteProvider>
  );
}
