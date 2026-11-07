// Notifications du pilote (e-mail) : composition sans secret ni pièce jointe (liens seulement), boîte d'envoi
// dédupliquée, envoi par un fournisseur interchangeable, nouvelles tentatives contrôlées. Un échec d'envoi ne change
// JAMAIS l'état d'une validation ou d'un paiement : la décision reste à prendre dans l'espace administrateur.
import type { Depot, Destinataire, NouvelleNotification } from "./depot.ts";

export const POLITIQUE_ENVOI = { delaisMin: [1, 5, 15, 60], maxTentatives: 4 };

export interface Expediteur {
  fournisseur: string;
  envoyer(m: { a: Destinataire; sujet: string; texte: string; cle: string }): Promise<{ id: string }>;
}

/** Référence courte lisible d'une commande (dans les sujets et le texte, jamais d'identifiant interne de mission). */
export const refCommande = (commandeId: string) => `CMD-${commandeId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;

type Contexte = { commandeId: string; entrepriseId: string; entrepriseNom: string; objectif: string; urlSite: string };
const lienAdmin = (c: Contexte) => `${c.urlSite}/admin/commandes/${c.commandeId}`;
const lienClient = (c: Contexte) => `${c.urlSite}/espace/commandes/${c.commandeId}`;

/** Modèles d'e-mail. Le texte ne contient ni chemin local, ni identifiant de mission, ni jeton, ni pièce jointe. */
export const MODELES = {
  validation_interne: (c: Contexte, x: { controle: string }) => ({ sujet: `[HINAYA ${refCommande(c.commandeId)}] Rendu prêt à valider — ${c.entrepriseNom}`, texte: `Un rendu attend votre validation interne.\n\nCommande : ${refCommande(c.commandeId)}\nClient : ${c.entrepriseNom}\nObjectif : ${c.objectif}\nContrôle qualité : ${x.controle}\n\nExaminer et décider (connexion administrateur requise) : ${lienAdmin(c)}` }),
  intervention_requise: (c: Contexte, x: { question: string }) => ({ sujet: `[HINAYA ${refCommande(c.commandeId)}] Intervention requise — ${c.entrepriseNom}`, texte: `Un agent demande une décision humaine.\n\nCommande : ${refCommande(c.commandeId)}\nClient : ${c.entrepriseNom}\nQuestion : ${x.question}\n\nDécider (connexion administrateur requise) : ${lienAdmin(c)}` }),
  incident: (c: Contexte, x: { message: string }) => ({ sujet: `[HINAYA ${refCommande(c.commandeId)}] Incident d'orchestration`, texte: `Incident détecté par le relais.\n\nCommande : ${refCommande(c.commandeId)}\nClient : ${c.entrepriseNom}\nDétail : ${x.message}\n\nSuivi : ${lienAdmin(c)}` }),
  resultat_disponible: (c: Contexte) => ({ sujet: `Votre vidéo est prête — ${refCommande(c.commandeId)}`, texte: `Bonjour,\n\nLe résultat de votre commande ${refCommande(c.commandeId)} (« ${c.objectif} ») a été contrôlé et validé par notre équipe.\n\nVous pouvez le regarder, le commenter, demander une correction ou le valider dans votre espace : ${lienClient(c)}\n\nDOTENDI` }),
};

export const notification = (modele: keyof typeof MODELES, c: Contexte, a: Destinataire, cle: string, x: Record<string, string> = {}): NouvelleNotification => {
  const m = (MODELES[modele] as (c: Contexte, x: Record<string, string>) => { sujet: string; texte: string })(c, x);
  return { entrepriseId: c.entrepriseId, validationId: null, canal: "email", destinataire: a, modele, sujet: m.sujet, contenu: m.texte, cleDedup: `${cle}:${a.email.toLowerCase()}` };
};

/** Prochaine tentative après `tentatives` échecs, ou null si la limite est atteinte. */
export const prochaineTentative = (tentatives: number, maintenant: number) => tentatives >= POLITIQUE_ENVOI.maxTentatives ? null : new Date(maintenant + POLITIQUE_ENVOI.delaisMin[Math.min(tentatives, POLITIQUE_ENVOI.delaisMin.length) - 1] * 60_000).toISOString();

/** Envoie la boîte d'envoi. Sans expéditeur configuré, RIEN n'est marqué envoyé : les notifications restent en attente. */
export const envoyerEnAttente = async (depot: Depot, expediteur: Expediteur | null, maintenant: number) => {
  const bilan = { envoyees: 0, echecs: 0, abandonnees: 0, enAttenteSansFournisseur: 0 };
  const liste = await depot.notificationsAEnvoyer(new Date(maintenant).toISOString());
  if (!expediteur) { bilan.enAttenteSansFournisseur = liste.length; return bilan; }
  for (const n of liste) {
    try {
      const r = await expediteur.envoyer({ a: n.destinataire, sujet: n.sujet, texte: n.contenu, cle: n.cleDedup });
      await depot.marquerNotification(n.id, { statut: "envoyee", tentatives: n.tentatives + 1, fournisseur: expediteur.fournisseur, idFournisseur: r.id });
      bilan.envoyees++;
    } catch (e) {
      const t = n.tentatives + 1;
      const suivante = prochaineTentative(t, maintenant);
      const erreur = (e as Error).message.slice(0, 300);
      if (suivante) { await depot.marquerNotification(n.id, { statut: "echec", tentatives: t, prochaineTentative: suivante, fournisseur: expediteur.fournisseur, erreur }); bilan.echecs++; }
      else {
        await depot.marquerNotification(n.id, { statut: "abandonnee", tentatives: t, fournisseur: expediteur.fournisseur, erreur });
        await depot.journaliser({ action: "notification_abandonnee", objetType: "notification", objetId: n.id, entrepriseId: n.entrepriseId, details: { modele: n.modele, erreur } });
        bilan.abandonnees++;
      }
    }
  }
  return bilan;
};

/**
 * Brevo, API transactionnelle (https://api.brevo.com/v3/smtp/email, en-tête `api-key`). NON TESTÉ en réel : aucun
 * compte. La clé ne quitte jamais le PC (variable d'environnement lue par le relais).
 */
export const expediteurBrevo = (o: { cleApi: string; expediteur: { email: string; nom: string }; repondreA?: string }): Expediteur => ({
  fournisseur: "brevo",
  envoyer: async (m) => {
    const r = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST", signal: AbortSignal.timeout(15_000),
      headers: { "api-key": o.cleApi, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ sender: { email: o.expediteur.email, name: o.expediteur.nom }, to: [{ email: m.a.email, name: m.a.nom }], subject: m.sujet, textContent: m.texte, ...(o.repondreA ? { replyTo: { email: o.repondreA } } : {}), headers: { "X-Dotendi-Ref": m.cle.slice(0, 120) } }),
    });
    const corps = (await r.json().catch(() => ({}))) as { messageId?: string; message?: string };
    if (!r.ok) throw new Error(`Brevo HTTP ${r.status} : ${String(corps.message ?? "").slice(0, 200)}`);
    return { id: String(corps.messageId ?? "") };
  },
});
