import Image from "next/image";
import type { Metadata } from "next";
import { ExternalLink, Play } from "lucide-react";
import { ArchiveFilter } from "@/components/ArchiveFilter";
import { talks, podcasts, videos } from "@/lib/data";

export const metadata: Metadata = {
  title: "Talks",
  description:
    "Conference presentations by Rob Ragan at Black Hat, DEF CON, RSA, BSides, and more. 18+ years of security research on stage.",
};

function topic(tags: string[]) {
  if (tags.some(tag => /\bAI\b/.test(tag))) return "AI";
  if (tags.includes("cloud")) return "Cloud";
  if (tags.includes("OSINT")) return "OSINT";
  return "Security";
}

export default function TalksPage() {
  const years = [...new Set(talks.map((t) => t.year))];

  return (
    <div className="grid-bg">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 pt-16 sm:pt-24 pb-16">
        <span className="section-number">&sect; 04 &mdash; Talks</span>
        <h1 className="font-editorial text-4xl sm:text-5xl font-bold mt-3 text-fg">
          Conference Talks
        </h1>
        <p className="mt-4 text-lg text-fg-muted max-w-2xl">
          A selection of presentations at Black Hat, DEF CON, RSA, BSides, and
          industry summits. From search engine hacking to AI security, a
          career told through conferences.
        </p>

        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-6 mt-12 p-6 border border-border rounded-lg">
          <div className="text-center">
            <p className="font-editorial text-3xl font-bold text-fg">
              4
            </p>
            <p className="font-meta text-fg-muted mt-1">
              Black Hat
            </p>
          </div>
          <div className="text-center border-x border-border">
            <p className="font-editorial text-3xl font-bold text-fg">
              2+
            </p>
            <p className="font-meta text-fg-muted mt-1">
              DEF CON
            </p>
          </div>
          <div className="text-center">
            <p className="font-editorial text-3xl font-bold text-fg">
              18+
            </p>
            <p className="font-meta text-fg-muted mt-1">
              Total Talks
            </p>
          </div>
        </div>

        <nav className="talk-nav" aria-label="Talks archive">
          <a href="#conferences">Conferences</a>
          <a href="#podcasts">Podcasts</a>
          <a href="#videos">Videos</a>
          <span aria-hidden="true" className="nav-line" hidden />
        </nav>

        <section id="conferences" aria-label="Conference presentations">
          <ArchiveFilter label="Filter conference talks" options={["AI", "Cloud", "OSINT", "Security"]}>
            <div className="grid gap-9">
              {years.map((year) => {
                const yearTalks = talks.filter((t) => t.year === year);
                return (
                  <div key={year} data-filter-empty>
                    <div className="talk-year flex items-center gap-4 mb-3">
                      <h2 className="font-editorial text-2xl text-fg font-bold">
                        {year}
                      </h2>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                    <div data-filter-grid className="grid gap-4">
                      {yearTalks.map(talk => (
                        <div
                          key={talk.title}
                          data-filter-item={topic(talk.tags)}
                          className="card-editorial rounded-lg p-6 grid gap-4 sm:grid-cols-[120px_1fr]"
                        >
                          <div>
                            <p className="font-meta text-accent">
                              {talk.conference}
                            </p>
                          </div>
                          <div>
                            <h3 className="font-editorial text-lg text-fg leading-snug">
                              {talk.title}
                            </h3>
                            {talk.coPresenter && (
                              <p className="text-sm text-fg-faint mt-1">
                                with {talk.coPresenter}
                              </p>
                            )}
                            <div className="talk-links flex items-center gap-x-3 gap-y-1 flex-wrap mt-3">
                              <div className="flex flex-wrap gap-1.5">
                                {talk.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="font-meta text-[10px] px-2 py-0.5 rounded bg-accent/10 text-accent"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              {talk.slides && (
                                <a
                                  href={talk.slides}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-meta text-[10px] text-accent hover:underline flex items-center gap-1"
                                >
                                  Slides <ExternalLink size={10} />
                                </a>
                              )}
                              {talk.video && (
                                <a
                                  href={talk.video}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-meta text-[10px] text-accent hover:underline flex items-center gap-1"
                                >
                                  Video <Play size={10} />
                                </a>
                              )}
                              {talk.link && (
                                <a
                                  href={talk.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-meta text-[10px] text-accent hover:underline flex items-center gap-1"
                                >
                                  Details <ExternalLink size={10} />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </ArchiveFilter>
        </section>

        {/* Podcasts */}
        <section id="podcasts" className="mt-16">
          <span className="section-number">
            &sect; 04.1 &mdash; Podcasts
          </span>
          <h2 className="font-editorial text-2xl mt-2 mb-8 text-fg">
            Podcast Appearances
          </h2>
          <div className="space-y-4">
            {podcasts.map(pod => (
              <a
                key={pod.title}
                href={pod.link}
                target="_blank"
                rel="noopener noreferrer"
                className="card-editorial rounded-lg p-5 grid gap-3 sm:grid-cols-[140px_1fr] group"
              >
                <div>
                  <span className="font-meta text-accent">{pod.show}</span>
                  <p className="font-meta text-fg-faint mt-1">
                    {new Date(pod.date).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      timeZone: "UTC",
                    })}
                  </p>
                </div>
                <div>
                  <div className="flex items-start justify-between">
                    <h3 className="font-editorial text-base text-fg leading-snug group-hover:text-accent transition-colors">
                      {pod.title}
                    </h3>
                    <ExternalLink
                      size={14}
                      className="text-fg-faint group-hover:text-accent transition-colors shrink-0 ml-2 mt-1"
                    />
                  </div>
                  <p className="text-sm text-fg-muted mt-1 leading-relaxed">
                    {pod.description}
                  </p>
                  <p className="font-meta text-fg-faint mt-2">
                    Host: {pod.host}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Video Gallery */}
        <section id="videos" className="mt-16">
          <span className="section-number">
            &sect; 04.2 &mdash; Videos
          </span>
          <h2 className="font-editorial text-2xl mt-2 mb-8 text-fg">
            Video Gallery
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {videos.map((video) => (
              <a
                key={video.youtubeId}
                href={`https://www.youtube.com/watch?v=${video.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="card-editorial rounded-lg overflow-hidden group block"
              >
                <div className="relative aspect-video bg-charcoal-light">
                  <Image
                    unoptimized
                    width={320}
                    height={180}
                    src={`https://img.youtube.com/vi/${video.youtubeId}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:opacity-80 transition-opacity"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-black/60 flex items-center justify-center group-hover:bg-accent/80 transition-colors">
                      <Play size={20} className="text-white ml-0.5" fill="white" />
                    </div>
                  </div>
                  <span className="absolute top-2 right-2 font-meta text-[9px] px-1.5 py-0.5 rounded bg-black/70 text-white">
                    {video.year}
                  </span>
                </div>
                <div className="p-3">
                  <p className="font-meta text-accent text-[10px]">
                    {video.venue}
                  </p>
                  <h3 className="text-sm text-fg leading-snug mt-1 group-hover:text-accent transition-colors line-clamp-2">
                    {video.title}
                  </h3>
                  {video.coPresenter && (
                    <p className="font-meta text-fg-faint text-[10px] mt-1">
                      w/ {video.coPresenter}
                    </p>
                  )}
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Additional Conferences */}
        <div className="mt-16 p-6 border border-dashed border-border rounded-lg">
          <span className="font-meta text-fg-faint">
            Also presented at
          </span>
          <div className="flex flex-wrap gap-3 mt-3">
            {[
              "RSA Conference",
              "BSides San Francisco",
              "BSides Pittsburgh",
              "Interop ITX",
              "SecurityWeek Summit",
              "Adobe Security Summit",
              "Boston Security Meetup",
            ].map((conf) => (
              <span
                key={conf}
                className="text-sm px-3 py-1.5 rounded-full border border-border text-fg-muted"
              >
                {conf}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
