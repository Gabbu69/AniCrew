"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import {
  Wheat,
  LayoutDashboard,
  CalendarDays,
  UsersRound,
  MapPin,
  Plus,
  Globe2,
  ChevronDown,
  ChevronRight,
  Clock3,
  ClipboardList,
  Check,
  CalendarCheck2,
  UserRoundPlus,
  Inbox,
  Sun,
  Share2,
  Printer,
  CloudRain,
  SlidersHorizontal,
  Leaf,
} from "lucide-react";
import {
  day,
  confirmed,
  openPlaces,
  createJob,
  updateJob,
  forViewer,
  type Job,
  type Input,
  type Offer,
} from "@/lib/harvest";
import { sampleJobs } from "@/lib/sample";
import { Modal, JobForm, Attendance, displayDate, clock } from "./ui";
import { BookingDetails, HarvestSlip } from "./booking-details";

type Page = "board" | "harvests" | "offers";
type Pane = "post" | "detail" | "workspace" | null;
const messages: Record<string, [string, string]> = {
  invalid: [
    "Check the fields and try again.",
    "Suriin ang mga detalye at subukang muli.",
  ],
  date: [
    "Choose a valid date from today onward.",
    "Pumili ng petsa mula ngayon.",
  ],
  later: [
    "Choose a date after the original harvest.",
    "Pumili ng petsang mas huli sa dating anihan.",
  ],
  stale: [
    "This booking changed. Review the updated numbers and try again.",
    "May nagbago sa booking. Suriin ang bagong bilang.",
  ],
  capacity: [
    "The crew exceeds the remaining slots.",
    "Mas marami ang crew kaysa sa bakanteng puwesto.",
  ],
  duplicate: [
    "Your crew already has an active offer.",
    "May aktibong alok na ang crew mo.",
  ],
  permission: [
    "Only the responsible farmer or crew leader can do that.",
    "Ang magsasaka o lider na may hawak lamang ang makakagawa nito.",
  ],
  early: [
    "Attendance opens on harvest day.",
    "Sa araw ng anihan maaaring itala ang dumating.",
  ],
  closed: [
    "This booking is closed for changes.",
    "Sarado na ang booking na ito.",
  ],
  self: [
    "Choose another farmer’s harvest to offer your crew.",
    "Pumili ng anihan ng ibang magsasaka.",
  ],
  missing: [
    "Harvest or offer could not be found.",
    "Hindi makita ang anihan o alok.",
  ],
  offline: [
    "Couldn’t reach the board. Check your connection and retry.",
    "Hindi maabot ang talaan. Suriin ang koneksyon at subukang muli.",
  ],
  slipOffline: [
    "Couldn’t refresh this booking for printing. Check your connection and retry.",
    "Hindi ma-refresh ang booking para sa pag-print. Suriin ang koneksyon at subukang muli.",
  ],
  printUnavailable: [
    "Printing is unavailable in this browser. Open the booking in a browser that supports printing.",
    "Hindi magagamit ang pag-print sa browser na ito. Buksan ang booking sa browser na may pag-print.",
  ],
};
const statuses: Record<Offer["status"], [string, string]> = {
  pending: ["Pending", "Naghihintay"],
  confirmed: ["Confirmed", "Kumpirmado"],
  reconfirm: ["New date · reconfirm", "Bagong petsa · kumpirmahin"],
  withdrawn: ["Withdrawn", "Binawi"],
  declined: ["Declined", "Tinanggihan"],
};
const exampleNames: Record<string, [string, string]> = {
  north: ["North field harvest", "Ani sa hilagang bukid"],
  riverside: ["Riverside harvest", "Ani sa tabing-ilog"],
  lower: ["Lower field harvest", "Ani sa ibabang bukid"],
  east: ["East plot harvest", "Ani sa silangang bukid"],
};

