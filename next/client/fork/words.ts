import { language } from "../words.ts";

export type Translate = (key: string, values?: Record<string, string | number>) => string;

/** The fork's words are keyed by their English; what follows `|` only tells two uses of one word apart. */
export const forkWords = (words: Record<"ko" | "ja" | "zh", Record<string, string>>): Translate => (key, values) =>
  ((language === "en" ? undefined : words[language][key]) ?? key.split("|")[0]!).replace(/\{(\w+)\}/g, (all, name: string) => String(values?.[name] ?? all));
