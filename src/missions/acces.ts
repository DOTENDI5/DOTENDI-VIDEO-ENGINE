// Deux clés distinctes : celle de l'orchestrateur (n8n) fait AVANCER les missions, celle de l'humain DÉCIDE.
// n8n ne reçoit jamais la clé humaine : aucun workflow ne peut approuver, livrer ou relancer à la place d'une personne.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { UserError } from "../server/paths.ts";
import { racineMissions } from "./service.ts";

type Cles = { orchestrateur: string; humain: string };

/** Clés lues dans l'environnement, sinon dans <missions>/.cles.json (créé au premier usage, hors Git). */
export const cles = (): Cles => {
  const f = path.join(racineMissions(), ".cles.json");
  let fichier: Partial<Cles> = {};
  if (existsSync(f)) fichier = JSON.parse(readFileSync(f, "utf8")) as Cles;
  else if (!process.env.DOTENDI_CLE_ORCHESTRATEUR || !process.env.DOTENDI_CLE_HUMAINE) {
    mkdirSync(racineMissions(), { recursive: true });
    fichier = { orchestrateur: randomBytes(24).toString("hex"), humain: randomBytes(24).toString("hex") };
    writeFileSync(f, JSON.stringify(fichier, null, 1), { encoding: "utf8", flag: "wx" });
  }
  const c = { orchestrateur: process.env.DOTENDI_CLE_ORCHESTRATEUR ?? fichier.orchestrateur ?? "", humain: process.env.DOTENDI_CLE_HUMAINE ?? fichier.humain ?? "" };
  if (c.orchestrateur.length < 16 || c.humain.length < 16 || c.orchestrateur === c.humain) throw new Error("Clés d'accès des missions invalides (16 caractères au moins, et différentes).");
  return c;
};

const egal = (a: string, b: string) => a.length === b.length && timingSafeEqual(new TextEncoder().encode(a), new TextEncoder().encode(b));

/** Vérifie l'en-tête x-dotendi-cle ; `role` = rôle exigé ("lecture" accepte les deux clés). */
export const exiger = (req: Request, role: "orchestrateur" | "humain" | "lecture") => {
  const recu = req.headers.get("x-dotendi-cle") ?? "";
  const c = cles();
  const ok = role === "lecture" ? egal(recu, c.orchestrateur) || egal(recu, c.humain) : egal(recu, c[role]);
  if (!ok) throw new UserError(role === "humain" ? "Décision réservée à un humain : clé humaine requise (l'orchestrateur ne peut pas décider)." : "Clé d'accès manquante ou invalide.", role === "humain" && recu ? 403 : 401);
};
