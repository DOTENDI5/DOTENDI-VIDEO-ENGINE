import { splitLines } from "./captions.ts";
import type { CaptionPage } from "./types.ts";

export type QcIssue = { level: "erreur" | "avertissement"; where: string; message: string };

export type CaptionQcOptions = {
  /** Caractères par ligne (réglage `maxCharsPerLine` des sous-titres). */
  maxCharsPerLine: number;
  /** Nombre de lignes maximum par page (règle DOTENDI : 2). */
  maxLines?: number;
  /** Durée maximale d'une page, en secondes (réglage `maxPageDurationSec`). */
  maxPageDurationSec: number;
  /** Vitesse de lecture au-delà de laquelle on avertit (caractères par seconde). */
  maxCharsPerSecond?: number;
  /** Durée minimale d'affichage d'une page de plus d'un mot, en secondes. */
  minPageDurationSec?: number;
};

/**
 * Contrôle déterministe des pages de sous-titres (aucune écoute, aucun rendu).
 * Erreurs : plus de deux lignes, page de durée nulle ou négative, pages qui se chevauchent.
 * Avertissements : page trop longue, trop courte, lecture trop rapide.
 */
export const checkCaptionPages = (pages: CaptionPage[], o: CaptionQcOptions): QcIssue[] => {
  const issues: QcIssue[] = [];
  const maxLines = o.maxLines ?? 2;
  const maxCps = o.maxCharsPerSecond ?? 20;
  const minDur = o.minPageDurationSec ?? 0.25;
  pages.forEach((p, i) => {
    const where = `page ${i + 1} (${p.start.toFixed(2)} s)`;
    const text = p.words.map((w) => w.text).join(" ");
    const dur = p.end - p.start;
    if (dur <= 0) issues.push({ level: "erreur", where, message: "durée nulle ou négative" });
    const lines = splitLines(p.words, o.maxCharsPerLine);
    if (lines.length > maxLines) issues.push({ level: "erreur", where, message: `${lines.length} lignes au lieu de ${maxLines} maximum : « ${text} »` });
    if (dur > o.maxPageDurationSec + 0.3) issues.push({ level: "avertissement", where, message: `affichée ${dur.toFixed(2)} s (réglage ${o.maxPageDurationSec} s)` });
    if (dur > 0 && p.words.length > 1 && dur < minDur) issues.push({ level: "avertissement", where, message: `affichée seulement ${dur.toFixed(2)} s` });
    if (dur > 0 && text.length / dur > maxCps) issues.push({ level: "avertissement", where, message: `lecture rapide : ${(text.length / dur).toFixed(0)} caractères/s` });
    const next = pages[i + 1];
    if (next && next.start < p.end - 1e-6) issues.push({ level: "erreur", where, message: `chevauche la page suivante de ${(p.end - next.start).toFixed(2)} s` });
  });
  return issues;
};
