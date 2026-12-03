import test from "node:test";
import assert from "node:assert/strict";
import {
  createJob,
  updateJob,
  confirmed,
  openPlaces,
  arrived,
  forViewer,
} from "../lib/harvest.ts";

const today = "2026-12-01";
function booking() {
  let job = createJob(
    {
      title: "Rice harvest",
      barangay: "Balindog",
      meeting: "Hall",
      date: today,
      time: "06:00",
      pay: 550,
      need: 8,
      duties: "Cut and bundle rice.",
    },
    "farmer",
    "job",
    today,
  );
  function change(actor, action, data = {}, asOf = today) {
    job = updateJob(
      job,
      { revision: job.revision, action, ...data },
      actor,
      asOf,
    );
    return job;
  }
  function offer(actor, count) {
    change(actor, "offer", { name: actor, count });
    return job.offers.at(-1).id;
  }
  return {
    get job() {
      return job;
    },
    change,
    offer,
  };
}
test("two crews fill eight places; excess and stale acceptances do not overbook", () => {
  const b = booking(),
    a = b.offer("A", 5),
    c = b.offer("C", 3),
    d = b.offer("D", 4),
    rev = b.job.revision;
  assert.equal(openPlaces(b.job), 8);
  b.change("farmer", "accept", { offerId: a });
  assert.equal(openPlaces(forViewer(b.job, "C")), 3);
  assert.throws(
    () => b.change("farmer", "accept", { offerId: c, revision: rev }),
    /stale/,
  );
  assert.throws(() => b.change("farmer", "accept", { offerId: d }), /capacity/);
  b.change("farmer", "accept", { offerId: c });
  assert.equal(confirmed(b.job), 8);
  assert.equal(openPlaces(b.job), 0);
  b.change("C", "withdraw", { offerId: c });
  assert.equal(openPlaces(b.job), 3);
});
test("a new date releases slots and differentiates approved and pending offers", () => {
  const b = booking(),
    a = b.offer("A", 5),
    c = b.offer("C", 3);
  b.change("farmer", "accept", { offerId: a });
  b.change("farmer", "delay", { date: "2026-12-03" });
  assert.equal(confirmed(b.job), 0);
  assert.equal(openPlaces(b.job), 8);
  b.change("A", "reconfirm", { offerId: a });
  assert.equal(confirmed(b.job), 5);
  b.change("C", "reconfirm", { offerId: c });
  assert.equal(b.job.offers[1].status, "pending");
  b.change("farmer", "accept", { offerId: c });
  assert.equal(confirmed(b.job), 8);
});
test("attendance is recorded by farmer or responsible leader on harvest day", () => {
  const b = booking(),
    a = b.offer("A", 5),
    c = b.offer("C", 3);
  b.change("farmer", "accept", { offerId: a });
  b.change("farmer", "accept", { offerId: c });
  assert.throws(
    () => b.change("C", "attendance", { offerId: a, arrived: 4 }),
    /permission/,
  );
  assert.throws(
    () => b.change("A", "attendance", { offerId: a, arrived: 4 }, "2026-11-30"),
    /early/,
  );
  assert.throws(
    () => b.change("A", "attendance", { offerId: a, arrived: 6 }),
    /invalid/,
  );
  b.change("A", "attendance", { offerId: a, arrived: 4 });
  b.change("farmer", "attendance", { offerId: c, arrived: 0 });
  assert.deepEqual(
    [b.job.need, confirmed(b.job), arrived(forViewer(b.job, "C"))],
    [8, 8, 4],
  );
  assert.throws(
    () => b.change("farmer", "delay", { date: "2026-12-03" }),
    /closed/,
  );
});
test("role changes cannot grant ownership or allow self-booking", () => {
  const b = booking(),
    a = b.offer("A", 2);
  assert.throws(() => b.change("A", "accept", { offerId: a }), /permission/);
  assert.throws(() => b.change("B", "withdraw", { offerId: a }), /permission/);
  assert.throws(() => b.offer("farmer", 1), /self/);
  assert.throws(() => b.offer("A", 1), /duplicate/);
  assert.equal(forViewer(b.job, "B").offers.length, 0);
});
