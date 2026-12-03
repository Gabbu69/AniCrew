# AniCrew

**AniCrew helps farmers answer one question before harvest day: “Kumpleto na ba ang tao ko?”**

Mang Lito needs eight workers to harvest his rice. Lina confirms five. Mila offers three more. Until Mang Lito accepts Mila’s offer, he still has **three open places**. On harvest day, he can record how many people actually arrived.

<img src="docs/images/north-field-booking.png" width="295" alt="North field harvest on a phone. Eight workers are needed, Lina’s five are confirmed, and Mila’s offer of three awaits a decision.">

*Working app · North field sample booking · English, light mode. All names and booking terms in this example are sample data.*

MovSikel gives passengers a fare estimate before they confirm a request and lets a nearby driver accept it. AniCrew adapts that idea to a different agreement: the work, date, crew size, and pay per worker. [MovSikel Passenger on Google Play](https://play.google.com/store/apps/details?id=com.movsikel.passenger)

## Working today

- **Farmers** post the date, barangay, meeting point, duties, headcount, and daily pay. Several crews can fill one harvest.
- **Crew leaders** browse by barangay and date, offer a headcount, reconfirm after rain, or withdraw. Farmers and responsible crew leaders can record arrivals on harvest day.
- **Participants** can use English or Filipino, share a booking through their device’s share menu or clipboard, and see updated counts on the live board. Sample bookings stay in the browser. Live bookings use a shared database.

With access to the [private demo](https://anicrew-harvest-board.considerateaccordion5.chatgpt.site), open **North field harvest** in the sample workspace and accept Mila’s offer. The confirmed count moves from **5/8** to **8/8**. Switch to Mila under **Crew leader** and withdraw to see exactly three places reopen.

## Planned pilot workflow

The three charts follow one booking from posting to attendance. Invite-only username accounts, individual farmer profiles, optional groups, coordinator permissions, a dark-mode live board, and printable slips are **planned**. The current app already handles the crew-booking decisions in the second and third charts.

### 1. Identify the farmer

A farmer with no phone can authorize a coordinator in person. If Ana helps five farmers, each keeps a separate profile. For Mang Lito’s booking, the screen should say **Farmer: Mang Lito · Posted by: Ana**. The pilot owner can help Mang Lito revoke that permission.

```mermaid
---
config:
  flowchart:
    nodeSpacing: 16
    rankSpacing: 32
    padding: 6
---
flowchart TD
    SIGNIN["Invited user signs in"] --> WHO["Choose farmer"]
    WHO -->|Own farm| POST["Post harvest"]
    WHO -->|Another farm| CHECK{"Authorized?"}
    CHECK -->|Yes| ACT["Show farmer<br/>and coordinator"]
    ACT --> POST
    CHECK -->|No| STOP["Stop and<br/>request consent"]
```

### 2. Fill the booking

Each offer belongs to one crew. While an offer is pending, other crews can still offer workers. A confirmation becomes visible after the server saves it.

```mermaid
---
config:
  flowchart:
    nodeSpacing: 16
    rankSpacing: 32
    padding: 6
---
flowchart TD
    OFFER["Crew offers workers"] --> REVIEW{"Accept?"}
    REVIEW -->|No| OPEN["Keep slots open"]
    REVIEW -->|Yes| FIT{"Fits now?"}
    FIT -->|No| OPEN
    FIT -->|Yes| SAVE["Save count"]
    OPEN -->|New offer| OFFER
    SAVE -->|More needed| OFFER
    SAVE -->|All filled| FULL["Crew complete"]
```

### 3. Handle changes and record arrivals

A booking can change while partially filled or full. A paper slip gives a farmer who uses someone else’s phone a copy of the current terms. Reissue it if the date or crew changes.

```mermaid
---
config:
  flowchart:
    nodeSpacing: 16
    rankSpacing: 32
    padding: 6
---
flowchart TD
    DATE["Rain delay"] --> RELEASE["Set new date<br/>and release slots"]
    RELEASE --> CHECK{"Crew reconfirms<br/>and fits?"}
    CHECK -->|No| OPEN["Keep slots open"]
    CHECK -->|Yes| PRIOR{"Approved before?"}
    PRIOR -->|Yes| RESTORE["Confirm crew"]
    PRIOR -->|No| PENDING["Review offer"]
```

| When | Next step |
| --- | --- |
| A confirmed crew withdraws | Reopen the places it held and return to crew offers. |
| A farmer requests a paper copy | Print the current terms and booking reference. |
| Harvest day arrives | Record each confirmed crew’s arrivals. Show needed, confirmed, and arrived together. |

## Booking rules for contributors and coding agents

| Given | Required outcome | Mistake to prevent |
| --- | --- | --- |
| Ana coordinates five farms | Check current permission for the selected farmer on every write. Record both the farmer and the operator. | Treating membership in a group as permission to manage every farm. |
| A farmer has no phone | Let an authorized coordinator manage the booking and print the date, meeting point, crew, agreed pay, and reference. | Requiring that farmer to have a phone, email, or shared password. |
| Two crews each offer three people for the last three places | Accept at most one. Refresh the other request against the saved booking. | Counting pending offers or confirming both from stale screens. |
| A confirmed crew of three withdraws from a full eight-person booking | Show **5 confirmed · 3 open**. Withdrawing a pending offer changes neither count. | Reopening more places than the crew held. |
| Rain moves the date | Release confirmations. Recheck capacity on reconfirmation. A previously approved crew can reclaim available places. A previously pending offer still needs approval. | Carrying old confirmations forward automatically. |
| A connection drops after someone taps **Accept** | Show the outcome as unknown until the saved booking is reloaded. Check the result before retrying. | Reporting success before a save or counting the same crew twice. |
| Five of Lina’s workers and two of Mila’s arrive | Show **8 needed · 8 confirmed · 7 arrived**. Record zero explicitly for a crew that did not attend. | Confusing a missing attendance entry with zero, or replacing confirmed counts with arrivals. |

## Local setup and tests

These commands run from the **application source checkout**. The public GitHub project page contains the documentation and sample screenshot.

<details>
<summary>Run the app with Node.js 22.13 or newer and npm</summary>

```powershell
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_polite_phantom_reporter.sql
npm run dev -- --port 5187
```

Apply the migration once per new local database. Open the address printed by the server. Use separate browser profiles to try live bookings as two participants. Hosted signed-in users use their Site identity. An anonymous participant’s bookings depend on that browser’s device cookie.

</details>

Run the booking tests with:

```powershell
node --experimental-strip-types --test tests/harvest.test.mjs
```

The suite checks capacity and stale approvals, withdrawals, reconfirmation after rain, ownership, and attendance. For the field pilot, ask one farmer and two crew leaders in one barangay to confirm the actual work and pay basis. Payment per worker per day is still a pilot assumption.
