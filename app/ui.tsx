"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { Job } from "@/lib/harvest";
export type T = (en: string, fil: string) => string;
export function displayDate(
  date: string,
  fil: boolean,
  style: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" },
) {
  return new Intl.DateTimeFormat(fil ? "fil-PH" : "en-PH", {
    ...style,
    timeZone: "Asia/Manila",
  }).format(new Date(date + "T12:00:00+08:00"));
}
export function clock(time: string) {
  const [h, m] = time.split(":");
  return (
    (Number(h) % 12 || 12) + ":" + m + " " + (Number(h) < 12 ? "AM" : "PM")
  );
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="dialogframe">
        <header>
          <h2 id="dialog-title">{title}</h2>
          <button
            className="iconbtn"
            onClick={onClose}
            aria-label="Close / Isara"
          >
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
export function JobForm({
  t,
  today,
  busy,
  onSave,
}: {
  t: T;
  today: string;
  busy: boolean;
  onSave: (data: Record<string, unknown>) => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget));
        onSave({ ...f, need: Number(f.need), pay: Number(f.pay) });
      }}
    >
      <label>
        {t("Harvest name", "Pangalan ng anihan")}
        <input
          name="title"
          required
          maxLength={100}
          placeholder={t(
            "e.g. North field harvest",
            "Hal. Ani sa hilagang bukid",
          )}
        />
      </label>
      <div className="formgrid">
        <label>
          {t("Crop", "Pananim")}
          <input readOnly value={t("Rice (palay)", "Palay")} />
        </label>
        <label>
          Barangay
          <input name="barangay" required maxLength={100} />
        </label>
      </div>
      <label>
        {t("Meeting point", "Tagpuan")}
        <input name="meeting" required maxLength={200} />
      </label>
      <div className="formgrid">
        <label>
          {t("Harvest date", "Petsa ng ani")}
          <input name="date" type="date" min={today} required />
        </label>
        <label>
          {t("Start time", "Oras ng simula")}
          <input name="time" type="time" defaultValue="06:00" required />
        </label>
        <label>
          {t("Workers needed", "Kailangang manggagawa")}
          <input type="number" min="1" max="500" name="need" required />
        </label>
        <label>
          {t("Daily pay per worker (₱)", "Arawang sahod bawat tao (₱)")}
          <input type="number" min="1" max="100000" name="pay" required />
        </label>
      </div>
      <label>
        {t("Work to be done", "Gawaing bukid")}
        <textarea name="duties" required maxLength={500} />
      </label>
      <button className="primary" disabled={busy}>
        {t("Post harvest", "I-post ang anihan")}
      </button>
    </form>
  );
}
export function Attendance({
  j,
  t,
  busy,
  save,
}: {
  j: Job;
  t: T;
  busy: boolean;
  save: (id: string, n: number) => void;
}) {
  return (
    <div>
      {j.offers
        .filter((o) => o.status === "confirmed")
        .map((o) => (
          <form
            key={o.id}
            className="smallform"
            onSubmit={(e) => {
              e.preventDefault();
              save(o.id, Number(new FormData(e.currentTarget).get("arrived")));
            }}
          >
            <label>
              {o.name} · {o.count} {t("confirmed", "kumpirmado")}
              <input
                key={o.arrived}
                type="number"
                name="arrived"
                aria-label={t("Workers who arrived", "Dumating na manggagawa")}
                min="0"
                max={o.count}
                required
                defaultValue={o.arrived ?? ""}
              />
            </label>
            <button disabled={busy}>
              {t("Save attendance", "Itala ang dumating")}
            </button>
          </form>
        ))}
    </div>
  );
}
