import type { Stat } from "@/types";

/** Business statistics published on the existing CANBROAD website. */
export const stats: Stat[] = [
  { id: "universities", value: 500, label: "Partner Universities" },
  { id: "countries", value: 8, label: "Countries" },
  { id: "admissions", value: 700, label: "Admissions" },
  { id: "team", value: 50, label: "Team Members" },
];

export function getStat(id: string) {
  const stat = stats.find((s) => s.id === id);
  if (!stat) throw new Error(`Unknown stat: ${id}`);
  return stat;
}
