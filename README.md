# AniCrew

AniCrew is a bilingual rice-harvest booking board for farmers and crew leaders. The sample workspace runs in one browser. The live workspace uses a shared D1 database. Pay is recorded as Philippine pesos per worker per day and settled directly.

## Try the app

Open the workspace selector next to the date. Choose **Live bookings** to post a real job. Use the role menu to switch between farmer and crew leader. On a private hosted Site, invitees need access from the site owner. Live bookings on the same Site are visible to its participants. Keep meeting instructions suitable for that audience.

For a practice run, open North field harvest in the sample workspace and accept Mila’s three-person offer. Five previously confirmed workers plus three fill eight slots. Use the role menu to act as Mila and withdraw. Try a rain delay as the farmer and reconfirm as a crew leader. East plot harvest is scheduled on the day the sample was first opened and can be used to practice attendance.

## Run locally

Requires Node 22.13 or newer and npm. From this directory:

```powershell
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_polite_phantom_reporter.sql
npm run dev -- --port 5187
```

Apply the migration once per new local database. Open the address printed by the server. Use two separate browser profiles to test separate live participants. Signed-in hosted accounts use their Site identity. Anonymous sessions use an HTTP-only device cookie. Clearing the browser’s cookies loses control of bookings made with that device identity.

## Validate

Run `node --experimental-strip-types --test tests/harvest.test.mjs` on Node 22.13 or newer. The tests exercise booking capacity, stale writes, ownership, withdrawals, rescheduling, and attendance.

## Field pilot

Choose one barangay and one crop. Ask one farmer and two crew leaders to agree on the date, start time, meeting point, duties, headcounts, and pay basis. Run the first booking in their usual Messenger conversation, then compare it with the app form. Validate how changes and attendance were communicated. The current per-worker daily rate is an assumption to check with those participants.