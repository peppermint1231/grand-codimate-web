import { activeMoneyRows } from "./vipPoints";
import { consultationDay } from "./consultationSearch";
import type { Consultation, State } from "./model";
export type CalendarBucket = {
  day: string;
  consultations: Consultation[];
  success: number;
  total: number;
  held: number;
  contract: number;
  cash: number;
};
export function calendarBuckets(state: State, financial: boolean) {
  const buckets = new Map<string, CalendarBucket>();
  const bucket = (day: string) => {
    if (!buckets.has(day))
      buckets.set(day, {
        day,
        consultations: [],
        success: 0,
        total: 0,
        held: 0,
        contract: 0,
        cash: 0,
      });
    return buckets.get(day)!;
  };
  for (const c of state.consultations) {
    const day = consultationDay(c.createdAt);
    if (!day) continue;
    const b = bucket(day);
    if (!c.historyDeletedAt) {
      b.consultations.push(c);
      if (!c.cancelled) {
        b.total++;
        if (c.status === "P") b.success++;
        if (c.status === "H") b.held++;
      }
    }
    if (financial && c.status === "P" && !c.cancelled && c.kind !== "interim")
      b.contract += c.quote.total;
  }
  if (financial)
    for (const l of activeMoneyRows(state)) {
      if (l.tender !== "points")
        bucket(l.date).cash += l.kind === "receipt" ? l.amount : -l.amount;
    }
  for (const b of buckets.values())
    b.consultations.sort(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );
  return buckets;
}
export function combineBuckets(rows: CalendarBucket[]): CalendarBucket {
  return rows.reduce(
    (a, b) => ({
      day: "",
      consultations: [],
      success: a.success + b.success,
      total: a.total + b.total,
      held: a.held + b.held,
      contract: a.contract + b.contract,
      cash: a.cash + b.cash,
    }),
    {
      day: "",
      consultations: [],
      success: 0,
      total: 0,
      held: 0,
      contract: 0,
      cash: 0,
    },
  );
}
