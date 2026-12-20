import type { Metadata } from "next";
import { ArrowRight, ExternalLink } from "lucide-react";
import { ArchiveFilter } from "@/components/ArchiveFilter";
import { projects } from "@/lib/data";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Open-source security tools and research projects by Rob Ragan. LLM Testing Findings, SmogCloud, Google Hacking Diggity, and more.",
};

// Curate overlapping subjects independently of display order and project IDs.
const topics: Record<string, string[]> = {
  Cosmos: ["AI", "Security"],
  Arbiter: ["AI", "Security"],
  Starlog: ["AI"],
  "The Search Outlives the Agent": ["AI", "Security", "Research"],
  "LLM Testing Findings": ["AI", "Security", "Open Source", "Research"],
  "METR Cybersecurity Benchmark": ["AI", "Security", "Research"],
  "my-precious-pii": ["AI", "Security", "Research"],
  SmogCloud: ["Security", "Open Source"],
  "Google Hacking Diggity Project": ["Security", "Research"],
};

export default function ProjectsPage() {
  return (
    <div className="grid-bg">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 sm:pt-24 pb-16">
        <span className="section-number">&sect; 02 &mdash; Projects</span>
        <h1 className="font-editorial text-4xl sm:text-5xl font-bold mt-3 text-fg">
          Tools &amp; Research
        </h1>
        <p className="mt-4 text-lg text-fg-muted max-w-2xl">
          Open-source security tools, research projects, and offensive
          methodologies. Everything here is built to be used, not just
          demonstrated.
        </p>

        <ArchiveFilter label="Filter projects" options={["AI", "Security", "Open Source", "Research"]}>
          <div data-filter-grid data-spotlight className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project, i) => {
              const Card = project.link ? "a" : "article";
              const external = project.link?.startsWith("https://");
              const index = String(i + 1).padStart(2, "0");
              return (
                <Card
                  key={project.title}
                  href={project.link}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  aria-labelledby={`project-${index}`}
                  data-filter-item={topics[project.title]?.join("|") ?? ""}
                  className="card-editorial project-card rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="project-plate">
                    <span aria-hidden="true" data-decode className="font-mono text-4xl">{index}</span>
                    {project.featured && (
                      <span className="absolute top-3 right-3 font-meta px-2 py-0.5 rounded bg-gold text-charcoal">
                        Featured
                      </span>
                    )}
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="flex items-start justify-between mb-2 gap-3">
                      <h2 id={`project-${index}`} className="font-editorial text-xl text-fg">
                        {project.title}
                      </h2>
                      {project.link && (external
                        ? <ExternalLink size={16} className="shrink-0 mt-1.5" />
                        : <ArrowRight size={16} className="shrink-0 mt-1.5" />)}
                    </div>
                    <p className="text-sm text-fg-muted leading-relaxed flex-1">{project.description}</p>
                    <div className="mt-4 pt-3 border-t border-dashed border-border flex items-center justify-between gap-2">
                      <div className="flex gap-1.5 flex-wrap">
                        {project.tags.map(tag => (
                          <span key={tag} className="font-meta px-2 py-0.5 rounded bg-accent/10 text-accent">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <span className="font-meta text-fg-faint">P{index}</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </ArchiveFilter>
      </div>
    </div>
  );
}
