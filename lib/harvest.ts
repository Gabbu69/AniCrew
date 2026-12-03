export type Status =
  "pending" | "confirmed" | "reconfirm" | "withdrawn" | "declined";
export type Offer = {
  id: string;
  leader: string;
  name: string;
  count: number;
  status: Status;
  arrived: number | null;
  checked: boolean;
  approvedBeforeDelay?: boolean;
};
export type Job = {
  id: string;
  owner: string;
  revision: number;
  title: string;
  barangay: string;
  meeting: string;
  date: string;
  time: string;
  need: number;
  pay: number;
  duties: string;
  offers: Offer[];
};
export type Input = Record<string, unknown>;
export class BookingError extends Error {}
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new BookingError(message);
}
function str(value: unknown, max = 100) {
  check(
    typeof value === "string" &&
      value.trim().length > 0 &&
      value.trim().length <= max,
    "invalid",
  );
  return value.trim();
}
function num(value: unknown, min: number, max: number) {
  check(
    typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value >= min &&
      value <= max,
    "invalid",
  );
  return value;
}
export function day(offset = 0, now = Date.now()) {
  return new Date(now + (8 + 24 * offset) * 3600000).toISOString().slice(0, 10);
}
function date(value: unknown, today: string) {
  const d = str(value, 10);
  check(
    /^\d{4}-\d\d-\d\d$/.test(d) &&
      Number.isFinite(Date.parse(d)) &&
      new Date(d).toISOString().slice(0, 10) === d &&
      d >= today,
    "date",
  );
  return d;
}
export const confirmed = (j: Job) =>
  j.offers.reduce(
    (sum, o) => sum + (o.status === "confirmed" ? o.count : 0),
    0,
  );
export const arrived = (j: Job) =>
  j.offers.reduce((sum, o) => sum + (o.arrived ?? 0), 0);
export const openPlaces = (j: Job) => j.need - confirmed(j);
export function createJob(
  v: Input,
  actor: string,
  id: string,
  today = day(),
): Job {
  const time = str(v.time, 5);
  check(/^([01]\d|2[0-3]):[0-5]\d$/.test(time), "invalid");
  return {
    id,
    owner: actor,
    revision: 1,
    title: str(v.title),
    barangay: str(v.barangay),
    meeting: str(v.meeting, 200),
    date: date(v.date, today),
    time,
    need: num(v.need, 1, 500),
    pay: num(v.pay, 1, 100000),
    duties: str(v.duties, 500),
    offers: [],
  };
}
export function updateJob(
  original: Job,
  v: Input,
  actor: string,
  today = day(),
): Job {
  check(v.revision === original.revision, "stale");
  const j = structuredClone(original),
    farmer = actor === j.owner;
  const offer = j.offers.find((o) => o.id === v.offerId);
  const hasAttendance = j.offers.some((o) => o.arrived !== null);
  if (v.action === "attendance") {
    check(
      offer?.status === "confirmed" && (farmer || offer.leader === actor),
      "permission",
    );
    check(j.date <= today, "early");
    offer.arrived = num(v.arrived, 0, offer.count);
  } else {
    check(
      !hasAttendance && (v.action === "delay" || j.date >= today),
      "closed",
    );
    if (v.action === "delay") {
      check(farmer, "permission");
      const d = date(v.date, today);
      check(d > j.date, "later");
      j.date = d;
      for (const o of j.offers) {
        if (o.status === "confirmed" || o.status === "pending") {
          o.approvedBeforeDelay = o.status === "confirmed";
          o.status = "reconfirm";
          o.checked = false;
        }
      }
    } else if (v.action === "offer") {
      check(!farmer, "self");
      check(
        !j.offers.some(
          (o) =>
            o.leader === actor &&
            ["confirmed", "pending", "reconfirm"].includes(o.status),
        ),
        "duplicate",
      );
      const count = num(v.count, 1, j.need);
      check(count <= openPlaces(j), "capacity");
      j.offers.push({
        id: crypto.randomUUID(),
        leader: actor,
        name: str(v.name),
        count,
        status: "pending",
        arrived: null,
        checked: false,
      });
    } else {
      check(offer, "missing");
      switch (v.action) {
        case "accept":
        case "decline":
          check(farmer && offer.status === "pending", "permission");
          if (v.action === "accept") {
            check(offer.count <= openPlaces(j), "capacity");
            offer.status = "confirmed";
          } else offer.status = "declined";
          break;
        case "withdraw":
          check(
            offer.leader === actor &&
              ["confirmed", "pending", "reconfirm"].includes(offer.status),
            "permission",
          );
          offer.status = "withdrawn";
          break;
        case "reconfirm":
          check(
            offer.leader === actor &&
              ["confirmed", "reconfirm"].includes(offer.status),
            "permission",
          );
          if (offer.status === "reconfirm") {
            check(offer.count <= openPlaces(j), "capacity");
            offer.status = offer.approvedBeforeDelay ? "confirmed" : "pending";
            delete offer.approvedBeforeDelay;
          }
          offer.checked = true;
          break;
        default:
          throw new BookingError("invalid");
      }
    }
  }
  j.revision++;
  return j;
}
export function forViewer(j: Job, actor: string): Job {
  return {
    ...j,
    owner: j.owner === actor ? "mine" : "other",
    offers: j.offers
      .filter(
        (o) =>
          j.owner === actor || o.leader === actor || o.status === "confirmed",
      )
      .map((o) => ({ ...o, leader: o.leader === actor ? "mine" : "other" })),
  };
}
