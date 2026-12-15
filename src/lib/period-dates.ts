// Dates as the screens write them in text: "11.23", "11.23 – 11.29" (Figma period legends,
// footnotes, row heads). Chart axes use "11/23" instead (toAxisDate in the data layer).

/** "2026-11-23" → "11.23". */
export const dotDate = (iso: string) => `${iso.slice(5, 7)}.${iso.slice(8, 10)}`;

/** "11.23 – 11.29"; one day reads "11.23". */
export const dotSpan = ({ from, to }: { from: string; to: string }) =>
  from === to ? dotDate(from) : `${dotDate(from)} – ${dotDate(to)}`;
