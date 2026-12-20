import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { TraceExplorer } from "@/components/TraceExplorer";
import { castleTrace, defenseTrace, offenseTrace } from "@/lib/pssTraces";

export const metadata: Metadata = {
  title: "The search outlives the agent: three examples",
  description:
    "Three examples of a search that outlives the agent: a castle, an offensive security goal and an incident question. Each example shows a shared board of facts, intents and hints, one step at a time.",
};

const mapping: [string, string][] = [
  ["Treasure", "The goal"],
  ["Castle", "The environment"],
  ["Rooms, doors and passages", "The state space"],
  ["Explorers", "Workers, which are short agent sessions"],
  ["Notebook", "The board, a persistent graph or database"],
  ["Team leader", "The planner"],
  ["Discoveries", "Facts"],
  ["Places to examine", "Intents"],
  ["Finding the treasure", "Verified completion of the goal"],
];

function Takeaways({ items }: { items: [string, string][] }) {
  return (
    <ul className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-5">
      {items.map(([head, body]) => (
        <li key={head} className="border-t border-dashed border-border pt-3">
          <p className="font-editorial text-lg text-fg">{head}</p>
          <p className="text-base text-fg leading-relaxed mt-1">{body}</p>
        </li>
      ))}
    </ul>
  );
}

