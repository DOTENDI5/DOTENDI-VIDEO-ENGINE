// Adaptateur RÉEL du relais vers Supabase (API REST PostgREST + Storage), avec la clé service lue dans l'environnement
// du PC (DOTENDI_SUPABASE_URL, DOTENDI_SUPABASE_CLE_SERVICE). Jamais exécuté contre la production : à n'utiliser
// qu'avec le projet Supabase de TEST. NON TESTÉ contre un Supabase hébergé tant que ce projet n'existe pas.
import type { CommandeSite, DecisionSite, Depot, Destinataire, NotificationAEnvoyer, ValidationSite, VersionDeposee } from "./depot.ts";

type Ligne = Record<string, unknown>;

export const depotSupabase = (o: { url: string; cleService: string; delaiMs?: number }): Depot => {
  const base = o.url.replace(/\/$/, "");
  // Clés opaques « sb_secret_… » : en-tête apikey seul (ce ne sont pas des JWT) ; clés JWT historiques : apikey + Bearer.
  const auth: Record<string, string> = o.cleService.startsWith("sb_") ? { apikey: o.cleService } : { apikey: o.cleService, Authorization: `Bearer ${o.cleService}` };
  const entetes = { ...auth, "Content-Type": "application/json" };
  const appel = async (methode: string, chemin: string, corps?: unknown, extra: Record<string, string> = {}) => {
    const r = await fetch(`${base}${chemin}`, { method: methode, headers: { ...entetes, ...extra }, body: corps === undefined ? undefined : JSON.stringify(corps), signal: AbortSignal.timeout(o.delaiMs ?? 20_000) });
    const texte = await r.text();
    if (!r.ok) throw Object.assign(new Error(`Supabase ${methode} ${chemin.split("?")[0]} : HTTP ${r.status} ${texte.slice(0, 200)}`), { status: r.status >= 500 ? 503 : r.status === 409 ? 409 : 502 });
    return texte ? (JSON.parse(texte) as Ligne[] | Ligne) : null;
  };
  const lire = async (chemin: string) => ((await appel("GET", `/rest/v1/${chemin}`)) ?? []) as Ligne[];
  const q = encodeURIComponent;

  const commande = (l: Ligne): CommandeSite => {
    const e = (l.entreprises ?? {}) as Ligne;
    return { id: String(l.id), entrepriseId: String(l.entreprise_id), entrepriseSlug: String(e.slug ?? ""), entrepriseNom: String(e.nom ?? ""), serviceId: String(l.service_id), objectif: String(l.objectif), brief: String(l.brief), parametres: (l.parametres ?? {}) as Record<string, unknown>, statut: String(l.statut), dotendiCommandeId: (l.dotendi_commande_id as string) ?? null, dotendiMissionId: (l.dotendi_mission_id as string) ?? null, tentativesTransmission: Number(l.tentatives_transmission ?? 0), test: Boolean(l.test), creeLe: String(l.cree_le) };
  };
  const validation = (l: Ligne): ValidationSite => ({ id: String(l.id), commandeId: String(l.commande_id), entrepriseId: String(l.entreprise_id), dotendiValidationId: String(l.dotendi_validation_id), type: l.type as ValidationSite["type"], destinataire: l.destinataire as ValidationSite["destinataire"], options: (l.options ?? []) as string[], statut: l.statut as ValidationSite["statut"] });
  const SELECT_COMMANDE = "select=*,entreprises(slug,nom)";
  const SELECT_VERSION = "select=version,sha256,qc_statut,qc_derogation";
  const versionDeposee = (l: Ligne | undefined): VersionDeposee | null => (l ? { version: Number(l.version), sha256: String(l.sha256), qcStatut: l.qc_statut as VersionDeposee["qcStatut"], derogation: l.qc_derogation != null } : null);

  return {
    commandesATransmettre: async (avant) => (await lire(`commandes?${SELECT_COMMANDE}&statut=eq.a_transmettre&dotendi_commande_id=is.null&or=(cree_le.lt.${q(avant)},derniere_erreur.not.is.null)&order=cree_le.asc&limit=50`)).map(commande),
    commandesActives: async () => (await lire(`commandes?${SELECT_COMMANDE}&dotendi_commande_id=not.is.null&statut=not.in.(terminee,annulee,refusee_par_manager)&order=maj_le.asc&limit=200`)).map(commande),
    commandeParId: async (id) => (await lire(`commandes?${SELECT_COMMANDE}&id=eq.${q(id)}`)).map(commande)[0] ?? null,
    marquerTransmission: async (id, r) => {
      const maj = r.ok ? { dotendi_commande_id: r.dotendiCommandeId, dotendi_mission_id: r.dotendiMissionId, statut: r.statut, derniere_erreur: null }
        : { derniere_erreur: r.erreur, ...(r.definitif ? { statut: "erreur_transmission" } : {}) };
      await appel("PATCH", `/rest/v1/commandes?id=eq.${q(id)}`, maj);
      if (!r.ok) await appel("POST", "/rest/v1/rpc/incrementer_tentatives_transmission", { _commande: id }).catch(() => undefined);
    },
    ecrireEtat: async (id, e) => {
      await appel("PATCH", `/rest/v1/commandes?id=eq.${q(id)}`, { statut: e.statut, ...(e.mission ? { dotendi_mission_id: e.mission.dotendiMissionId } : {}) });
      if (e.mission) {
        const c = (await lire(`commandes?select=entreprise_id&id=eq.${q(id)}`))[0];
        await appel("POST", "/rest/v1/missions?on_conflict=dotendi_mission_id", { dotendi_mission_id: e.mission.dotendiMissionId, commande_id: id, entreprise_id: c?.entreprise_id, statut: e.mission.statut, etapes: e.mission.etapes, couts: e.mission.couts, synchronise_le: new Date().toISOString() }, { Prefer: "resolution=merge-duplicates" });
      }
    },
    ajouterEvenements: async (evts) => {
      if (!evts.length) return 0;
      const r = (await appel("POST", "/rest/v1/evenements?on_conflict=source_id", evts.map((e) => ({ entreprise_id: e.entrepriseId, commande_id: e.commandeId, type: e.type, nature: e.nature, acteur: e.acteur, details: e.details, source_id: e.sourceId, le: e.le })), { Prefer: "resolution=ignore-duplicates,return=representation" })) as Ligne[] | null;
      return r?.length ?? 0;
    },
    ouvrirValidation: async (v) => {
      // La validation désigne la version examinée (resultats.id), pour que la base contrôle le QC de CETTE version.
      const resultatId = v.resultatVersion ? (await lire(`resultats?select=id&commande_id=eq.${q(v.commandeId)}&version=eq.${v.resultatVersion}`))[0]?.id ?? null : null;
      await appel("POST", "/rest/v1/validations?on_conflict=dotendi_validation_id", { commande_id: v.commandeId, entreprise_id: v.entrepriseId, dotendi_validation_id: v.dotendiValidationId, type: v.type, destinataire: v.destinataire, question: v.question, options: v.options, echeance: v.echeance, resultat_id: resultatId }, { Prefer: "resolution=ignore-duplicates" });
      return validation((await lire(`validations?dotendi_validation_id=eq.${q(v.dotendiValidationId)}`))[0]);
    },
    fermerValidation: async (dotendiId, statut) => { await appel("PATCH", `/rest/v1/validations?dotendi_validation_id=eq.${q(dotendiId)}&statut=eq.en_attente`, { statut }); },
    validationParId: async (id) => (await lire(`validations?id=eq.${q(id)}`)).map(validation)[0] ?? null,
    validationsDe: async (commandeId) => (await lire(`validations?commande_id=eq.${q(commandeId)}`)).map(validation),
    versions: async (commandeId) => (await lire(`resultats?${SELECT_VERSION}&commande_id=eq.${q(commandeId)}&order=version.asc`)).map((l) => versionDeposee(l)!),
    commandesAvecControleEnAttente: async () => {
      const ids = [...new Set((await lire("resultats?select=commande_id&qc_statut=eq.en_attente&limit=200")).map((l) => String(l.commande_id)))];
      return ids.length ? (await lire(`commandes?${SELECT_COMMANDE}&dotendi_commande_id=not.is.null&id=in.(${ids.map(q).join(",")})`)).map(commande) : [];
    },
    // Mise à jour CONDITIONNELLE (empreinte identique, QC pas encore terminé) : rejouée, elle ne change rien ; le
    // déclencheur resultats_proteger refuse en plus toute réécriture d'un QC terminé.
    completerControle: async (commandeId, version, sha256, maj) =>
      (((await appel("PATCH", `/rest/v1/resultats?commande_id=eq.${q(commandeId)}&version=eq.${version}&sha256=eq.${q(sha256)}&qc_statut=neq.termine`, { qc_statut: maj.qcStatut, controle: maj.controle }, { Prefer: "return=representation" })) as Ligne[] | null) ?? []).length > 0,
    deposerResultat: async (r) => {
      // Fichier d'abord (sans écrasement), puis la ligne : une ligne n'existe jamais sans son fichier.
      const up = await fetch(`${base}/storage/v1/object/resultats/${r.chemin.split("/").map(encodeURIComponent).join("/")}`, { method: "POST", headers: { ...auth, "Content-Type": r.typeMime, "x-upsert": "false" }, body: r.contenu as unknown as BodyInit, signal: AbortSignal.timeout(300_000) });
      if (!up.ok && up.status !== 409) throw Object.assign(new Error(`Supabase Storage : HTTP ${up.status} ${(await up.text()).slice(0, 200)}`), { status: up.status >= 500 ? 503 : 502 });
      await appel("POST", "/rest/v1/resultats", { commande_id: r.commandeId, entreprise_id: r.entrepriseId, version: r.version, chemin_stockage: r.chemin, type_mime: r.typeMime, taille_octets: r.contenu.byteLength, sha256: r.sha256, controle: r.controle, qc_statut: r.qcStatut, visible_client: r.visibleClient });
    },
    publierResultats: async (commandeId) => ((await appel("PATCH", `/rest/v1/resultats?commande_id=eq.${q(commandeId)}&visible_client=eq.false`, { visible_client: true }, { Prefer: "return=representation" })) as Ligne[] | null)?.length ?? 0,
    decisionsRecues: async () => (await lire("decisions?statut=eq.recue&order=cree_le.asc&limit=50")).map((l): DecisionSite => ({ id: String(l.id), validationId: String(l.validation_id), entrepriseId: String(l.entreprise_id), commandeId: String(l.commande_id), auteur: String(l.auteur), choix: String(l.choix), commentaire: String(l.commentaire ?? ""), parametres: (l.parametres as Record<string, unknown>) ?? null, canal: l.canal as DecisionSite["canal"], creeLe: String(l.cree_le), derogationQc: l.derogation_qc === true })),
    estAdminPlateforme: async (u) => (await lire(`user_roles?select=user_id&user_id=eq.${q(u)}&role=eq.admin`)).length > 0,
    peutDecider: async (u, e) => (await lire(`membres?select=role,entreprises!inner(statut)&user_id=eq.${q(u)}&entreprise_id=eq.${q(e)}&role=in.(proprietaire,approbateur)&entreprises.statut=neq.suspendue`)).length > 0,
    marquerDecision: async (id, statut, motif) => { await appel("PATCH", `/rest/v1/decisions?id=eq.${q(id)}&statut=eq.recue`, { statut, motif_rejet: motif ?? null, traitee_le: new Date().toISOString() }); },
    paiementConfirme: async (commandeId) => (await lire(`paiements?select=id&commande_id=eq.${q(commandeId)}&statut=eq.confirme`)).length > 0,
    contactsClient: async (e) => ((await appel("POST", "/rest/v1/rpc/contacts_entreprise", { _entreprise: e })) as Ligne[] | null ?? []).map((l): Destinataire => ({ userId: String(l.user_id), email: String(l.email), nom: String(l.nom ?? l.email) })),
    ajouterNotification: async (n) => {
      const r = (await appel("POST", "/rest/v1/notifications?on_conflict=cle_dedup", { entreprise_id: n.entrepriseId, validation_id: n.validationId, canal: n.canal, destinataire_user: n.destinataire.userId, destinataire_email: n.destinataire.email, destinataire_masque: n.destinataire.email.replace(/^(.).*(@.*)$/, "$1•••$2"), modele: n.modele, sujet: n.sujet, contenu: n.contenu, cle_dedup: n.cleDedup }, { Prefer: "resolution=ignore-duplicates,return=representation" })) as Ligne[] | null;
      return Boolean(r?.length);
    },
    notificationsAEnvoyer: async (t) => (await lire(`notifications?statut=in.(a_envoyer,echec)&prochaine_tentative=lte.${q(t)}&order=cree_le.asc&limit=50`)).map((l): NotificationAEnvoyer => ({ id: String(l.id), entrepriseId: (l.entreprise_id as string) ?? null, validationId: (l.validation_id as string) ?? null, canal: "email", destinataire: { userId: (l.destinataire_user as string) ?? null, email: String(l.destinataire_email), nom: String(l.destinataire_email) }, modele: String(l.modele), sujet: String(l.sujet), contenu: String(l.contenu), cleDedup: String(l.cle_dedup), tentatives: Number(l.tentatives) })),
    marquerNotification: async (id, m) => { await appel("PATCH", `/rest/v1/notifications?id=eq.${q(id)}`, { statut: m.statut, tentatives: m.tentatives, ...(m.prochaineTentative ? { prochaine_tentative: m.prochaineTentative } : {}), fournisseur: m.fournisseur ?? null, id_fournisseur: m.idFournisseur ?? null, derniere_erreur: m.erreur ?? null }); },
    journaliser: async (e) => { await appel("POST", "/rest/v1/journal_audit", { acteur_type: "relais", action: e.action, objet_type: e.objetType, objet_id: e.objetId, entreprise_id: e.entrepriseId, details: e.details }); },
  };
};
