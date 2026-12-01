import { env } from "cloudflare:workers";
import {
  BookingError,
  createJob,
  updateJob,
  forViewer,
  type Job,
} from "@/lib/harvest";

export const dynamic = "force-dynamic";
function identity(req: Request) {
  const siteId = req.headers.get("oai-authenticated-user-id");
  if (siteId && req.headers.get("oai-authenticated-user-email"))
    return { actor: "account/" + siteId, cookie: "" };
  const value = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)ani_device=([a-f0-9-]{36})\b/)?.[1];
  if (value) return { actor: "device/" + value, cookie: "" };
  const id = crypto.randomUUID(),
    secure = new URL(req.url).protocol === "https:" ? "; Secure" : "";
  return {
    actor: "device/" + id,
    cookie:
      "ani_device=" +
      id +
      "; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000" +
      secure,
  };
}
function response(data: unknown, status: number, cookie: string) {
  const h = new Headers({ "Cache-Control": "no-store" });
  if (cookie) h.set("Set-Cookie", cookie);
  return Response.json(data, { status, headers: h });
}
export async function GET(req: Request) {
  const { actor, cookie } = identity(req);
  const db = env.DB;
  if (!db) return response({ error: "offline" }, 503, cookie);
  const rows = await db
    .prepare("SELECT booking FROM harvests ORDER BY rowid DESC")
    .all<{ booking: string }>();
  return response(
    { jobs: rows.results.map((r) => forViewer(JSON.parse(r.booking), actor)) },
    200,
    cookie,
  );
}
export async function POST(req: Request) {
  const { actor, cookie } = identity(req);
  const origin = req.headers.get("origin");
  if (origin && new URL(req.url).origin !== origin)
    return response({ error: "permission" }, 403, cookie);
  const db = env.DB;
  if (!db) return response({ error: "offline" }, 503, cookie);
  try {
    const v = (await req.json()) as Record<string, unknown>;
    if (
      !v ||
      typeof v !== "object" ||
      typeof v.id !== "string" ||
      !/^[a-f\d-]{36}$/.test(v.id)
    )
      throw new BookingError("invalid");
    const row = await db
      .prepare("SELECT booking FROM harvests WHERE id=?")
      .bind(v.id)
      .first<{ booking: string }>();
    let job: Job;
    if (v.action === "create") {
      if (row) {
        job = JSON.parse(row.booking);
        if (job.owner !== actor) throw new BookingError("stale");
      } else {
        job = createJob(v, actor, v.id);
        await db
          .prepare("INSERT INTO harvests(id,revision,booking) VALUES(?,?,?)")
          .bind(job.id, job.revision, JSON.stringify(job))
          .run();
      }
    } else {
      if (!row) throw new BookingError("missing");
      job = updateJob(JSON.parse(row.booking), v, actor);
      const result = await db
        .prepare(
          "UPDATE harvests SET revision=?,booking=? WHERE id=? AND revision=?",
        )
        .bind(job.revision, JSON.stringify(job), job.id, job.revision - 1)
        .run();
      if (!result.meta.changes) throw new BookingError("stale");
    }
    return response({ job: forViewer(job, actor) }, 200, cookie);
  } catch (e) {
    if (e instanceof BookingError || e instanceof SyntaxError) {
      const error = e instanceof BookingError ? e.message : "invalid";
      return response(
        { error },
        error === "permission"
          ? 403
          : error === "missing"
            ? 404
            : error === "stale" || error === "capacity"
              ? 409
              : 400,
        cookie,
      );
    }
    throw e;
  }
}