export default function PssExamplesPage() {
  return (
    <div className="grid-bg">
      <div className="mx-auto max-w-[1216px] px-4 sm:px-8 pt-3 sm:pt-4 pb-20">
        <div className="flex justify-between font-meta text-fg-muted">
          <Link href="/projects" className="inline-flex items-center gap-2 hover:text-accent min-h-8">
            <ArrowLeft size={14}/> Projects
          </Link>
          <Link href="/projects/pss" className="inline-flex items-center gap-2 hover:text-accent min-h-8">
            Read the full paper <ArrowRight size={14}/>
          </Link>
        </div>
        <header className="mt-2">
          <h1 className="font-editorial text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.06] font-bold text-balance">
            The search outlives the agent
          </h1>
          <p className="mt-3 text-fg-muted leading-relaxed sm:text-lg max-w-[74ch]">
            One explorer finds a key. Another finds a locked door. A third opens it. Their shared notebook is what lets a new agent pick up where the last one stopped.
          </p>
        </header>
        <nav aria-label="Examples" className="mt-2 flex gap-3 sm:gap-10 text-sm font-medium">
          {["Castle", "Offense", "Defense"].map((name, i) =>
            <a key={name} href={`#${name.toLowerCase()}`} className="inline-flex min-h-11 items-center gap-2 hover:underline underline-offset-4">
              <span className="font-meta text-accent">0{i + 1}</span>{name}
            </a>)}
        </nav>
        <section id="castle" className="mt-2 scroll-mt-20">
          <h2 className="sr-only">A castle, a treasure, a notebook</h2>
          <TraceExplorer trace={castleTrace} label="The castle" />
          <details className="border-b border-border">
            <summary className="cursor-pointer py-4 font-medium hover:text-accent">
              How the castle maps to an agent system
            </summary>
            <table className="w-full text-sm sm:text-base">
              <thead>
                <tr className="text-left">
                  <th className="font-meta text-fg-muted font-normal pb-2 pr-6 w-2/5">In the castle</th>
                  <th className="font-meta text-fg-muted font-normal pb-2">In the system</th>
                </tr>
              </thead>
              <tbody>
                {mapping.map(([a, b]) => (
                  <tr key={a} className="border-t border-border">
                    <td className="py-2 pr-6 text-fg">{a}</td>
                    <td className="py-2 text-fg-muted">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          <p className="my-6 text-[17px] text-fg leading-relaxed max-w-[68ch]">
            A single agent is one capable explorer who must remember
            everything. The architecture is an expedition. An explorer can get
            confused, get tired or leave, and the expedition still keeps what
            it learned.
          </p>
          </details>
        </section>

        {/* 02 Offense */}
        <section id="offense" className="mt-16 scroll-mt-20">
          <span className="section-number">Example 02 &mdash; offense</span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold mt-2 text-fg">
            One goal, traced
          </h2>
          <p className="mt-4 text-[17px] text-fg leading-relaxed max-w-[68ch]">
            The goal is to show code execution on a host in *.company.com, in
            an authorized assessment. Actions are read-only by default. The
            system does not access data, and it leaves nothing persistent on
            the target. Each state-changing action needs approval. This
            example is a generic composite. It contains no payloads, tools or
            technique details. Only one command runs on the target: a harmless
            marker command, and a human approves it first.
          </p>
          <TraceExplorer trace={offenseTrace} label="The offensive run" />
          <Takeaways
            items={[
              ["Two facts converge", "The leaked account and the upload feature of the portal are not findings alone. One intent joins them from opposite sides of the graph."],
              ["A negative fact saves work", "The inputs of the main application are clean, so the planner does not return to them."],
              ["The planner drops an intent with a reason", "The idea to try default logins was reasonable, but a later fact made it unnecessary. The report can say that the system considered it."],
              ["A human approves the only state-changing action", "That action waits for the approval and runs under written conditions."],
              ["Separate sessions replay the evidence", "The system declares the goal only after they reproduce each fact on the path from its stored artifact."],
            ]}
          />
        </section>

        {/* 03 Defense */}
        <section id="defense" className="mt-16 scroll-mt-20">
          <span className="section-number">Example 03 &mdash; defense</span>
          <h2 className="font-editorial text-3xl sm:text-4xl font-bold mt-2 text-fg">
            One question, traced
          </h2>
          <p className="mt-4 text-[17px] text-fg leading-relaxed max-w-[68ch]">
            An alert reports an unusual sign-in on a build server at 02:14. The
            incident lead must answer one question before morning. Did the
            intruder reach the customer database, and how far did the intruder
            get?
          </p>
          <TraceExplorer trace={defenseTrace} label="The defensive run" />
          <Takeaways
            items={[
              ["All the work runs in parallel", "The actions are read-only queries, so they cannot disturb each other or production."],
              ["The evidence already exists", "A log is an artifact. Each fact points to rows that a second analyst can read. An incident report needs this property."],
              ["A negative fact supports the answer", "The fact \u201cno unusual egress\u201d supports the conclusion that the intruder exported nothing in bulk."],
              ["A hint from the operator removes a wrong theory", "The logs alone made the backup theory plausible. One sentence from a person who knows the environment removed it."],
            ]}
          />
        </section>

        {/* Footer */}
        <footer className="mt-24 border-t border-border pt-8">
          <h2 className="font-editorial text-3xl font-bold">When does a shared board pay off?</h2>
          <div className="grid gap-6 sm:grid-cols-3 my-7">
            {[
              ["~4×", "as many tokens as a single agent on one cybersecurity benchmark"],
              ["30 of 40", "tasks took longer with the shared board in that evaluation"],
              ["76.5%", "of the hardest tasks across two benchmarks finished sooner"],
            ].map(([value, note]) => (
              <div key={value} className="border-l-2 border-border pl-5">
                <strong className="font-editorial text-4xl">{value}</strong>
                <p className="text-fg-muted text-base mt-2 max-w-[32ch]">{note}</p>
              </div>
            ))}
          </div>
          <Link href="/projects/pss" className="mt-5 inline-flex items-center gap-2 bg-accent text-bg rounded px-4 py-2.5 text-sm font-medium">
            Read the full paper <ArrowRight size={14} />
          </Link>
          <p className="mt-8 text-[13px] text-fg-muted leading-relaxed max-w-[68ch]">
            The three runs are schematic. They follow the castle analogy and
            Figs. 10 and 11 of the paper. We wrote some board entries to
            complete each run. Each security example assumes written
            authorization and an enforced scope.
          </p>
        </footer>
      </div>
    </div>
  );
}
