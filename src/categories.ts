import type { Book, Category } from "./types.ts";

// Nine hues tuned to sit calmly on parchment and on the dark canvas.
export const categoryPalette = [
  { name: "Ochre", hex: "#A47E3B" },
  { name: "Slate", hex: "#56709A" },
  { name: "Clay", hex: "#B5614A" },
  { name: "Sage", hex: "#6A9067" },
  { name: "Marigold", hex: "#D49A36" },
  { name: "Plum", hex: "#80609A" },
  { name: "Rose", hex: "#B9607E" },
  { name: "Pine", hex: "#3F7E6A" },
  { name: "Sky", hex: "#4C8CA6" },
];

export const categoryColors = categoryPalette.map((item) => item.hex);

// Earlier versions (and the web portal) used brighter colours. They are kept
// in storage as-is and shown as their nearest calm equivalent.
const legacy: Record<string, string> = {
  "#b8923f": "#A47E3B",
  "#3b82f6": "#56709A",
  "#ef4444": "#B5614A",
  "#22c55e": "#6A9067",
  "#f59e0b": "#D49A36",
  "#8b5cf6": "#80609A",
  "#ec4899": "#B9607E",
  "#10b981": "#3F7E6A",
  "#06b6d4": "#4C8CA6",
};

export const categoryPresets = [
  {
    name: "Family",
    description: "Parents, siblings and loved ones",
    color: "#B5614A",
  },
  { name: "Health", description: "Healing and wholeness", color: "#6A9067" },
  {
    name: "Academics",
    description: "Studies, exams and excellence",
    color: "#56709A",
  },
  {
    name: "Work & Calling",
    description: "Purpose, work and direction",
    color: "#4C8CA6",
  },
  {
    name: "Ministry & Church",
    description: "The work of God and His people",
    color: "#A47E3B",
  },
  {
    name: "Finances",
    description: "Provision and stewardship",
    color: "#3F7E6A",
  },
  {
    name: "Friends",
    description: "Companions and colleagues",
    color: "#80609A",
  },
  {
    name: "Nation",
    description: "Ghana, leaders and society",
    color: "#D49A36",
  },
  {
    name: "Spiritual Growth",
    description: "Intimacy with God, character and faith",
    color: "#B9607E",
  },
];

export function findCategory(
  book: Pick<Book, "categories">,
  name: string,
): Category | undefined {
  return book.categories.find(
    (item) => item.name.toLowerCase() === name.toLowerCase(),
  );
}

export function categoryColor(value?: string | null): string {
  if (!/^#[0-9a-f]{6}$/i.test(value ?? "")) return categoryColors[0];
  return legacy[value.toLowerCase()] ?? value;
}

/** Whether a stored colour is the same swatch as a palette value. */
export function sameColor(
  stored: string | null | undefined,
  swatch: string,
): boolean {
  return (
    !!stored && categoryColor(stored).toLowerCase() === swatch.toLowerCase()
  );
}

/** The first palette colour no category uses yet. */
export function nextColor(book: Pick<Book, "categories">): string {
  const used = new Set(
    book.categories.map((item) => categoryColor(item.color).toLowerCase()),
  );
  return (
    categoryColors.find((value) => !used.has(value.toLowerCase())) ??
    categoryColors[book.categories.length % categoryColors.length]
  );
}
