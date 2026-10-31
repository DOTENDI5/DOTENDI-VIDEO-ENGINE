// Catalogue des ressources Superforce exploitables par le logiciel (public/assets/superforce-catalogue.json).
// Règle centrale : une ressource n'est « chargée par le moteur » que si un code du dépôt la lit réellement. Tout le reste
// est une RÉFÉRENCE (consultée par Claude ou par l'utilisateur) et le catalogue le dit.
// Aucune ressource n'est présentée comme autorisée à la publication tant que sa licence n'est pas confirmée.

export type SuperforceKind = "sfx" | "style-motion" | "skill" | "guide";

/** charge-par-le-moteur : lue au rendu via public/assets/sfx-roles.json. reference : lue par Claude / l'utilisateur seulement. */
export type SuperforceEngineStatus = "charge-par-le-moteur" | "reference";

export type SuperforceLicenceStatus = "confirmee" | "non-confirmee" | "licence-mono-utilisateur";

export type SuperforceEntry = {
  id: string;
  kind: SuperforceKind;
  name: string;
  /** Chemin relatif à public/ (sfx) ou à la bibliothèque SUPERFORCE-BIBLIOTHEQUE (le reste). */
  path: string;
  where: "depot" | "bibliotheque";
  engine: SuperforceEngineStatus;
  tags: string[];
  /** À quoi sert la ressource dans un montage DR STUDIO. */
  usage: string;
  /** Limites d'emploi : durée jouée, rôle, compatibilité d'identité, dépendances. */
  constraints: string[];
  licence: { status: SuperforceLicenceStatus; note: string };
  /** Sfx : rôles du moteur (impact, whoosh-court, pop…). */
  roles?: string[];
  /** Sfx : fichier d'origine dans la bibliothèque et empreinte SHA-256. */
  origin?: { libraryPath: string; sha256: string };
};

export type SuperforceCatalogue = {
  version: 1;
  generatedAt: string;
  note: string;
  licences: Record<string, { status: SuperforceLicenceStatus; summary: string }>;
  entries: SuperforceEntry[];
};

export const SUPERFORCE_KINDS: SuperforceKind[] = ["sfx", "style-motion", "skill", "guide"];

/** Contrôles de cohérence du catalogue ; `exists(entry)` dit si le fichier est présent (injectable pour les tests). */
export const validateSuperforce = (cat: SuperforceCatalogue, exists: (e: SuperforceEntry) => boolean): string[] => {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const e of cat.entries) {
    if (ids.has(e.id)) problems.push(`identifiant en double : ${e.id}`);
    ids.add(e.id);
    if (!SUPERFORCE_KINDS.includes(e.kind)) problems.push(`${e.id} : type inconnu ${e.kind}`);
    if (!e.usage || e.usage.length < 10) problems.push(`${e.id} : usage non renseigné`);
    if (!e.tags.length) problems.push(`${e.id} : aucun tag`);
    if (!e.licence?.note) problems.push(`${e.id} : licence non documentée`);
    if (e.engine === "charge-par-le-moteur" && (e.kind !== "sfx" || e.where !== "depot")) problems.push(`${e.id} : seul un SFX du dépôt peut être chargé par le moteur`);
    if (e.kind === "sfx" && !e.origin?.sha256) problems.push(`${e.id} : origine manquante`);
    if (e.kind === "sfx" && e.engine === "charge-par-le-moteur" && !e.roles?.length) problems.push(`${e.id} : rôle manquant`);
    if (e.where === "depot" && !exists(e)) problems.push(`${e.id} : fichier absent (${e.path})`);
  }
  return problems;
};

/** SFX du catalogue ayant un rôle donné (hors sons de licence confirmée si `confirmedOnly`). */
export const superforceSfxByRole = (cat: SuperforceCatalogue, role: string, confirmedOnly = false): SuperforceEntry[] =>
  cat.entries.filter((e) => e.kind === "sfx" && e.roles?.includes(role) && (!confirmedOnly || e.licence.status === "confirmee"));

/** Ressources dont l'usage est publiable sans réserve : aujourd'hui aucun SFX Superforce ne l'est (licence non confirmée). */
export const superforcePublishable = (cat: SuperforceCatalogue): SuperforceEntry[] => cat.entries.filter((e) => e.licence.status === "confirmee");
