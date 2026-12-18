// Quiet markers of faithfulness. Each has one measurable threshold so it
// can show progress toward it and be celebrated exactly once.
export type Metric = "prayers" | "longest" | "answered" | "minutes";

export type Milestone = {
  id: string;
  metric: Metric;
  target: number;
  title: string;
  body: string;
  icon: string;
};

export const milestones: Milestone[] = [
  {
    id: "first-prayer",
    metric: "prayers",
    target: 1,
    title: "First prayer",
    body: "You've begun. Every journey of prayer starts with one.",
    icon: "pray",
  },
  {
    id: "streak-3",
    metric: "longest",
    target: 3,
    title: "Three days",
    body: "Three days of prayer in a row.",
    icon: "flame",
  },
  {
    id: "streak-7",
    metric: "longest",
    target: 7,
    title: "A full week",
    body: "Seven days in a row. A rhythm is forming.",
    icon: "flame",
  },
  {
    id: "first-answered",
    metric: "answered",
    target: 1,
    title: "First answered prayer",
    body: "Remember this one. Look back on it when you wait.",
    icon: "answered",
  },
  {
    id: "prayers-25",
    metric: "prayers",
    target: 25,
    title: "25 prayers",
    body: "Twenty-five times you brought something to God.",
    icon: "heart",
  },
  {
    id: "streak-14",
    metric: "longest",
    target: 14,
    title: "Two weeks",
    body: "Fourteen days of steady prayer.",
    icon: "flame",
  },
  {
    id: "minutes-60",
    metric: "minutes",
    target: 60,
    title: "An hour in prayer",
    body: "An hour of focused time with God.",
    icon: "timer",
  },
  {
    id: "streak-30",
    metric: "longest",
    target: 30,
    title: "A month of prayer",
    body: "Thirty days. This is a habit now.",
    icon: "flame",
  },
  {
    id: "answered-5",
    metric: "answered",
    target: 5,
    title: "Five answered",
    body: "Five prayers answered. Faithfulness, written down.",
    icon: "answered",
  },
  {
    id: "prayers-100",
    metric: "prayers",
    target: 100,
    title: "100 prayers",
    body: "A hundred prayers logged.",
    icon: "trophy",
  },
  {
    id: "streak-50",
    metric: "longest",
    target: 50,
    title: "Fifty days",
    body: "Fifty days of showing up.",
    icon: "flame",
  },
  {
    id: "answered-10",
    metric: "answered",
    target: 10,
    title: "Ten answered",
    body: "Ten answered prayers to remember.",
    icon: "answered",
  },
  {
    id: "minutes-600",
    metric: "minutes",
    target: 600,
    title: "Ten hours",
    body: "Ten hours in focused prayer.",
    icon: "timer",
  },
  {
    id: "streak-100",
    metric: "longest",
    target: 100,
    title: "100 days",
    body: "A hundred days of prayer.",
    icon: "trophy",
  },
  {
    id: "prayers-500",
    metric: "prayers",
    target: 500,
    title: "500 prayers",
    body: "Five hundred prayers. A life of prayer.",
    icon: "trophy",
  },
  {
    id: "streak-365",
    metric: "longest",
    target: 365,
    title: "A year of prayer",
    body: "Every day for a year, with grace along the way.",
    icon: "trophy",
  },
];

/** "1 more prayer", "3 more prayers". */
export function metricLabel(metric: Metric, count: number): string {
  const singular: Record<Metric, string> = {
    prayers: "prayer",
    longest: "day in a row",
    answered: "answered",
    minutes: "minute",
  };
  return count === 1 ? singular[metric] : metricLabels[metric];
}

export const metricLabels: Record<Metric, string> = {
  prayers: "prayers",
  longest: "days in a row",
  answered: "answered",
  minutes: "minutes",
};

export function evaluateMilestones(stats: Record<Metric, number>) {
  const earned = milestones.filter(
    (item) => (stats[item.metric] ?? 0) >= item.target,
  );
  const upcoming = milestones
    .filter((item) => (stats[item.metric] ?? 0) < item.target)
    .map((item) => ({
      ...item,
      current: stats[item.metric] ?? 0,
      progress: Math.min(1, (stats[item.metric] ?? 0) / item.target),
    }))
    .sort((a, b) => b.progress - a.progress);
  return { earned, next: upcoming[0] ?? null, upcoming };
}
