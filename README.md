# AniCrew

I built AniCrew to help farmers answer **“Kumpleto na ba ang tao ko?”** before harvest day. Do I have enough people for the harvest?

Farmers post the work, meeting point, and daily pay. Crew leaders offer the workers they can bring. Both can see how many places are filled, how many are still open, and who arrived on harvest day. The board works in English and Filipino.

[Run locally](#run-locally) · [Try a sample booking](#try-a-sample-booking) · [Private demo (access required)](https://anicrew-harvest-board.considerateaccordion5.chatgpt.site)

![AniCrew’s sample harvest board in Balindog, showing four scheduled harvests, 18 confirmed workers, five open places, and two crew offers.](docs/images/harvest-board.png)

## Try a sample booking

Mang Lito needs **8 workers** for the North field harvest. Lina’s crew has **5 confirmed**. Mila has offered **3 more**, so **3 places are still open** until Mang Lito accepts.

1. Open **North field harvest** in the sample workspace. Choose **Accept** beside Mila’s offer. The booking now shows **8 confirmed · 0 open**.
2. Choose **Print harvest slip** to print or save a PDF. It lists the date, meeting point, duties, daily pay, and both confirmed crews. The booking reference and revision let you match a paper copy to the current agreement.
3. Switch to **Crew leader**, select **Mila**, and withdraw her crew from the same booking. The board returns to **5 confirmed · 3 open**.

<details>
<summary>See the North field booking on a phone</summary>

<img src="docs/images/north-field-booking.png" width="320" alt="North field booking before Mila’s offer is accepted. Eight workers are needed, five are confirmed, and three places are open.">

</details>

## When plans change

- **A crew withdraws.** Its confirmed places reopen immediately. Several crews can fill the same harvest.
- **Rain moves the date.** Confirmations are released. Previously approved crews can reconfirm if space remains. A pending offer still needs the farmer’s approval.
- **Harvest day arrives.** The farmer or responsible crew leader records each crew’s arrivals. A blank entry means attendance is still unknown. An entry of **0** means nobody from that crew came.

Farmers and crews can share the booking through their phone’s share menu or clipboard. The message includes the confirmed and open counts. Live slips refresh the saved terms before printing.

## Run locally

From the repository root, use **Node.js 22.13 or newer** and npm to start the sample workspace. Its bookings stay in your browser.

```powershell
npm ci
npm run dev -- --port 5187
```

Open the local address printed by the server.

<details>
<summary>Set up the shared live board locally</summary>

Stop the sample server first if you’re using the same port. Build the app and apply the migration once per new local database.

```powershell
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_polite_phantom_reporter.sql
npm start -- --port 5187
```

Select **Live bookings** in the workspace menu. Use two separate browser profiles to try a farmer and a crew leader. The local live board stores bookings in Cloudflare D1 on your machine. On the hosted site, signed-in participants use their account and anonymous participants use a browser device cookie.

</details>

Run the booking tests to check capacity, stale approvals, withdrawals, rain delays, permissions, and attendance.

```powershell
node --experimental-strip-types --test tests/harvest.test.mjs
```

## Field pilot

My next priority is letting a farmer who shares a phone authorize a coordinator to post on their behalf. Each farmer would have a separate profile, and each booking would identify the farmer and the person who posted it. Invite-only accounts, optional groups, and a dark-mode board are also planned.

The pilot will check the current daily-pay assumption with one farmer and two crew leaders in one barangay. [Booking rules and workflow diagrams](docs/booking-workflow.md)
