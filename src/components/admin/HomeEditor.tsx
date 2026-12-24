"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Eye, EyeOff, Menu, Monitor, Smartphone } from "lucide-react";
import { loadHome, loadHomeVersion, publishHome } from "@/app/admin/actions";
import { DangerBtn, Field, GhostBtn, Select, TextArea, TextInput, Toggle } from "@/components/admin/fields";
import {
  PREVIEW_CONTENT,
  PREVIEW_PICK,
  PREVIEW_READY,
  PREVIEW_SHOW,
} from "@/components/home/HomePage";
import { STATUS_LABEL } from "@/components/home/Seasons";
import { DEFAULT_HOME, homeContentSchema, type HomeContent, type HomeSectionId } from "@/lib/homeContent";
import type { Character } from "@/lib/types";

type PanelId = "hero" | HomeSectionId;

const PANEL_LABEL: Record<PanelId, string> = {
  hero: "Top of the page",
  tour: "Fly-through",
  cast: "Housemates",
  stage: "Live villa",
  clash: "Pick a side",
  seasons: "Seasons",
  enter: "Last call",
};

const FLOOR_LABEL = ["First stop (roof)", "Second stop", "Third stop", "Last stop (ground)"];

function stamp(version: string) {
  const [, y, mo, d, h, mi, s] = version.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)/) ?? [];
  return new Date(`${y}-${mo}-${d}T${h}:${mi}:${s}Z`).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function HomeEditor({
  characters,
  onOpenMenu,
}: {
  characters: Character[];
  onOpenMenu: () => void;
}) {
  const [live, setLive] = useState<{ version: string; data: HomeContent } | null>(null);
  const [draft, setDraft] = useState<HomeContent | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [open, setOpen] = useState<PanelId | null>("hero");
  const [note, setNote] = useState<{ bad: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const frame = useRef<HTMLIFrameElement>(null);
  const draftRef = useRef<HomeContent | null>(null);

  useEffect(() => {
    let gone = false;
    loadHome()
      .then((r) => {
        if (gone) return;
        if (!r) return setNote({ bad: true, text: "Your admin session ended. Unlock again." });
        setLive({ version: r.version, data: r.data });
        setDraft(r.data);
        setHistory(r.history);
      })
      .catch(() => !gone && setNote({ bad: true, text: "Couldn't load the home page." }));
    return () => {
      gone = true;
    };
  }, []);

  const dirty = useMemo(
    () => Boolean(live && draft && JSON.stringify(live.data) !== JSON.stringify(draft)),
    [live, draft],
  );

  const send = (message: object) =>
    frame.current?.contentWindow?.postMessage(message, window.location.origin);

  useEffect(() => {
    draftRef.current = draft;
    if (draft) send({ type: PREVIEW_CONTENT, content: draft });
  }, [draft]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === PREVIEW_READY && draftRef.current) {
        send({ type: PREVIEW_CONTENT, content: draftRef.current });
      }
      if (e.data?.type === PREVIEW_PICK && e.data.id in PANEL_LABEL) {
        const id = e.data.id as PanelId;
        setOpen(id);
        setTab("edit");
        requestAnimationFrame(() =>
          document.getElementById(`panel-${id}`)?.scrollIntoView({ block: "start" }),
        );
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!draft || !live) {
    return (
      <div className="grid flex-1 place-items-center p-6 text-[14px] text-dim">
        {note?.text ?? "Loading the home page…"}
      </div>
    );
  }

  const problem = homeContentSchema.safeParse(draft).error?.issues[0];
  const problemPanel = problem
    ? ((["tour", "cast", "stage", "clash", "seasons", "enter"].find((k) => k === problem.path[0]) ??
        "hero") as PanelId)
    : null;

  const set = <K extends keyof HomeContent>(key: K, value: Partial<HomeContent[K]>) => {
    setNote(null);
    setDraft({ ...draft, [key]: { ...(draft[key] as object), ...(value as object) } });
  };

  const move = (i: number, by: -1 | 1) => {
    const order = [...draft.order];
    [order[i], order[i + by]] = [order[i + by], order[i]];
    setDraft({ ...draft, order });
  };

  const show = (id: PanelId) => {
    setOpen(open === id ? null : id);
    if (open !== id) send({ type: PREVIEW_SHOW, id });
  };

  const publish = async () => {
    setBusy(true);
    setNote(null);
    try {
      const r = await publishHome(draft, live.version);
      if (r.ok) {
        setLive({ version: r.version, data: draft });
        setHistory((h) => [r.version, ...h].slice(0, 20));
        setNote({ bad: false, text: "Published. Every visitor sees it now." });
      } else {
        setNote({ bad: true, text: r.message });
      }
    } catch {
      setNote({ bad: true, text: "Couldn't reach the server. Nothing was published." });
    } finally {
      setBusy(false);
    }
  };

  const restore = async (version: string) => {
    if (dirty && !confirm("Replace your unpublished changes with this older version?")) return;
    if (version === "original") {
      setDraft(DEFAULT_HOME);
      return setNote({ bad: false, text: "Loaded the original page. Publish to make it live." });
    }
    const old = await loadHomeVersion(version).catch(() => null);
    if (!old) return setNote({ bad: true, text: "That version can't be opened." });
    setDraft(old);
    setNote({ bad: false, text: `Loaded ${stamp(version)}. Publish to make it live.` });
  };

  const names = (id: string) => characters.find((c) => c.id === id)?.name ?? id;

  const forms: Record<PanelId, ReactNode> = {
    hero: (
      <>
        <Field label={`Big title (${draft.hero.title.length}/12)`}>
          <TextInput maxLength={12} value={draft.hero.title} onChange={(e) => set("hero", { title: e.target.value })} />
        </Field>
        <Field label="Line under it">
          <TextArea maxLength={140} value={draft.hero.line} onChange={(e) => set("hero", { line: e.target.value })} />
        </Field>
        <LinkFields label="Main button" value={draft.hero.primary} onChange={(primary) => set("hero", { primary })} />
        <LinkFields label="Second button" value={draft.hero.secondary} onChange={(secondary) => set("hero", { secondary })} />
        <Field label="Sky colours">
          <Select
            value={draft.look}
            onChange={(e) => setDraft({ ...draft, look: e.target.value as HomeContent["look"] })}
          >
            <option value="night">Night (violet)</option>
            <option value="dusk">Dusk (orange)</option>
            <option value="aurora">Aurora (green)</option>
          </Select>
        </Field>
        <Toggle label="Lights switch on when the page opens" checked={draft.hero.powerOn} onChange={(powerOn) => set("hero", { powerOn })} />
        <Toggle label="Show an announcement bar" checked={draft.notice.on} onChange={(on) => set("notice", { on })} />
        {draft.notice.on ? (
          <>
            <Field label="Announcement">
              <TextInput maxLength={120} value={draft.notice.text} onChange={(e) => set("notice", { text: e.target.value })} />
            </Field>
            <Field label="Link (optional)">
              <TextInput placeholder="/news" value={draft.notice.href} onChange={(e) => set("notice", { href: e.target.value })} />
            </Field>
          </>
        ) : null}
      </>
    ),
    tour: draft.tour.floors.map((f, i) => {
      const edit = (patch: Partial<typeof f>) =>
        set("tour", { floors: draft.tour.floors.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
      return (
        <Group key={i} title={FLOOR_LABEL[i]}>
          <Field label="Name">
            <TextInput maxLength={40} value={f.name} onChange={(e) => edit({ name: e.target.value })} />
          </Field>
          <Field label="Headline">
            <TextInput maxLength={60} value={f.title} onChange={(e) => edit({ title: e.target.value })} />
          </Field>
          <Field label="Text">
            <TextArea maxLength={220} value={f.body} onChange={(e) => edit({ body: e.target.value })} />
          </Field>
        </Group>
      );
    }),
    cast: (
      <>
        <TitleBody value={draft.cast} onChange={(v) => set("cast", v)} />
        <Field label="Who's in the line-up">
          <span className="text-[13px] text-dim">Tap to add or remove. New people join at the end.</span>
        </Field>
        <div className="flex flex-wrap gap-2">
          {characters.map((c) => {
            const on = draft.cast.ids.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  set("cast", {
                    ids: on ? draft.cast.ids.filter((x) => x !== c.id) : [...draft.cast.ids, c.id],
                  })
                }
                className={`min-h-10 rounded-full border px-4 text-[13px] font-medium ${
                  on ? "border-accent bg-accent text-white" : "border-line2 text-dim hover:text-text"
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </>
    ),
    stage: (
      <>
        <TitleBody value={draft.stage} onChange={(v) => set("stage", v)} />
        <Field label="Button">
          <TextInput maxLength={40} value={draft.stage.button} onChange={(e) => set("stage", { button: e.target.value })} />
        </Field>
      </>
    ),
    clash: (
      <>
        <TitleBody value={draft.clash} onChange={(v) => set("clash", v)} />
        {draft.clash.matches.map((m, i) => {
          const edit = (patch: Partial<typeof m>) =>
            set("clash", { matches: draft.clash.matches.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <Group key={i} title={`${names(m.a)} vs ${names(m.b)}`}>
              <div className="grid grid-cols-2 gap-3">
                {(["a", "b"] as const).map((side) => (
                  <Field key={side} label={side === "a" ? "Left" : "Right"}>
                    <Select value={m[side]} onChange={(e) => edit({ [side]: e.target.value })}>
                      {characters.map((c) => (
                        <option key={c.id} value={c.id} disabled={c.id === m[side === "a" ? "b" : "a"]}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                ))}
              </div>
              <Field label="The grudge">
                <TextInput maxLength={90} value={m.reason} onChange={(e) => edit({ reason: e.target.value })} />
              </Field>
              {draft.clash.matches.length > 1 ? (
                <DangerBtn
                  type="button"
                  className="justify-self-start"
                  onClick={() => set("clash", { matches: draft.clash.matches.filter((_, j) => j !== i) })}
                >
                  Remove match
                </DangerBtn>
              ) : null}
            </Group>
          );
        })}
        {draft.clash.matches.length < 6 && characters.length > 1 ? (
          <GhostBtn
            type="button"
            className="justify-self-start"
            onClick={() =>
              set("clash", {
                matches: [
                  ...draft.clash.matches,
                  { a: characters[0].id, b: characters[1].id, reason: "Old scores to settle." },
                ],
              })
            }
          >
            Add a match
          </GhostBtn>
        ) : null}
      </>
    ),
    seasons: (
      <>
        <Field label="Headline">
          <TextInput maxLength={60} value={draft.seasons.title} onChange={(e) => set("seasons", { title: e.target.value })} />
        </Field>
        {draft.seasons.items.map((s, i) => {
          const edit = (patch: Partial<typeof s>) =>
            set("seasons", { items: draft.seasons.items.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <Group key={i} title={`Season ${i + 1}`}>
              <Field label="Name">
                <TextInput maxLength={50} value={s.title} onChange={(e) => edit({ title: e.target.value })} />
              </Field>
              <Field label="Status">
                <Select value={s.status} onChange={(e) => edit({ status: e.target.value as typeof s.status })}>
                  {Object.entries(STATUS_LABEL).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Points, one per line (up to 5)">
                <TextArea
                  value={s.points.join("\n")}
                  onChange={(e) =>
                    edit({ points: e.target.value ? e.target.value.split("\n").slice(0, 5) : [] })
                  }
                />
              </Field>
              {draft.seasons.items.length > 1 ? (
                <DangerBtn
                  type="button"
                  className="justify-self-start"
                  onClick={() => set("seasons", { items: draft.seasons.items.filter((_, j) => j !== i) })}
                >
                  Remove season
                </DangerBtn>
              ) : null}
            </Group>
          );
        })}
        {draft.seasons.items.length < 6 ? (
          <GhostBtn
            type="button"
            className="justify-self-start"
            onClick={() =>
              set("seasons", {
                items: [...draft.seasons.items, { title: "New season", status: "later", points: [] }],
              })
            }
          >
            Add a season
          </GhostBtn>
        ) : null}
      </>
    ),
    enter: (
      <>
        <TitleBody value={draft.enter} max={240} onChange={(v) => set("enter", v)} />
        <LinkFields label="Button" value={draft.enter.cta} onChange={(cta) => set("enter", { cta })} />
      </>
    ),
  };

  const panel = (id: PanelId, tools?: ReactNode, hidden = false) => (
    <section key={id} id={`panel-${id}`} className="border-b border-line">
      <div className="flex items-center gap-1 pr-2">
        <button
          type="button"
          aria-expanded={open === id}
          onClick={() => show(id)}
          className={`flex min-h-14 min-w-0 flex-1 items-center gap-2 px-4 text-left text-[15px] font-medium ${
            hidden ? "text-faint" : "text-text"
          }`}
        >
          {PANEL_LABEL[id]}
          {problemPanel === id ? <span className="text-[12px] text-[#ff9b9b]">needs a fix</span> : null}
        </button>
        {tools}
      </div>
      {open === id ? <div className="grid gap-4 px-4 pt-1 pb-6">{forms[id]}</div> : null}
    </section>
  );

  return (
    <>
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-[#0b0a12] px-4 py-3">
        <button type="button" onClick={onOpenMenu} aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-[11px] border border-line2 lg:hidden">
          <Menu size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="m-0 text-[18px] font-medium tracking-[-0.02em]">Home page</h1>
          <p className="m-0 text-[12.5px] text-dim">
            {dirty ? "Unpublished changes" : live.version ? `Live since ${stamp(live.version)}` : "Showing the original page"}
          </p>
        </div>
        {history.length ? (
          <select
            aria-label="Open an earlier version"
            value=""
            onChange={(e) => e.target.value && restore(e.target.value)}
            className="h-10 rounded-[11px] border border-line2 bg-panel px-3 text-[13px] text-dim"
          >
            <option value="">Earlier versions</option>
            {history.map((v) => (
              <option key={v} value={v}>
                {stamp(v)}
                {v === live.version ? " (live)" : ""}
              </option>
            ))}
            <option value="original">Original page</option>
          </select>
        ) : null}
        <button
          type="button"
          disabled={!dirty || busy}
          onClick={() => {
            setDraft(live.data);
            setNote(null);
          }}
          className="h-10 rounded-[11px] border border-line2 px-4 text-[13px] font-medium text-dim hover:text-text disabled:opacity-35"
        >
          Discard
        </button>
        <button
          type="button"
          disabled={!dirty || busy || Boolean(problem)}
          onClick={publish}
          className="h-10 rounded-[11px] bg-accent px-5 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-35"
        >
          {busy ? "Publishing…" : "Publish"}
        </button>
      </header>

      {problem || note ? (
        <p
          role={problem || note?.bad ? "alert" : "status"}
          className={`m-0 shrink-0 border-b border-line px-4 py-2.5 text-[13.5px] ${
            problem || note?.bad ? "bg-[#2a1016] text-[#ffb3b3]" : "bg-[#0d2219] text-[#9be7c4]"
          }`}
        >
          {problem && problemPanel ? `${PANEL_LABEL[problemPanel]}: ${problem.message}` : note?.text}
        </p>
      ) : null}

      <div className="flex shrink-0 border-b border-line xl:hidden" role="group" aria-label="View">
        {(["edit", "preview"] as const).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
            className={`h-11 flex-1 text-[13.5px] font-medium ${tab === t ? "bg-panel2 text-text" : "text-dim"}`}
          >
            {t === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <div className={`w-full shrink-0 overflow-y-auto border-r border-line xl:block xl:w-[400px] ${tab === "edit" ? "" : "hidden"}`}>
          {panel("hero")}
          {draft.order.map((s, i) =>
            panel(
              s.id,
              <>
                <IconBtn label={`Move ${PANEL_LABEL[s.id]} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ChevronUp size={17} />
                </IconBtn>
                <IconBtn label={`Move ${PANEL_LABEL[s.id]} down`} disabled={i === draft.order.length - 1} onClick={() => move(i, 1)}>
                  <ChevronDown size={17} />
                </IconBtn>
                <IconBtn
                  label={`${s.on ? "Hide" : "Show"} ${PANEL_LABEL[s.id]}`}
                  onClick={() =>
                    setDraft({ ...draft, order: draft.order.map((x) => (x.id === s.id ? { ...x, on: !x.on } : x)) })
                  }
                >
                  {s.on ? <Eye size={17} /> : <EyeOff size={17} />}
                </IconBtn>
              </>,
              !s.on,
            ),
          )}
        </div>

        <div className={`min-w-0 flex-1 flex-col xl:flex ${tab === "preview" ? "flex" : "hidden"}`}>
          <div className="flex shrink-0 items-center gap-1 border-b border-line px-3 py-1.5">
            <p className="m-0 flex-1 text-[12.5px] text-dim">Click a part of the page to edit it.</p>
            <IconBtn label="Desktop preview" pressed={!phone} onClick={() => setPhone(false)}>
              <Monitor size={17} />
            </IconBtn>
            <IconBtn label="Phone preview" pressed={phone} onClick={() => setPhone(true)}>
              <Smartphone size={17} />
            </IconBtn>
          </div>
          <PreviewFrame frame={frame} phone={phone} />
        </div>
      </div>
    </>
  );
}

/** Draws the real page at a real screen width, shrunk to fit. */
function PreviewFrame({
  frame,
  phone,
}: {
  frame: React.RefObject<HTMLIFrameElement | null>;
  phone: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const width = phone ? 390 : 1360;
  const scale = Math.min(1, size.w / width, phone ? size.h / 780 : 1);
  return (
    <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-black">
      {size.w > 0 ? (
        <iframe
          ref={frame}
          src="/"
          title="Home page preview"
          className="absolute top-0 border-0"
          style={{
            width,
            height: size.h / scale,
            left: (size.w - width * scale) / 2,
            transform: `scale(${scale})`,
            transformOrigin: "0 0",
          }}
        />
      ) : null}
    </div>
  );
}

function IconBtn({
  label,
  pressed,
  children,
  ...rest
}: { label: string; pressed?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      {...rest}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-[9px] hover:bg-panel2 hover:text-text disabled:opacity-25 ${
        pressed ? "bg-panel2 text-text" : "text-dim"
      }`}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="m-0 grid min-w-0 gap-3 border-0 border-t border-line p-0 pt-4">
      <legend className="float-left mb-1 p-0 text-[14px] font-medium text-text">{title}</legend>
      {children}
    </fieldset>
  );
}

function TitleBody({
  value,
  onChange,
  max = 220,
}: {
  value: { title: string; body: string };
  onChange: (v: { title?: string; body?: string }) => void;
  max?: number;
}) {
  return (
    <>
      <Field label="Headline">
        <TextInput maxLength={60} value={value.title} onChange={(e) => onChange({ title: e.target.value })} />
      </Field>
      <Field label="Text">
        <TextArea maxLength={max} value={value.body} onChange={(e) => onChange({ body: e.target.value })} />
      </Field>
    </>
  );
}

function LinkFields({
  label,
  value,
  onChange,
}: {
  label: string;
  value: { label: string; href: string };
  onChange: (v: { label: string; href: string }) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label={label}>
        <TextInput maxLength={40} value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
      </Field>
      <Field label="Goes to">
        <TextInput value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} />
      </Field>
    </div>
  );
}
