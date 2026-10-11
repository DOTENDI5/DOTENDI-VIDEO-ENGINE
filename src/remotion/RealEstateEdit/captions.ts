export type Caption = {
  start: number;
  end: number;
  text: string;
  emphasis?: string[];
};

// Replace the placeholder text with the exact transcript before publishing.
export const captions: Caption[] = [
  { start: 0, end: 2, text: "[PHRASE D'ACCROCHE]", emphasis: ["ACCROCHE"] },
  { start: 2, end: 4, text: "[Sous-titre 02]" },
  { start: 4, end: 6.8, text: "[Sous-titre 03]" },
  { start: 6.8, end: 9.5, text: "[Sous-titre 04]" },
  { start: 9.5, end: 12, text: "[Sous-titre 05]" },
  { start: 12, end: 14.8, text: "[Sous-titre 06]" },
  { start: 14.8, end: 17.4, text: "[Sous-titre 07]" },
  { start: 17.4, end: 20, text: "[Sous-titre 08]" },
  { start: 20, end: 22.8, text: "[Sous-titre 09]" },
  { start: 22.8, end: 25.5, text: "[Sous-titre 10]" },
  { start: 25.5, end: 27.6, text: "[CONCLUSION / CTA]", emphasis: ["CTA"] },
];