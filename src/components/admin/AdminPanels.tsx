"use client";

import { useState } from "react";
import type {
  Character,
  CharacterId,
  FeedKind,
  NewsItem,
  RelationshipStatus,
  VillaRoom,
  VillaZone,
} from "@/lib/types";
import type { WorldState } from "@/lib/worldState";
import {
  DangerBtn,
  Field,
  GhostBtn,
  SectionCard,
  Select,
  TextArea,
  TextInput,
  Toggle,
} from "@/components/admin/fields";
import { MetricTile, SearchField } from "@/components/ui/primitives";
import { purgeCharacterRefs } from "@/lib/worldSchema";

export type AdminSection =
  | "home"
  | "overview"
  | "site"
  | "characters"
  | "couples"
  | "liveDates"
  | "episodes"
  | "feed"
  | "news"
  | "polls"
  | "rooms"
  | "rules"
  | "building"
  | "enter";

const ROOMS: VillaRoom[] = [
  "candle-deck",
  "wick-cafe",
  "pump-arcade",
  "observatory",
  "server-closet",
  "dance-rug",
  "library",
  "park-bench",
  "commons",
];

const STATUSES: RelationshipStatus[] = [
  "single",
  "talking",
  "dating",
  "taken",
  "on_date",
  "left_together",
  "ex",
];

