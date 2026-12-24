import type { HomeContent } from "@/lib/homeContent";

export const STATUS_LABEL = {
  done: "Finished",
  now: "On now",
  next: "Up next",
  later: "Later",
} as const;

export function Seasons({ title, items }: HomeContent["seasons"]) {
  return (
    <section id="seasons" className="seasons" aria-labelledby="seasons-title">
      <header className="home-head">
        <h2 id="seasons-title">{title}</h2>
      </header>
      <ol style={{ ["--count" as string]: items.length }}>
        {items.map((s, i) => (
          <li key={i} data-status={s.status}>
            <p className="seasons__when">
              Season {i + 1} <span>{STATUS_LABEL[s.status]}</span>
            </p>
            <h3>{s.title}</h3>
            <ul>
              {s.points.map((point, j) => (
                <li key={j}>{point}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
