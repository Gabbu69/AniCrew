import { arrived, confirmed, openPlaces, type Job } from "@/lib/harvest";
import { clock, displayDate, type T } from "./ui";

type BookingDetailsProps = { job: Job; fil: boolean; t: T };

export function BookingDetails({ job, fil, t }: BookingDetailsProps) {
  const date = displayDate(job.date, fil, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const pay = job.pay.toLocaleString(fil ? "fil-PH" : "en-PH");
  const hasAttendance = job.offers.some((offer) => offer.arrived != null);
  return (
    <>
      <div className="numbers">
        {[
          [job.need, t("Needed", "Kailangan")],
          [confirmed(job), t("Confirmed", "Kumpirmado")],
          [openPlaces(job), t("Open", "Bakante")],
          [hasAttendance ? arrived(job) : "—", t("Arrived", "Dumating")],
        ].map(([value, label]) => (
          <div key={label}>
            <b>{value}</b>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <dl>
        {[
          [t("Date & time", "Petsa at oras"), date + " · " + clock(job.time)],
          [t("Meeting point", "Tagpuan"), job.meeting],
          [
            t("Pay per worker", "Sahod bawat tao"),
            "₱" + pay + " / " + t("day · paid directly", "araw · direktang bayad"),
          ],
          [t("Duties", "Gawain"), job.duties],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function HarvestSlip({
  job, title, sample, printedAt, fil, t,
}: BookingDetailsProps & { title: string; sample: boolean; printedAt: Date }) {
  const crews = job.offers.filter((offer) => offer.status === "confirmed");
  const timestamp = new Intl.DateTimeFormat(fil ? "fil-PH" : "en-PH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Manila",
  }).format(printedAt);
  return (
    <article className="harvest-slip" lang={fil ? "fil" : "en"}>
      <header>
        <p><strong>AniCrew</strong> · {t("Harvest slip", "Talaan ng anihan")}</p>
        {sample && <strong>{t("Sample booking", "Halimbawang booking")}</strong>}
        <h1>{title}</h1>
        <p>Barangay {job.barangay}</p>
      </header>
      <BookingDetails job={job} fil={fil} t={t} />
      <h2>{t("Confirmed crews", "Mga kumpirmadong crew")}</h2>
      {crews.length ? (
        <ul>
          {crews.map((crew) => (
            <li key={crew.id}>
              {crew.name} · {crew.count} {t(crew.count === 1 ? "worker" : "workers", "manggagawa")}
            </li>
          ))}
        </ul>
      ) : (
        <p>{t("No crews confirmed yet.", "Wala pang kumpirmadong crew.")}</p>
      )}
      <dl className="slip-reference">
        <div>
          <dt>{t("Booking reference", "Sanggunian ng booking")}</dt>
          <dd>{job.id}</dd>
        </div>
        <div>
          <dt>{t("Revision", "Bersyon")}</dt>
          <dd>{job.revision}</dd>
        </div>
        <div>
          <dt>{t("Printed (Philippine time)", "Inilimbag (oras sa Pilipinas)")}</dt>
          <dd>{timestamp}</dd>
        </div>
      </dl>
    </article>
  );
}
