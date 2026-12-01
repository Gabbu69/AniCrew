import { day, type Job, type Offer } from "./harvest";
function crew(
  id: string,
  leader: string,
  name: string,
  count: number,
  status: Offer["status"],
): Offer {
  return { id, leader, name, count, status, checked: false, arrived: null };
}
export function sampleJobs(): Job[] {
  const base = {
    owner: "farmer",
    revision: 1,
    barangay: "Balindog",
    time: "06:00",
    pay: 550,
    duties: "Pag-ani at pagbibigkis ng palay.",
    meeting: "Barangay hall, Balindog",
  };
  return [
    {
      ...base,
      id: "north",
      title: "North field harvest",
      date: day(2),
      need: 8,
      offers: [
        crew("a", "lina", "Lina’s crew", 5, "confirmed"),
        crew("b", "mila", "Mila’s crew", 3, "pending"),
      ],
    },
    {
      ...base,
      id: "riverside",
      title: "Riverside harvest",
      date: day(5),
      time: "06:30",
      need: 6,
      offers: [
        crew("c", "mila", "Mila’s crew", 4, "confirmed"),
        crew("d", "ben", "Ben’s crew", 2, "pending"),
      ],
    },
    {
      ...base,
      id: "lower",
      title: "Lower field harvest",
      date: day(8),
      need: 4,
      offers: [crew("e", "ben", "Ben’s crew", 4, "confirmed")],
    },
    {
      ...base,
      id: "east",
      title: "East plot harvest",
      date: day(),
      need: 5,
      offers: [crew("f", "lina", "Lina’s crew", 5, "confirmed")],
    },
  ];
}