export default function Home() {
  const [fil, setFil] = useState(false),
    [sample, setSample] = useState(true),
    [role, setRole] = useState("farmer"),
    [leader, setLeader] = useState("mila");
  const [demo, setDemo] = useState<Job[]>([]),
    [live, setLive] = useState<Job[]>([]),
    [ready, setReady] = useState(false),
    [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState<Page>("board"),
    [pane, setPane] = useState<Pane>(null),
    [selected, setSelected] = useState(""),
    [sub, setSub] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [place, setPlace] = useState(""),
    [date, setDate] = useState("");
  const [showShareText, setShowShareText] = useState(false),
    guard = useRef(false),
    boardRead = useRef(0),
    postId = useRef("");
  const [slip, setSlip] = useState<{ job: Job; printedAt: Date } | null>(null);
  useEffect(() => {
    const clearSlip = () => setSlip(null);
    window.addEventListener("afterprint", clearSlip);
    return () => window.removeEventListener("afterprint", clearSlip);
  }, []);
  const t = (en: string, tl: string) => (fil ? tl : en),
    today = day(),
    farmer = role === "farmer",
    actor = farmer ? "farmer" : leader;
  useEffect(() => {
    try {
      const prefs = JSON.parse(localStorage.getItem("anicrew.prefs") || "{}");
      setFil(!!prefs.fil);
      setRole(prefs.role || "farmer");
      setLeader(prefs.leader || "mila");
      let mode = prefs.sample !== false;
      const id = new URLSearchParams(location.search).get("harvest");
      if (id) {
        mode = false;
        setSelected(id);
        setPane("detail");
        setRole("crew");
      }
      setSample(mode);
      const raw = localStorage.getItem("anicrew.examples.v1");
      setDemo(raw ? JSON.parse(raw) : sampleJobs());
    } catch {
      setDemo(sampleJobs());
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = fil ? "fil" : "en";
    try {
      localStorage.setItem(
        "anicrew.prefs",
        JSON.stringify({ fil, sample, role, leader }),
      );
      localStorage.setItem("anicrew.examples.v1", JSON.stringify(demo));
    } catch {}
  }, [ready, fil, sample, role, leader, demo]);
  async function fetchBoard() {
    const read = ++boardRead.current;
    const res = await fetch("/api/board", { cache: "no-store" });
    if (!res.ok) throw Error("offline");
    const data = (await res.json()) as { jobs: Job[] };
    // An older poll may finish after a new read or a successful booking update.
    if (read === boardRead.current) {
      setLive(data.jobs);
      setLoaded(true);
    }
    return data.jobs;
  }
  useEffect(() => {
    if (!ready || sample) return;
    let active = true;
    async function sync() {
      try {
        await fetchBoard();
        if (active) setError((v) => (v === "offline" ? "" : v));
      } catch {
        if (active) setError((v) => v === "slipOffline" ? v : "offline");
      }
    }
    void sync();
    const timer = setInterval(sync, 15000);
    window.addEventListener("focus", sync);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", sync);
    };
  }, [ready, sample]);
  const jobs = (sample ? demo.map((j) => forViewer(j, actor)) : live)
    .slice()
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time),
    );
  const visible = jobs.filter((j) => !farmer || j.owner === "mine"),
    future = visible.filter((j) => j.date >= today);
  const feature = future.find((j) => j.date > today) ?? future[0],
    job = jobs.find((j) => j.id === selected);
  const pending = visible.flatMap((j) =>
    j.offers
      .filter((o) =>
        farmer
          ? o.status === "pending"
          : o.leader === "mine" && ["pending", "reconfirm"].includes(o.status),
      )
      .map((o) => ({ j, o })),
  );
  const filtered = visible.filter(
    (j) =>
      j.barangay.toLowerCase().includes(place.toLowerCase().trim()) &&
      (!date || j.date === date),
  );
  const title = (j: Job) =>
    sample && exampleNames[j.id] ? t(...exampleNames[j.id]) : j.title;
  const dt = (v: string, style?: Intl.DateTimeFormatOptions) =>
    displayDate(v, fil, style);
  function close() {
    setNotice("");
    if (guard.current) return;
    setSlip(null);
    setPane(null);
    setSub("");
    setError("");
    setShowShareText(false);
    if (new URLSearchParams(location.search).has("harvest"))
      history.replaceState(null, "", location.pathname);
  }
  function detail(j: Job) {
    setSelected(j.id);
    setSub("");
    setError("");
    setNotice("");
    setShowShareText(false);
    setPane("detail");
  }
  function navigate(p: Page) {
    close();
    setPage(p);
    setNotice("");
    setPlace("");
    setDate("");
  }
  function switchMode(next: boolean) {
    setSample(next);
    setNotice("");
    setError("");
    setLoaded(false);
    setPane(null);
    setPage("board");
  }
  function post() {
    postId.current = crypto.randomUUID();
    setError("");
    setNotice("");
    setPane("post");
  }
  async function act(data: Input, target = job) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let id: string;
      if (data.action === "create") id = postId.current;
      else {
        if (!target) throw Error("missing");
        id = target.id;
      }
      const payload = { ...data, id, revision: target?.revision };
      if (sample) {
        if (data.action === "create") {
          const newJob = createJob(payload, actor, id);
          setDemo((old) => [...old, newJob]);
        } else {
          const orig = demo.find((j) => j.id === id);
          if (!orig) throw Error("missing");
          const updated = updateJob(orig, payload, actor);
          setDemo((old) => old.map((j) => (j.id === id ? updated : j)));
        }
      } else {
        const res = await fetch("/api/board", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const out = (await res.json()) as { job: Job; error?: string };
        if (!res.ok) {
          if (out.error === "stale" || out.error === "capacity")
            await fetchBoard();
          throw Error(out.error || "offline");
        }
        ++boardRead.current;
        setLive((old) => [out.job, ...old.filter((j) => j.id !== id)]);
      }
      setSelected(id);
      setPane("detail");
      setSub("");
      setNotice(t("Booking updated.", "Na-update ang booking."));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "offline";
      setError(messages[msg] ? msg : "offline");
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  function shareBody(j: Job) {
    const terms = [
      title(j), j.barangay, dt(j.date), clock(j.time),
      "₱" + j.pay + "/" + t("worker/day", "tao/araw"), j.meeting,
    ].join(" · ");
    const counts = [
      confirmed(j) + " " + t("confirmed", "kumpirmado"),
      openPlaces(j) + " " + t("open", "bakante"),
    ].join(" · ");
    const text = terms + "\n" + counts;
    if (sample) return t("Sample booking · ", "Halimbawang booking · ") + text;
    const url = new URL("/", location.origin);
    url.searchParams.set("harvest", j.id);
    return text + "\n" + url.href;
  }
  async function share(j: Job) {
    const body = shareBody(j);
    try {
      if (navigator.share) {
        await navigator.share({ text: body });
      } else {
        await navigator.clipboard.writeText(body);
        setNotice(
          t(
            "Copied. Paste it into Messenger.",
            "Nakopya. I-paste sa Messenger.",
          ),
        );
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setShowShareText(true);
    }
  }
  async function printSlip(j: Job) {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    setError("");
    setSlip(null);
    try {
      const current = sample
        ? j
        : (await fetchBoard()).find((item) => item.id === j.id);
      if (!current) {
        setError("missing");
        return;
      }
      // The browser must see the complete slip in the DOM when printing starts.
      flushSync(() => setSlip({ job: current, printedAt: new Date() }));
      try {
        window.print();
      } catch {
        setSlip(null);
        setError("printUnavailable");
      }
    } catch {
      setError("slipOffline");
    } finally {
      guard.current = false;
      setBusy(false);
    }
  }
  const tabNames: Record<Page, string> = {
    board: t("Overview", "Buod"),
    harvests: t("Harvests", "Mga anihan"),
    offers: t("Crew offers", "Mga alok"),
  };
  const err = error && (
    <p className="feedback err" role="alert">
      {t(...(messages[error] || messages.offline))}{" "}
      {error === "slipOffline" && job && (
        <button disabled={busy} onClick={() => printSlip(job)}>
          {t("Retry printing", "Subukang mag-print muli")}
        </button>
      )}
      {error === "offline" && (
        <button
          onClick={() => {
            void fetchBoard()
              .then(() => setError(""))
              .catch(() => setError("offline"));
          }}
        >
          {t("Retry", "Subukan muli")}
        </button>
      )}
    </p>
  );
  const alert = notice && (
    <p className="feedback" role="status">
      {notice}
    </p>
  );
  function rows(list: Job[]) {
    return list.length ? (
      list.map((j) => {
        const n = confirmed(j);
        return (
          <button className="harvestrow" key={j.id} onClick={() => detail(j)}>
            <span className="datebox">
              <small>{dt(j.date, { month: "short" }).replace(".", "")}</small>
              <strong>{Number(j.date.slice(-2))}</strong>
            </span>
            <span className="rowlabel">
              <strong>{title(j)}</strong>
              <small>
                <MapPin /> {j.barangay} <span>·</span> {clock(j.time)}
              </small>
            </span>
            <span className={"fillpill " + (n === j.need ? "full" : "")}>
              <UsersRound />
              {n}/{j.need}
            </span>
            <ChevronRight className="rowchev" />
          </button>
        );
      })
    ) : (
      <p className="empty">
        {t("No harvests match this view.", "Walang anihan sa listahang ito.")}
      </p>
    );
  }
  function offers() {
    return pending.length ? (
      pending.map(({ j, o }) => (
        <button className="offerrow" key={o.id} onClick={() => detail(j)}>
          <span className="avatar">{o.name.slice(0, 1)}</span>
          <span className="rowlabel">
            <strong>{o.name}</strong>
            <small>
              {o.count} {t("workers", "manggagawa")} · {title(j)}
            </small>
          </span>
          <ChevronRight className="rowchev" />
        </button>
      ))
    ) : (
      <p className="empty">
        {t("No offers awaiting review.", "Walang alok na naghihintay.")}
      </p>
    );
  }
  return (
    <>
      <a className="skip" href="#main">
        {t("Skip to board", "Pumunta sa talaan")}
      </a>
      <header className="topbar">
        <div className="topinner">
          <a href="/" className="brand" aria-label="AniCrew">
            <img src="/favicon.svg" alt="" />
            Ani<span>Crew</span>
          </a>
          <nav aria-label={t("Main navigation", "Pangunahing menu")}>
            {(["board", "harvests", "offers"] as Page[]).map((p, i) => {
              const Icon = [LayoutDashboard, CalendarDays, UsersRound][i];
              return (
                <button
                  key={p}
                  aria-current={page === p ? "page" : undefined}
                  onClick={() => navigate(p)}
                >
                  <Icon />
                  {tabNames[p]}
                </button>
              );
            })}
          </nav>
          <div className="toptools">
            <button
              className="lang"
              onClick={() => setFil(!fil)}
              aria-label={t("Switch to Filipino", "Switch to English")}
            >
              <Globe2 />
              {fil ? "FIL" : "EN"}
            </button>
            <button className="rolebutton" onClick={() => setPane("workspace")}>
              <span className="roleicon">
                <Leaf />
              </span>
              {farmer ? t("Farmer", "Magsasaka") : t("Crew leader", "Lider")}
              <ChevronDown />
            </button>
          </div>
        </div>
      </header>
      <main id="main">
        <div className="heading">
          <div>
            <p className="dateline">
              <Sun />
              {dt(today, { weekday: "long", month: "long", day: "numeric" })}
              <button
                className="modebadge"
                onClick={() => setPane("workspace")}
              >
                {sample
                  ? t("Sample workspace", "Halimbawang talaan")
                  : t("Live workspace", "Aktuwal na talaan")}
                <ChevronDown />
              </button>
            </p>
            <h1>
              {page === "board"
                ? t("Harvest board", "Talaan ng anihan")
                : tabNames[page]}
            </h1>
            <p className="subtitle">
              {page === "board"
                ? t(
                    "Your harvest schedules and crew bookings in one place.",
                    "Mga iskedyul ng ani at booking ng crew sa isang lugar.",
                  )
                : page === "harvests"
                  ? t(
                      "Browse harvest dates, locations, and available slots.",
                      "Tingnan ang mga petsa, lugar, at bakanteng puwesto.",
                    )
                  : t(
                      "Review the crews lining up for harvest day.",
                      "Suriin ang mga crew para sa araw ng ani.",
                    )}
            </p>
          </div>
          {farmer && (
            <button
              className="primary"
              onClick={post}
              disabled={!ready || (!sample && !loaded)}
            >
              <Plus />
              {t("Post a harvest", "Mag-post ng anihan")}
            </button>
          )}
        </div>
        {!pane && (
          <>
            {err}
            {alert}
          </>
        )}
        {page === "board" ? (
          <>
            <section
              className="hero"
              aria-label={t("Next harvest", "Susunod na anihan")}
            >
              <div className="heroinner">
                <div className="herotag">
                  <Wheat />
                  {feature
                    ? t("NEXT HARVEST", "SUSUNOD NA ANIHAN")
                    : t("HARVEST SCHEDULE", "ISKEDYUL NG ANI")}
                </div>
                <h2>
                  {feature
                    ? title(feature)
                    : t("Your next harvest", "Ang susunod na ani")}
                </h2>
                {feature ? (
                  <>
                    <p className="herometa">
                      <span>
                        <CalendarDays />
                        {dt(feature.date, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                      <span>
                        <MapPin />
                        {feature.barangay}
                      </span>
                    </p>
                    <button className="herobtn" onClick={() => detail(feature)}>
                      {t("View harvest", "Tingnan ang anihan")}
                      <ClipboardList />
                    </button>
                  </>
                ) : (
                  <p>
                    {!ready || (!sample && !loaded)
                      ? t("Loading bookings…", "Kinukuha ang mga booking…")
                      : t(
                          "Scheduled harvests will appear here.",
                          "Dito makikita ang mga nakatakdang anihan.",
                        )}
                  </p>
                )}
              </div>
            </section>
            <div className="stats">
              {[
                {
                  Icon: CalendarCheck2,
                  n: future.length,
                  label: t("Scheduled harvests", "Nakatakdang anihan"),
                  tone: "sage",
                },
                {
                  Icon: UsersRound,
                  n: future.reduce((s, j) => s + confirmed(j), 0),
                  label: t("Workers confirmed", "Kumpirmadong manggagawa"),
                  tone: "blue",
                },
                {
                  Icon: UserRoundPlus,
                  n: future.reduce((s, j) => s + openPlaces(j), 0),
                  label: t("Open worker slots", "Bakanteng puwesto"),
                  tone: "wheat",
                },
              ].map(({ Icon, n, label, tone }) => (
                <div className="stat" key={tone}>
                  <span className={"statIcon " + tone}>
                    <Icon />
                  </span>
                  <div>
                    <strong>{n}</strong>
                    <span>{label}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="columns">
              <section className="panel">
                <div className="sectionhead">
                  <div>
                    <CalendarDays />
                    <h2>{t("Harvest schedule", "Iskedyul ng ani")}</h2>
                  </div>
                  <button
                    className="textbtn"
                    onClick={() => navigate("harvests")}
                  >
                    {t("View all", "Tingnan lahat")}
                  </button>
                </div>
                {rows(future.slice(0, 4))}
              </section>
              <section className="panel">
                <div className="sectionhead">
                  <div>
                    <Inbox />
                    <h2>{t("Crew inbox", "Mga alok ng crew")}</h2>
                  </div>
                  <span className="counter">{pending.length}</span>
                </div>
                {offers()}
              </section>
            </div>
          </>
        ) : page === "harvests" ? (
          <section className="panel">
            <div className="filters">
              <SlidersHorizontal />
              <label>
                Barangay
                <input
                  value={place}
                  onChange={(e) => setPlace(e.target.value)}
                  placeholder={t("All barangays", "Lahat ng barangay")}
                />
              </label>
              <label>
                {t("Date", "Petsa")}
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              {(date || place) && (
                <button
                  onClick={() => {
                    setDate("");
                    setPlace("");
                  }}
                >
                  {t("Clear", "Alisin")}
                </button>
              )}
            </div>
            {rows(filtered)}
          </section>
        ) : (
          <section className="panel">
            <div className="sectionhead">
              <div>
                <Inbox />
                <h2>{t("Awaiting review", "Naghihintay ng tugon")}</h2>
              </div>
              <span className="counter">{pending.length}</span>
            </div>
            {offers()}
          </section>
        )}
        <footer>
          <span>
            <Wheat /> AniCrew
          </span>
          <button onClick={() => setPane("workspace")}>
            {sample
              ? t("Sample workspace", "Halimbawang workspace")
              : t("Live workspace", "Aktuwal na workspace")}
            <SlidersHorizontal />
          </button>
        </footer>
      </main>
      {pane === "workspace" && (
        <Modal title={t("Workspace", "Workspace")} onClose={close}>
          <div className="stack">
            <label>
              {t("Workspace", "Talaan")}
              <select
                aria-label={t("Workspace", "Talaan")}
                value={sample ? "sample" : "live"}
                onChange={(e) => switchMode(e.target.value === "sample")}
              >
                <option value="sample">
                  {t("Sample bookings", "Halimbawang booking")}
                </option>
                <option value="live">
                  {t("Live bookings", "Aktuwal na booking")}
                </option>
              </select>
            </label>
            <p className="muted">
              {sample
                ? t(
                    "Practice with example bookings saved in this browser.",
                    "Magsanay gamit ang halimbawang booking na naka-save sa browser na ito.",
                  )
                : t(
                    "Share these bookings with participants who can access this site.",
                    "Ibahagi ang booking sa mga kalahok na may access sa site.",
                  )}
            </p>
            <label>
              {t("Use as", "Gamitin bilang")}
              <select
                aria-label={t("Use as", "Gamitin bilang")}
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="farmer">{t("Farmer", "Magsasaka")}</option>
                <option value="crew">
                  {t("Crew leader", "Lider ng crew")}
                </option>
              </select>
            </label>
            {sample && !farmer && (
              <label>
                {t("Sample crew leader", "Halimbawang lider")}
                <select
                  aria-label={t("Sample crew leader", "Halimbawang lider")}
                  value={leader}
                  onChange={(e) => setLeader(e.target.value)}
                >
                  <option value="mila">Mila</option>
                  <option value="lina">Lina</option>
                  <option value="ben">Ben</option>
                </select>
              </label>
            )}
            <button className="primary" onClick={close}>
              {t("Done", "Tapos")}
            </button>
          </div>
        </Modal>
      )}
      {pane === "post" && (
        <Modal
          title={t("Post a harvest", "Mag-post ng anihan")}
          onClose={close}
        >
          {err}
          {sample && (
            <p className="samplehint">
              {t(
                "This post will be saved in the sample workspace.",
                "Mase-save ito sa halimbawang talaan.",
              )}{" "}
              <button
                className="textbtn"
                onClick={() => {
                  setSample(false);
                  setPane(null);
                  setLoaded(false);
                }}
              >
                {t("Use live bookings", "Gumamit ng aktuwal na booking")}
              </button>
            </p>
          )}
          <JobForm
            t={t}
            today={today}
            busy={busy}
            onSave={(v) => {
              void act({ ...v, action: "create" });
            }}
          />
        </Modal>
      )}
      {pane === "detail" && (
        <Modal
          title={job ? title(job) : t("Harvest booking", "Booking ng ani")}
          onClose={close}
        >
          {err}
          {alert}
          {!job ? (
            <p>
              {loaded || sample
                ? t("Booking unavailable.", "Hindi makita ang booking.")
                : t("Loading…", "Kinukuha…")}
            </p>
          ) : (
            <>
              <p className="detailmeta">
                <Wheat />
                {t("Rice harvest", "Anihang palay")} · {job.barangay}
              </p>
              <BookingDetails job={job} fil={fil} t={t} />
              <div className="actions">
                <button onClick={() => share(job)}>
                  <Share2 />
                  {t("Share booking", "Ibahagi")}
                </button>
                <button disabled={busy} onClick={() => printSlip(job)}>
                  <Printer />
                  {t("Print harvest slip", "I-print ang talaan ng anihan")}
                </button>
                {farmer &&
                  job.owner === "mine" &&
                  !job.offers.some((o) => o.arrived !== null) && (
                    <button
                      onClick={() => setSub(sub === "delay" ? "" : "delay")}
                    >
                      <CloudRain />
                      {t("Rain delay", "Ilipat ang petsa")}
                    </button>
                  )}
              </div>
              {showShareText && (
                <textarea
                  aria-label={t("Copy booking", "Kopyahin ang booking")}
                  readOnly
                  value={shareBody(job)}
                  onFocus={(e) => e.currentTarget.select()}
                />
              )}
              {sub === "delay" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act({
                      action: "delay",
                      date: new FormData(e.currentTarget).get("date"),
                    });
                  }}
                >
                  <label>
                    {t("New harvest date", "Bagong petsa ng anihan")}
                    <input
                      required
                      name="date"
                      type="date"
                      min={
                        job.date >= today
                          ? day(1, Date.parse(job.date + "T04:00:00Z"))
                          : today
                      }
                    />
                  </label>
                  <small>
                    {t(
                      "Each crew must confirm the new date. Previously approved crews reclaim available slots when they reconfirm.",
                      "Kailangang kumpirmahin ng crew ang bagong petsa. Makukuha muli ng aprubadong crew ang mga bakanteng puwesto.",
                    )}
                  </small>
                  <button disabled={busy}>{t("Reschedule", "Ilipat")}</button>
                </form>
              )}
              <h3>{t("Crews", "Mga crew")}</h3>
              {!job.offers.length && (
                <p className="muted">
                  {t("No crew offers yet.", "Wala pang alok.")}
                </p>
              )}
              {job.offers.map((o) => (
                <div className="crewline" key={o.id}>
                  <div>
                    <strong>{o.name}</strong>
                    <small>
                      {o.count} {t("workers", "manggagawa")} ·{" "}
                      {t(...statuses[o.status])}
                      {o.checked
                        ? " · " + t("Availability checked", "Tiniyak ng lider")
                        : ""}
                    </small>
                  </div>
                  <div className="actions">
                    {farmer &&
                      job.owner === "mine" &&
                      o.status === "pending" &&
                      job.date >= today && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() =>
                              act({ action: "decline", offerId: o.id })
                            }
                          >
                            {t("Decline", "Tanggihan")}
                          </button>
                          <button
                            className="primary"
                            disabled={
                              busy || o.count > openPlaces(job)
                            }
                            onClick={() =>
                              act({ action: "accept", offerId: o.id })
                            }
                          >
                            <Check />
                            {t("Accept", "Tanggapin")}
                          </button>
                        </>
                      )}
                    {!farmer &&
                      o.leader === "mine" &&
                      job.date >= today &&
                      o.arrived === null &&
                      ["pending", "reconfirm", "confirmed"].includes(
                        o.status,
                      ) && (
                        <>
                          {(o.status === "reconfirm" ||
                            (o.status === "confirmed" && !o.checked)) && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                act({ action: "reconfirm", offerId: o.id })
                              }
                            >
                              {t("Reconfirm", "Kumpirmahin muli")}
                            </button>
                          )}
                          <button
                            disabled={busy}
                            onClick={() =>
                              act({ action: "withdraw", offerId: o.id })
                            }
                          >
                            {t("Withdraw", "Bawiin")}
                          </button>
                        </>
                      )}
                  </div>
                </div>
              ))}
              {!farmer &&
                job.owner !== "mine" &&
                job.date >= today &&
                openPlaces(job) > 0 &&
                !job.offers.some(
                  (o) =>
                    o.leader === "mine" &&
                    ["pending", "confirmed", "reconfirm"].includes(o.status),
                ) && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      void act({
                        action: "offer",
                        name: f.get("name"),
                        count: Number(f.get("count")),
                      });
                    }}
                  >
                    <div className="formgrid">
                      <label>
                        {t("Crew name", "Pangalan ng crew")}
                        <input name="name" required maxLength={100} />
                      </label>
                      <label>
                        {t("Available workers", "Bakanteng manggagawa")}
                        <input
                          name="count"
                          required
                          type="number"
                          min="1"
                          max={openPlaces(job)}
                        />
                      </label>
                    </div>
                    <button className="primary" disabled={busy}>
                      {t("Offer crew", "Mag-alok ng crew")}
                    </button>
                  </form>
                )}
              {job.date <= today &&
                job.offers.some(
                  (o) =>
                    o.status === "confirmed" &&
                    ((farmer && job.owner === "mine") ||
                      (!farmer && o.leader === "mine")),
                ) && (
                  <>
                    <h3>{t("Harvest-day attendance", "Dumating sa anihan")}</h3>
                    <Attendance
                      j={{
                        ...job,
                        offers: job.offers.filter(
                          (o) =>
                            (farmer && job.owner === "mine") ||
                            o.leader === "mine",
                        ),
                      }}
                      t={t}
                      busy={busy}
                      save={(id, n) => {
                        void act({
                          action: "attendance",
                          offerId: id,
                          arrived: n,
                        });
                      }}
                    />
                  </>
                )}
            </>
          )}
        </Modal>
      )}
      {slip && pane === "detail" && selected === slip.job.id && createPortal(
        <HarvestSlip {...slip} title={title(slip.job)} sample={sample} fil={fil} t={t} />,
        document.body,
      )}
    </>
  );
}