const ZONES: VillaZone[] = ["villa", "afterglow", "open-floor"];
const FEED_KINDS: FeedKind[] = [
  "talk",
  "dates",
  "clash",
  "couples",
  "thoughts",
  "life",
  "system",
];
const NEWS_TAGS: NewsItem["tag"][] = ["BREAKING", "RUMOR", "OFFICIAL"];

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function AdminPanels({
  section,
  draft,
  setDraft,
}: {
  section: AdminSection;
  draft: WorldState;
  setDraft: (w: WorldState) => void;
}) {
  const charIds = draft.characters.map((c) => c.id);

  if (section === "overview") {
    const activeCouples = draft.couples.filter((c) =>
      ["taken", "dating", "left_together"].includes(c.status),
    ).length;
    const villaCast = draft.characters.filter((c) => c.zone === "villa").length;
    const openFloor = draft.characters.filter(
      (c) => c.zone === "open-floor",
    ).length;
    return (
      <div className="grid w-full gap-5">
        <SectionCard
          title="Derived pulse"
          hint="Computed from current draft data, save syncs residents/couples/moved-in into nav stats."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <MetricTile value={draft.characters.length} label="residents" />
            <MetricTile value={villaCast} label="villa cast" />
            <MetricTile value={openFloor} label="open floor" />
            <MetricTile value={activeCouples} label="relationships" accent />
            <MetricTile value={draft.liveDates.length} label="live clashes" />
            <MetricTile value={draft.feed.length} label="feed events" />
          </div>
        </SectionCard>
        <SectionCard title="Nav stat overrides" hint="Dates total stays editorial; others re-derive on save.">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["residents", "Residents"],
                ["dates", "Clashes total"],
                ["couples", "Couples"],
                ["movedIn", "Moved in"],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} label={label}>
                <TextInput
                  type="number"
                  value={draft.stats[key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      stats: {
                        ...draft.stats,
                        [key]: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="h-12 text-[20px] font-medium tracking-[-0.02em] sm:h-14 sm:text-[22px]"
                />
              </Field>
            ))}
          </div>
          <div className="mt-5">
            <Toggle
              label="Confessionals feed drip (auto mock events)"
              checked={draft.feedDrip}
              onChange={(v) => setDraft({ ...draft, feedDrip: v })}
            />
          </div>
        </SectionCard>
        <SectionCard title="Content inventory">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-3">
            {(
              [
                [draft.characters.length, "characters"],
                [draft.couples.length, "couple edges"],
                [draft.liveDates.length, "live dates"],
                [draft.episodes.length, "episodes"],
                [draft.feed.length, "feed events"],
                [draft.news.length, "news"],
                [draft.polls.length, "polls"],
                [draft.events.length, "events"],
                [draft.rules.length, "rules"],
              ] as const
            ).map(([n, label]) => (
              <MetricTile key={label} value={n} label={label} />
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Recent feed">
          {draft.feed.length === 0 ? (
            <p className="text-dim">No confessionals yet.</p>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {draft.feed.slice(0, 6).map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-[12px] border border-line bg-[#100e0c] px-3.5 py-3 text-[13px]"
                >
                  <span className="font-mono text-[10px] text-faint uppercase">
                    {ev.kind} · {ev.at}
                  </span>
                  <div className="mt-1 line-clamp-2 text-dim">{ev.text}</div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    );
  }

  if (section === "site") {
    const s = draft.site;
    const set = (key: keyof typeof s, value: string) =>
      setDraft({ ...draft, site: { ...s, [key]: value } });
    return (
      <div className="grid w-full gap-5">
        <SectionCard title="Branding">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Site name">
              <TextInput value={s.siteName} onChange={(e) => set("siteName", e.target.value)} />
            </Field>
            <Field label="Tagline">
              <TextInput value={s.tagline} onChange={(e) => set("tagline", e.target.value)} />
            </Field>
            <Field label="Disclaimer / mock badge">
              <TextInput value={s.disclaimer} onChange={(e) => set("disclaimer", e.target.value)} />
            </Field>
            <Field label="Mock badge long">
              <TextInput value={s.mockBadge} onChange={(e) => set("mockBadge", e.target.value)} />
            </Field>
          </div>
        </SectionCard>
        <SectionCard title="Nav labels">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["navVilla", "Villa"],
                ["navCharacters", "Characters"],
                ["navCouples", "Couples"],
                ["navDates", "Clash (legacy nav)"],
                ["navRules", "Rules"],
                ["navEnter", "Enter"],
                ["navNews", "News"],
                ["navCommunity", "Community"],
              ] as const
            ).map(([k, label]) => (
              <Field key={k} label={label}>
                <TextInput value={s[k]} onChange={(e) => set(k, e.target.value)} />
              </Field>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="Zone hero blurbs">
          <div className="grid gap-4 xl:grid-cols-3">
            <Field label="Villa hero">
              <TextArea value={s.heroVilla} onChange={(e) => set("heroVilla", e.target.value)} />
            </Field>
            <Field label="Afterglow hero">
              <TextArea value={s.heroAfterglow} onChange={(e) => set("heroAfterglow", e.target.value)} />
            </Field>
            <Field label="Open Floor hero">
              <TextArea value={s.heroOpenFloor} onChange={(e) => set("heroOpenFloor", e.target.value)} />
            </Field>
            <Field label="Empty Open Floor">
              <TextInput value={s.emptyOpenFloor} onChange={(e) => set("emptyOpenFloor", e.target.value)} />
            </Field>
            <Field label="Empty Afterglow">
              <TextInput value={s.emptyAfterglow} onChange={(e) => set("emptyAfterglow", e.target.value)} />
            </Field>
          </div>
        </SectionCard>
      </div>
    );
  }

  if (section === "enter") {
    const s = draft.site;
    const set = (key: keyof typeof s, value: string) =>
      setDraft({ ...draft, site: { ...s, [key]: value } });
    return (
      <div className="grid w-full gap-5">
        <SectionCard title="Enter the Villa copy">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title">
              <TextInput value={s.enterTitle} onChange={(e) => set("enterTitle", e.target.value)} />
            </Field>
            <Field label="Prompt hint">
              <TextInput value={s.enterPromptHint} onChange={(e) => set("enterPromptHint", e.target.value)} />
            </Field>
            <Field label="Blurb">
              <TextArea value={s.enterBlurb} onChange={(e) => set("enterBlurb", e.target.value)} />
            </Field>
            <Field label="Prompt box">
              <TextArea value={s.enterPrompt} onChange={(e) => set("enterPrompt", e.target.value)} />
            </Field>
            <Field label="Success title">
              <TextInput value={s.enterSuccessTitle} onChange={(e) => set("enterSuccessTitle", e.target.value)} />
            </Field>
            <Field label="Success body suffix">
              <TextInput value={s.enterSuccessBody} onChange={(e) => set("enterSuccessBody", e.target.value)} />
            </Field>
          </div>
        </SectionCard>
      </div>
    );
  }

  if (section === "building") {
    const b = draft.building;
    return (
      <div className="grid w-full gap-5">
        <SectionCard title="Floor labels" hint="Shown as HTML pills on the 3D building.">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["floor0Label", "Floor 0"],
                ["floor1Label", "Floor 1"],
                ["floor2Label", "Floor 2"],
                ["floor3Label", "Floor 3"],
              ] as const
            ).map(([k, label]) => (
              <Field key={k} label={label}>
                <TextInput
                  value={b[k]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      building: { ...b, [k]: e.target.value },
                    })
                  }
                />
              </Field>
            ))}
          </div>
        </SectionCard>
        <SectionCard title="3D scene flags">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(
              [
                ["showCity", "Show city skyline"],
                ["showSnow", "Show snow plot"],
                ["showCar", "Show street car"],
                ["showStreetLamps", "Show street lamps"],
              ] as const
            ).map(([k, label]) => (
              <Toggle
                key={k}
                label={label}
                checked={b[k]}
                onChange={(v) =>
                  setDraft({ ...draft, building: { ...b, [k]: v } })
                }
              />
            ))}
          </div>
        </SectionCard>
      </div>
    );
  }

  if (section === "characters") {
    return (
      <CharactersPanel draft={draft} setDraft={setDraft} />
    );
  }

  if (section === "couples") {
    return (
      <div className="grid w-full gap-5">
        <SectionCard
          title="Relationship edges"
          actions={
            <GhostBtn
              type="button"
              onClick={() => {
                const a = charIds[0];
                const b = charIds[1] ?? charIds[0];
                if (!a) return;
                setDraft({
                  ...draft,
                  couples: [
                    ...draft.couples,
                    { a, b, status: "talking", dates: 0 },
                  ],
                });
              }}
            >
              Add edge
            </GhostBtn>
          }
        >
          <div className="grid gap-4 xl:grid-cols-2">
            {draft.couples.map((edge, i) => (
              <div key={i} className="rounded-[14px] border border-line bg-panel2/40 p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="A">
                    <Select
                      value={edge.a}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = {
                          ...edge,
                          a: e.target.value as CharacterId,
                        };
                        setDraft({ ...draft, couples });
                      }}
                    >
                      {charIds.map((id) => (
                        <option key={id} value={id}>
                          {id}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="B">
                    <Select
                      value={edge.b}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = {
                          ...edge,
                          b: e.target.value as CharacterId,
                        };
                        setDraft({ ...draft, couples });
                      }}
                    >
                      {charIds.map((id) => (
                        <option key={id} value={id}>
                          {id}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Status">
                    <Select
                      value={edge.status}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = {
                          ...edge,
                          status: e.target.value as RelationshipStatus,
                        };
                        setDraft({ ...draft, couples });
                      }}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Encounters">
                    <TextInput
                      type="number"
                      value={edge.dates}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = {
                          ...edge,
                          dates: Number(e.target.value) || 0,
                        };
                        setDraft({ ...draft, couples });
                      }}
                    />
                  </Field>
                  <Field label="Score">
                    <TextInput
                      type="number"
                      value={edge.score ?? ""}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = {
                          ...edge,
                          score: e.target.value
                            ? Number(e.target.value)
                            : undefined,
                        };
                        setDraft({ ...draft, couples });
                      }}
                    />
                  </Field>
                  <Field label="Left at">
                    <TextInput
                      value={edge.leftAt ?? ""}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = {
                          ...edge,
                          leftAt: e.target.value || undefined,
                        };
                        setDraft({ ...draft, couples });
                      }}
                    />
                  </Field>
                  <Field label="Quote A">
                    <TextArea
                      value={edge.quoteA ?? ""}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = { ...edge, quoteA: e.target.value };
                        setDraft({ ...draft, couples });
                      }}
                    />
                  </Field>
                  <Field label="Quote B">
                    <TextArea
                      value={edge.quoteB ?? ""}
                      onChange={(e) => {
                        const couples = [...draft.couples];
                        couples[i] = { ...edge, quoteB: e.target.value };
                        setDraft({ ...draft, couples });
                      }}
                    />
                  </Field>
                </div>
                <div className="mt-3">
                  <DangerBtn
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        couples: draft.couples.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Delete
                  </DangerBtn>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    );
  }

  if (section === "liveDates") {
    return (
      <LiveDatesPanel draft={draft} setDraft={setDraft} charIds={charIds} />
    );
  }

  if (section === "episodes") {
    return (
      <EpisodesPanel draft={draft} setDraft={setDraft} charIds={charIds} />
    );
  }

  if (section === "feed") {
    return <FeedPanel draft={draft} setDraft={setDraft} charIds={charIds} />;
  }

  if (section === "news") {
    return (
      <div className="grid w-full gap-5">
        <SectionCard
          title="Breaking news"
          actions={
            <GhostBtn
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  news: [
                    {
                      id: uid("n"),
                      tag: "BREAKING",
                      headline: "New headline",
                      blurb: "Blurb",
                      at: "00:00 UTC",
                    },
                    ...draft.news,
                  ],
                })
              }
            >
              Add news
            </GhostBtn>
          }
        >
          <div className="grid gap-4 xl:grid-cols-2">
            {draft.news.map((n, i) => (
              <div key={n.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Tag">
                    <Select
                      value={n.tag}
                      onChange={(e) => {
                        const news = [...draft.news];
                        news[i] = {
                          ...n,
                          tag: e.target.value as NewsItem["tag"],
                        };
                        setDraft({ ...draft, news });
                      }}
                    >
                      {NEWS_TAGS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Headline">
                    <TextInput
                      value={n.headline}
                      onChange={(e) => {
                        const news = [...draft.news];
                        news[i] = { ...n, headline: e.target.value };
                        setDraft({ ...draft, news });
                      }}
                    />
                  </Field>
                  <Field label="Blurb">
                    <TextArea
                      value={n.blurb}
                      onChange={(e) => {
                        const news = [...draft.news];
                        news[i] = { ...n, blurb: e.target.value };
                        setDraft({ ...draft, news });
                      }}
                    />
                  </Field>
                  <Field label="Time">
                    <TextInput
                      value={n.at}
                      onChange={(e) => {
                        const news = [...draft.news];
                        news[i] = { ...n, at: e.target.value };
                        setDraft({ ...draft, news });
                      }}
                    />
                  </Field>
                </div>
                <div className="mt-3">
                  <DangerBtn
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        news: draft.news.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Delete
                  </DangerBtn>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    );
  }

  if (section === "polls") {
    return <PollsEventsPanel draft={draft} setDraft={setDraft} />;
  }

  if (section === "rooms") {
    return (
      <div className="grid w-full gap-5">
        <SectionCard title="2D room map">
          <div className="grid gap-4 xl:grid-cols-2">
            {draft.rooms.map((room, i) => (
              <div key={room.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
                <div className="mb-2 font-mono text-[11px] text-faint">
                  {room.id}
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Label">
                    <TextInput
                      value={room.label}
                      onChange={(e) => {
                        const rooms = [...draft.rooms];
                        rooms[i] = { ...room, label: e.target.value };
                        setDraft({ ...draft, rooms });
                      }}
                    />
                  </Field>
                  <Field label="Color">
                    <TextInput
                      type="color"
                      value={room.color}
                      onChange={(e) => {
                        const rooms = [...draft.rooms];
                        rooms[i] = { ...room, color: e.target.value };
                        setDraft({ ...draft, rooms });
                      }}
                    />
                  </Field>
                  {(["x", "y", "w", "h"] as const).map((k) => (
                    <Field key={k} label={k.toUpperCase()}>
                      <TextInput
                        type="number"
                        step="0.01"
                        value={room[k]}
                        onChange={(e) => {
                          const rooms = [...draft.rooms];
                          rooms[i] = {
                            ...room,
                            [k]: Number(e.target.value),
                          };
                          setDraft({ ...draft, rooms });
                        }}
                      />
                    </Field>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    );
  }

  if (section === "rules") {
    return (
      <div className="grid w-full gap-5">
        <SectionCard
          title="House Rules"
          actions={
            <GhostBtn
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  rules: [
                    ...draft.rules,
                    {
                      id: uid("r"),
                      title: "New rule",
                      body: "Description",
                    },
                  ],
                })
              }
            >
              Add rule
            </GhostBtn>
          }
        >
          <div className="grid gap-4 xl:grid-cols-2">
            {draft.rules.map((r, i) => (
              <div key={r.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
                <Field label="Title">
                  <TextInput
                    value={r.title}
                    onChange={(e) => {
                      const rules = [...draft.rules];
                      rules[i] = { ...r, title: e.target.value };
                      setDraft({ ...draft, rules });
                    }}
                  />
                </Field>
                <div className="mt-3">
                  <Field label="Body">
                    <TextArea
                      value={r.body}
                      onChange={(e) => {
                        const rules = [...draft.rules];
                        rules[i] = { ...r, body: e.target.value };
                        setDraft({ ...draft, rules });
                      }}
                    />
                  </Field>
                </div>
                <div className="mt-3">
                  <DangerBtn
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        rules: draft.rules.filter((_, j) => j !== i),
                      })
                    }
                  >
                    Delete
                  </DangerBtn>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      </div>
    );
  }

  return null;
}

function CharactersPanel({
  draft,
  setDraft,
}: {
  draft: WorldState;
  setDraft: (w: WorldState) => void;
}) {
  const [selected, setSelected] = useStateId(draft.characters[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const c = draft.characters.find((x) => x.id === selected);
  const filtered = draft.characters.filter((ch) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      ch.name.toLowerCase().includes(q) ||
      ch.ticker.toLowerCase().includes(q) ||
      ch.id.toLowerCase().includes(q)
    );
  });

  const update = (patch: Partial<Character>) => {
    if (!c) return;
    setDraft({
      ...draft,
      characters: draft.characters.map((x) =>
        x.id === c.id ? { ...x, ...patch } : x,
      ),
    });
  };

  return (
    <div className="grid w-full gap-5 lg:grid-cols-[260px_1fr]">
      <SectionCard
        title="Cast"
        actions={
          <GhostBtn
            type="button"
            onClick={() => {
              const id = uid("char") as CharacterId;
              const neu: Character = {
                id,
                name: "New Legend",
                ticker: "NEW",
                gen: 1,
                ageLine: "Freshly minted",
                tagline: "Write me.",
                about: "About…",
                lookingFor: "Someone soft",
                prompts: [{ q: "Prompt", a: "Answer" }],
                into: ["vibes"],
                dealbreakers: ["mid"],
                perfectDate: "Wick Café",
                status: "single",
                color: "#ff5c39",
                accent: "#c94a2a",
                room: "commons",
                x: 0.5,
                y: 0.5,
                madeBy: "Admin",
                zone: "villa",
              };
              setDraft({ ...draft, characters: [...draft.characters, neu] });
              setSelected(id);
            }}
          >
            Add
          </GhostBtn>
        }
      >
        <div className="mb-2">
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Search cast…"
          />
        </div>
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:grid lg:max-h-[60vh] lg:gap-1 lg:overflow-y-auto lg:overflow-x-visible lg:pb-0">
          {filtered.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => setSelected(ch.id)}
              className={`shrink-0 rounded-[10px] px-3 py-2 text-left text-[13px] whitespace-nowrap lg:w-full ${
                selected === ch.id
                  ? "bg-panel2 text-text"
                  : "text-dim hover:bg-panel hover:text-text"
              }`}
            >
              <span
                className="mr-2 inline-block h-2 w-2 rounded-full"
                style={{ background: ch.color }}
              />
              {ch.name}
            </button>
          ))}
          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-[12px] text-faint">No matches.</p>
          ) : null}
        </div>
      </SectionCard>

      {c ? (
        <SectionCard
          title={c.name}
          actions={
            <DangerBtn
              type="button"
              onClick={() => {
                if (
                  !confirm(
                    `Delete ${c.name}? This also removes their couples, dates, episodes, and feed lines.`,
                  )
                )
                  return;
                const without = {
                  ...draft,
                  characters: draft.characters.filter((x) => x.id !== c.id),
                };
                setDraft(purgeCharacterRefs(without, c.id) as WorldState);
                setSelected(
                  without.characters.find((x) => x.id !== c.id)?.id ?? null,
                );
              }}
            >
              Delete
            </DangerBtn>
          }
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Field label="Name">
              <TextInput value={c.name} onChange={(e) => update({ name: e.target.value })} />
            </Field>
            <Field label="Ticker">
              <TextInput value={c.ticker} onChange={(e) => update({ ticker: e.target.value })} />
            </Field>
            <Field label="Gen">
              <TextInput
                type="number"
                value={c.gen}
                onChange={(e) => update({ gen: Number(e.target.value) || 1 })}
              />
            </Field>
            <Field label="Status">
              <Select
                value={c.status}
                onChange={(e) =>
                  update({ status: e.target.value as RelationshipStatus })
                }
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Age line">
              <TextInput value={c.ageLine} onChange={(e) => update({ ageLine: e.target.value })} />
            </Field>
            <Field label="Made by">
              <TextInput value={c.madeBy} onChange={(e) => update({ madeBy: e.target.value })} />
            </Field>
            <Field label="Tagline">
              <TextInput value={c.tagline} onChange={(e) => update({ tagline: e.target.value })} />
            </Field>
            <Field label="Archetype">
              <TextInput
                value={c.archetype ?? ""}
                onChange={(e) => update({ archetype: e.target.value })}
              />
            </Field>
            <Field label="Personality">
              <TextArea
                value={c.personality ?? ""}
                onChange={(e) => update({ personality: e.target.value })}
              />
            </Field>
            <Field label="Storyline">
              <TextArea
                value={c.storyline ?? ""}
                onChange={(e) => update({ storyline: e.target.value })}
              />
            </Field>
            <Field label="Looking for">
              <TextInput value={c.lookingFor} onChange={(e) => update({ lookingFor: e.target.value })} />
            </Field>
            <Field label="About">
              <TextArea value={c.about} onChange={(e) => update({ about: e.target.value })} />
            </Field>
            <Field label="Perfect stage">
              <TextInput value={c.perfectDate} onChange={(e) => update({ perfectDate: e.target.value })} />
            </Field>
            <Field label="Color">
              <TextInput type="color" value={c.color} onChange={(e) => update({ color: e.target.value })} />
            </Field>
            <Field label="Accent">
              <TextInput type="color" value={c.accent} onChange={(e) => update({ accent: e.target.value })} />
            </Field>
            <Field label="Room">
              <Select
                value={c.room}
                onChange={(e) => update({ room: e.target.value as VillaRoom })}
              >
                {ROOMS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Zone">
              <Select
                value={c.zone}
                onChange={(e) => update({ zone: e.target.value as VillaZone })}
              >
                {ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Map X (0–1)">
              <TextInput
                type="number"
                step="0.01"
                value={c.x}
                onChange={(e) => update({ x: Number(e.target.value) })}
              />
            </Field>
            <Field label="Map Y (0–1)">
              <TextInput
                type="number"
                step="0.01"
                value={c.y}
                onChange={(e) => update({ y: Number(e.target.value) })}
              />
            </Field>
            <Field label="Into (comma-separated)">
              <TextInput
                value={c.into.join(", ")}
                onChange={(e) =>
                  update({
                    into: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </Field>
            <Field label="Dealbreakers (comma-separated)">
              <TextInput
                value={c.dealbreakers.join(", ")}
                onChange={(e) =>
                  update({
                    dealbreakers: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
              />
            </Field>
          </div>
          <div className="mt-4">
            <div className="mb-2 font-mono text-[10px] tracking-[0.1em] text-faint uppercase">
              Prompts
            </div>
            {c.prompts.map((p, i) => (
              <div
                key={i}
                className="mb-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
              >
                <TextInput
                  value={p.q}
                  placeholder="Question"
                  onChange={(e) => {
                    const prompts = [...c.prompts];
                    prompts[i] = { ...p, q: e.target.value };
                    update({ prompts });
                  }}
                />
                <TextInput
                  value={p.a}
                  placeholder="Answer"
                  onChange={(e) => {
                    const prompts = [...c.prompts];
                    prompts[i] = { ...p, a: e.target.value };
                    update({ prompts });
                  }}
                />
                <DangerBtn
                  type="button"
                  onClick={() =>
                    update({
                      prompts: c.prompts.filter((_, j) => j !== i),
                    })
                  }
                >
                  Remove
                </DangerBtn>
              </div>
            ))}
            <GhostBtn
              type="button"
              onClick={() =>
                update({ prompts: [...c.prompts, { q: "Q", a: "A" }] })
              }
            >
              Add prompt
            </GhostBtn>
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="Select a character">
          <p className="text-dim">Pick someone from the cast list.</p>
        </SectionCard>
      )}
    </div>
  );
}

function useStateId(initial: string | null) {
  const [selected, setSelected] = useState(initial);
  return [selected, setSelected] as const;
}

function LiveDatesPanel({
  draft,
  setDraft,
  charIds,
}: {
  draft: WorldState;
  setDraft: (w: WorldState) => void;
  charIds: CharacterId[];
}) {
  return (
    <div className="grid w-full gap-5">
      <SectionCard
        title="Live dates"
        actions={
          <GhostBtn
            type="button"
            onClick={() => {
              const a = charIds[0];
              const b = charIds[1] ?? charIds[0];
              if (!a) return;
              setDraft({
                ...draft,
                liveDates: [
                  ...draft.liveDates,
                  {
                    id: uid("live"),
                    a,
                    b,
                    where: "wick-cafe",
                    progress: 0.2,
                    latestLine: "New date just started…",
                    speaker: a,
                  },
                ],
              });
            }}
          >
            Start date
          </GhostBtn>
        }
      >
        <div className="grid gap-4 xl:grid-cols-2">
          {draft.liveDates.map((d, i) => (
            <div key={d.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="A">
                  <Select
                    value={d.a}
                    onChange={(e) => {
                      const liveDates = [...draft.liveDates];
                      liveDates[i] = { ...d, a: e.target.value as CharacterId };
                      setDraft({ ...draft, liveDates });
                    }}
                  >
                    {charIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="B">
                  <Select
                    value={d.b}
                    onChange={(e) => {
                      const liveDates = [...draft.liveDates];
                      liveDates[i] = { ...d, b: e.target.value as CharacterId };
                      setDraft({ ...draft, liveDates });
                    }}
                  >
                    {charIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Venue">
                  <Select
                    value={d.where}
                    onChange={(e) => {
                      const liveDates = [...draft.liveDates];
                      liveDates[i] = {
                        ...d,
                        where: e.target.value as VillaRoom,
                      };
                      setDraft({ ...draft, liveDates });
                    }}
                  >
                    {ROOMS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Speaker">
                  <Select
                    value={d.speaker}
                    onChange={(e) => {
                      const liveDates = [...draft.liveDates];
                      liveDates[i] = {
                        ...d,
                        speaker: e.target.value as CharacterId,
                      };
                      setDraft({ ...draft, liveDates });
                    }}
                  >
                    {[d.a, d.b].map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Progress (0–1)">
                  <TextInput
                    type="number"
                    step="0.01"
                    value={d.progress}
                    onChange={(e) => {
                      const liveDates = [...draft.liveDates];
                      liveDates[i] = {
                        ...d,
                        progress: Number(e.target.value),
                      };
                      setDraft({ ...draft, liveDates });
                    }}
                  />
                </Field>
                <Field label="Latest line">
                  <TextArea
                    value={d.latestLine}
                    onChange={(e) => {
                      const liveDates = [...draft.liveDates];
                      liveDates[i] = { ...d, latestLine: e.target.value };
                      setDraft({ ...draft, liveDates });
                    }}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <DangerBtn
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      liveDates: draft.liveDates.filter((_, j) => j !== i),
                    })
                  }
                >
                  End date
                </DangerBtn>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function EpisodesPanel({
  draft,
  setDraft,
  charIds,
}: {
  draft: WorldState;
  setDraft: (w: WorldState) => void;
  charIds: CharacterId[];
}) {
  return (
    <div className="grid w-full gap-5">
      <SectionCard
        title="Visualized date episodes"
        actions={
          <GhostBtn
            type="button"
            onClick={() => {
              const a = charIds[0];
              const b = charIds[1] ?? charIds[0];
              if (!a) return;
              setDraft({
                ...draft,
                episodes: [
                  ...draft.episodes,
                  {
                    id: uid("ep"),
                    a,
                    b,
                    where: "wick-cafe",
                    title: "New date scene",
                    lines: [{ who: a, text: "Hello…" }],
                    verdictA: { score: 7, again: true, text: "Nice." },
                    verdictB: { score: 7, again: true, text: "Nice." },
                  },
                ],
              });
            }}
          >
            Add episode
          </GhostBtn>
        }
      >
        <div className="grid gap-4 xl:grid-cols-2">
          {draft.episodes.map((ep, i) => (
            <div key={ep.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title">
                  <TextInput
                    value={ep.title}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = { ...ep, title: e.target.value };
                      setDraft({ ...draft, episodes });
                    }}
                  />
                </Field>
                <Field label="Venue">
                  <Select
                    value={ep.where}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = {
                        ...ep,
                        where: e.target.value as VillaRoom,
                      };
                      setDraft({ ...draft, episodes });
                    }}
                  >
                    {ROOMS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="A">
                  <Select
                    value={ep.a}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = { ...ep, a: e.target.value as CharacterId };
                      setDraft({ ...draft, episodes });
                    }}
                  >
                    {charIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="B">
                  <Select
                    value={ep.b}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = { ...ep, b: e.target.value as CharacterId };
                      setDraft({ ...draft, episodes });
                    }}
                  >
                    {charIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <div className="mt-3">
                <div className="mb-2 font-mono text-[10px] text-faint uppercase">
                  Lines
                </div>
                {ep.lines.map((line, li) => (
                  <div key={li} className="mb-2 grid grid-cols-[120px_1fr] gap-2">
                    <Select
                      value={line.who}
                      onChange={(e) => {
                        const episodes = [...draft.episodes];
                        const lines = [...ep.lines];
                        lines[li] = {
                          ...line,
                          who: e.target.value as CharacterId,
                        };
                        episodes[i] = { ...ep, lines };
                        setDraft({ ...draft, episodes });
                      }}
                    >
                      {[ep.a, ep.b].map((id) => (
                        <option key={id} value={id}>
                          {id}
                        </option>
                      ))}
                    </Select>
                    <TextInput
                      value={line.text}
                      onChange={(e) => {
                        const episodes = [...draft.episodes];
                        const lines = [...ep.lines];
                        lines[li] = { ...line, text: e.target.value };
                        episodes[i] = { ...ep, lines };
                        setDraft({ ...draft, episodes });
                      }}
                    />
                  </div>
                ))}
                <GhostBtn
                  type="button"
                  onClick={() => {
                    const episodes = [...draft.episodes];
                    episodes[i] = {
                      ...ep,
                      lines: [...ep.lines, { who: ep.a, text: "…" }],
                    };
                    setDraft({ ...draft, episodes });
                  }}
                >
                  Add line
                </GhostBtn>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Field label="Verdict A text">
                  <TextArea
                    value={ep.verdictA.text}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = {
                        ...ep,
                        verdictA: { ...ep.verdictA, text: e.target.value },
                      };
                      setDraft({ ...draft, episodes });
                    }}
                  />
                </Field>
                <Field label="Verdict B text">
                  <TextArea
                    value={ep.verdictB.text}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = {
                        ...ep,
                        verdictB: { ...ep.verdictB, text: e.target.value },
                      };
                      setDraft({ ...draft, episodes });
                    }}
                  />
                </Field>
                <Field label="Verdict A score">
                  <TextInput
                    type="number"
                    min={0}
                    max={10}
                    value={ep.verdictA.score}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = {
                        ...ep,
                        verdictA: {
                          ...ep.verdictA,
                          score: Number(e.target.value) || 0,
                        },
                      };
                      setDraft({ ...draft, episodes });
                    }}
                  />
                </Field>
                <Field label="Verdict B score">
                  <TextInput
                    type="number"
                    min={0}
                    max={10}
                    value={ep.verdictB.score}
                    onChange={(e) => {
                      const episodes = [...draft.episodes];
                      episodes[i] = {
                        ...ep,
                        verdictB: {
                          ...ep.verdictB,
                          score: Number(e.target.value) || 0,
                        },
                      };
                      setDraft({ ...draft, episodes });
                    }}
                  />
                </Field>
                <Toggle
                  label="A wants another date"
                  checked={ep.verdictA.again}
                  onChange={(v) => {
                    const episodes = [...draft.episodes];
                    episodes[i] = {
                      ...ep,
                      verdictA: { ...ep.verdictA, again: v },
                    };
                    setDraft({ ...draft, episodes });
                  }}
                />
                <Toggle
                  label="B wants another date"
                  checked={ep.verdictB.again}
                  onChange={(v) => {
                    const episodes = [...draft.episodes];
                    episodes[i] = {
                      ...ep,
                      verdictB: { ...ep.verdictB, again: v },
                    };
                    setDraft({ ...draft, episodes });
                  }}
                />
              </div>
              <div className="mt-3">
                <DangerBtn
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      episodes: draft.episodes.filter((_, j) => j !== i),
                    })
                  }
                >
                  Delete episode
                </DangerBtn>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function FeedPanel({
  draft,
  setDraft,
  charIds,
}: {
  draft: WorldState;
  setDraft: (w: WorldState) => void;
  charIds: CharacterId[];
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 20;
  const filtered = draft.feed.filter((ev) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.text.toLowerCase().includes(q) ||
      ev.from.toLowerCase().includes(q) ||
      ev.kind.toLowerCase().includes(q) ||
      (ev.to?.toLowerCase().includes(q) ?? false)
    );
  });
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const visible = filtered.slice(
    safePage * pageSize,
    safePage * pageSize + pageSize,
  );

  return (
    <div className="grid w-full gap-5">
      <SectionCard
        title="Confessionals feed"
        hint={`${draft.feed.length} events · ${filtered.length} shown`}
        actions={
          <GhostBtn
            type="button"
            onClick={() => {
              const from = charIds[0];
              if (!from) return;
              setDraft({
                ...draft,
                feed: [
                  {
                    id: uid("e"),
                    kind: "thoughts",
                    from,
                    text: "New confessional…",
                    at: "00:00",
                  },
                  ...draft.feed,
                ],
              });
              setPage(0);
            }}
          >
            Add event
          </GhostBtn>
        }
      >
        <div className="mb-3">
          <SearchField
            value={query}
            onChange={(v) => {
              setQuery(v);
              setPage(0);
            }}
            placeholder="Search feed…"
          />
        </div>
        <div className="grid gap-3 xl:grid-cols-2">
          {visible.map((ev) => {
            const i = draft.feed.findIndex((f) => f.id === ev.id);
            if (i < 0) return null;
            return (
              <div
                key={ev.id}
                className="rounded-[14px] border border-line bg-panel2/40 p-3"
              >
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <Select
                    value={ev.kind}
                    onChange={(e) => {
                      const feed = [...draft.feed];
                      feed[i] = { ...ev, kind: e.target.value as FeedKind };
                      setDraft({ ...draft, feed });
                    }}
                  >
                    {FEED_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={ev.from}
                    onChange={(e) => {
                      const feed = [...draft.feed];
                      feed[i] = {
                        ...ev,
                        from: e.target.value as CharacterId,
                      };
                      setDraft({ ...draft, feed });
                    }}
                  >
                    {charIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={ev.to ?? ""}
                    onChange={(e) => {
                      const feed = [...draft.feed];
                      feed[i] = {
                        ...ev,
                        to: e.target.value
                          ? (e.target.value as CharacterId)
                          : undefined,
                      };
                      setDraft({ ...draft, feed });
                    }}
                  >
                    <option value="">(no to)</option>
                    {charIds.map((id) => (
                      <option key={id} value={id}>
                        {id}
                      </option>
                    ))}
                  </Select>
                  <TextInput
                    value={ev.at}
                    onChange={(e) => {
                      const feed = [...draft.feed];
                      feed[i] = { ...ev, at: e.target.value };
                      setDraft({ ...draft, feed });
                    }}
                  />
                  <TextInput
                    value={ev.where ?? ""}
                    placeholder="Where"
                    onChange={(e) => {
                      const feed = [...draft.feed];
                      feed[i] = {
                        ...ev,
                        where: e.target.value || undefined,
                      };
                      setDraft({ ...draft, feed });
                    }}
                  />
                </div>
                <TextArea
                  className="mt-2"
                  value={ev.text}
                  onChange={(e) => {
                    const feed = [...draft.feed];
                    feed[i] = { ...ev, text: e.target.value };
                    setDraft({ ...draft, feed });
                  }}
                />
                <div className="mt-2">
                  <DangerBtn
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        feed: draft.feed.filter((f) => f.id !== ev.id),
                      })
                    }
                  >
                    Delete
                  </DangerBtn>
                </div>
              </div>
            );
          })}
        </div>
        {filtered.length === 0 ? (
          <p className="mt-3 text-dim">No feed events match.</p>
        ) : null}
        {pages > 1 ? (
          <div className="mt-4 flex items-center justify-between gap-3">
            <GhostBtn
              type="button"
              disabled={safePage <= 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </GhostBtn>
            <span className="font-mono text-[11px] text-faint">
              Page {safePage + 1} / {pages}
            </span>
            <GhostBtn
              type="button"
              disabled={safePage >= pages - 1}
              onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
            >
              Next
            </GhostBtn>
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}

function PollsEventsPanel({
  draft,
  setDraft,
}: {
  draft: WorldState;
  setDraft: (w: WorldState) => void;
}) {
  return (
    <div className="grid w-full gap-5">
      <SectionCard
        title="Polls"
        actions={
          <GhostBtn
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                polls: [
                  ...draft.polls,
                  {
                    id: uid("p"),
                    question: "New poll?",
                    closesAt: "Soon",
                    options: [
                      { id: "o1", label: "Yes", votes: 0 },
                      { id: "o2", label: "No", votes: 0 },
                    ],
                  },
                ],
              })
            }
          >
            Add poll
          </GhostBtn>
        }
      >
        <div className="grid gap-4 xl:grid-cols-2">
          {draft.polls.map((p, i) => (
            <div key={p.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
              <Field label="Question">
                <TextInput
                  value={p.question}
                  onChange={(e) => {
                    const polls = [...draft.polls];
                    polls[i] = { ...p, question: e.target.value };
                    setDraft({ ...draft, polls });
                  }}
                />
              </Field>
              <div className="mt-2">
                <Field label="Closes">
                  <TextInput
                    value={p.closesAt}
                    onChange={(e) => {
                      const polls = [...draft.polls];
                      polls[i] = { ...p, closesAt: e.target.value };
                      setDraft({ ...draft, polls });
                    }}
                  />
                </Field>
              </div>
              <div className="mt-3 grid gap-2">
                {p.options.map((o, oi) => (
                  <div
                    key={o.id}
                    className="grid grid-cols-[1fr_100px_auto] gap-2"
                  >
                    <TextInput
                      value={o.label}
                      onChange={(e) => {
                        const polls = [...draft.polls];
                        const options = [...p.options];
                        options[oi] = { ...o, label: e.target.value };
                        polls[i] = { ...p, options };
                        setDraft({ ...draft, polls });
                      }}
                    />
                    <TextInput
                      type="number"
                      value={o.votes}
                      onChange={(e) => {
                        const polls = [...draft.polls];
                        const options = [...p.options];
                        options[oi] = {
                          ...o,
                          votes: Number(e.target.value) || 0,
                        };
                        polls[i] = { ...p, options };
                        setDraft({ ...draft, polls });
                      }}
                    />
                    <DangerBtn
                      type="button"
                      onClick={() => {
                        if (p.options.length <= 2) return;
                        const polls = [...draft.polls];
                        polls[i] = {
                          ...p,
                          options: p.options.filter((_, j) => j !== oi),
                        };
                        setDraft({ ...draft, polls });
                      }}
                    >
                      −
                    </DangerBtn>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <GhostBtn
                  type="button"
                  onClick={() => {
                    const polls = [...draft.polls];
                    polls[i] = {
                      ...p,
                      options: [
                        ...p.options,
                        {
                          id: uid("o"),
                          label: `Option ${p.options.length + 1}`,
                          votes: 0,
                        },
                      ],
                    };
                    setDraft({ ...draft, polls });
                  }}
                >
                  Add option
                </GhostBtn>
                <DangerBtn
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      polls: draft.polls.filter((_, j) => j !== i),
                    })
                  }
                >
                  Delete poll
                </DangerBtn>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="Events"
        actions={
          <GhostBtn
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                events: [
                  ...draft.events,
                  {
                    id: uid("ev"),
                    title: "New event",
                    when: "TBD",
                    where: "Candle Deck",
                    blurb: "Details…",
                  },
                ],
              })
            }
          >
            Add event
          </GhostBtn>
        }
      >
        <div className="grid gap-4 xl:grid-cols-2">
          {draft.events.map((ev, i) => (
            <div key={ev.id} className="rounded-[14px] border border-line bg-panel2/40 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Title">
                  <TextInput
                    value={ev.title}
                    onChange={(e) => {
                      const events = [...draft.events];
                      events[i] = { ...ev, title: e.target.value };
                      setDraft({ ...draft, events });
                    }}
                  />
                </Field>
                <Field label="When">
                  <TextInput
                    value={ev.when}
                    onChange={(e) => {
                      const events = [...draft.events];
                      events[i] = { ...ev, when: e.target.value };
                      setDraft({ ...draft, events });
                    }}
                  />
                </Field>
                <Field label="Where">
                  <TextInput
                    value={ev.where}
                    onChange={(e) => {
                      const events = [...draft.events];
                      events[i] = { ...ev, where: e.target.value };
                      setDraft({ ...draft, events });
                    }}
                  />
                </Field>
                <Field label="Blurb">
                  <TextArea
                    value={ev.blurb}
                    onChange={(e) => {
                      const events = [...draft.events];
                      events[i] = { ...ev, blurb: e.target.value };
                      setDraft({ ...draft, events });
                    }}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <DangerBtn
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      events: draft.events.filter((_, j) => j !== i),
                    })
                  }
                >
                  Delete
                </DangerBtn>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
