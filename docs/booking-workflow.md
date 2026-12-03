# Harvest booking workflow

The first diagram describes the planned coordinator pilot. The next two show how crew offers, confirmations, and rain delays work in AniCrew today.

## 1. Identify the farmer (planned)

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

## 2. Fill the booking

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

## 3. Handle changes and record arrivals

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

## Booking rules

The first two scenarios describe the planned coordinator permissions. The remaining scenarios apply to current bookings.

| Given | Required outcome | Mistake to prevent |
| --- | --- | --- |
| Ana coordinates five farms | Check current permission for the selected farmer on every write. Record both the farmer and the operator. | Treating membership in a group as permission to manage every farm. |
| A farmer has no phone | Let an authorized coordinator manage the booking and print the date, meeting point, crew, agreed pay, and reference. | Requiring that farmer to have a phone, email, or shared password. |
| Two crews each offer three people for the last three places | Accept at most one. Refresh the other request against the saved booking. | Counting pending offers or confirming both from stale screens. |
| A confirmed crew of three withdraws from a full eight-person booking | Show **5 confirmed · 3 open**. Withdrawing a pending offer changes neither count. | Reopening more places than the crew held. |
| Rain moves the date | Release confirmations. Recheck capacity on reconfirmation. A previously approved crew can reclaim available places. A previously pending offer still needs approval. | Carrying old confirmations forward automatically. |
| A connection drops after someone taps **Accept** | Show the outcome as unknown until the saved booking is reloaded. Check the result before retrying. | Reporting success before a save or counting the same crew twice. |
| Five of Lina’s workers and two of Mila’s arrive | Show **8 needed · 8 confirmed · 7 arrived**. Record zero explicitly for a crew that did not attend. | Confusing a missing attendance entry with zero, or replacing confirmed counts with arrivals. |

[Back to AniCrew](../README.md)
