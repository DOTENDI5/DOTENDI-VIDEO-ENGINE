// Passerelle d'exposition des webhooks du workflow 08 (instance n8n de TEST). Seul point que le tunnel Cloudflare
// atteint : elle n'écoute que sur 127.0.0.1 et ne laisse passer que DEUX routes exactes, en POST, avec le bon secret,
// vers 127.0.0.1:5690. Tout le reste (interface n8n, autres webhooks, production 5678, DOTENDI 3000) est refusé ici,
// sans jamais être contacté. Aucune dépendance : modules Node seulement.
// Usage : node scripts/passerelle-webhooks.mjs   (secrets lus dans workspace/orchestration/n8n-test/secrets-webhooks.json)
import console from "node:console";
import { createHash, timingSafeEqual } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { Buffer } from "node:buffer";
import process from "node:process";
import { clearTimeout, setTimeout } from "node:timers";
import { pathToFileURL } from "node:url";

/** Routes exposées (égalité EXACTE de l'URL reçue) → secret exigé. */
export const ROUTES = Object.freeze({ "/webhook/dotendi/commande": "commande", "/webhook/dotendi/commande-statut": "statut" });
export const ENTETE_SECRET = "x-dotendi-webhook-cle";
export const CIBLE_TEST = Object.freeze({ host: "127.0.0.1", port: 5690 });
export const PORT_PRODUCTION = 5678;
export const LIMITES = Object.freeze({ corpsOctets: 16 * 1024, reponseOctets: 256 * 1024, delaiMs: 30_000, parMinute: { commande: 5, statut: 60 }, commandesParHeure: 30 });

const empreinte = (s) => createHash("sha256").update(String(s)).digest();
/** Comparaison en temps constant (empreintes de même longueur). */
const secretValide = (recu, attendu) => typeof recu === "string" && recu.length > 0 && timingSafeEqual(empreinte(recu), empreinte(attendu));

/**
 * Crée la passerelle (serveur HTTP non démarré). `cible` ne sert qu'aux tests ; la production (5678) est refusée.
 * `journal(e)` reçoit méthode, route, code, durée et une empreinte de l'IP : jamais d'en-tête ni de corps.
 */
/**
 * @param {{ secrets: { commande: string; statut: string }, cible?: { host: string; port: number }, limites?: typeof LIMITES, journal?: (e: Record<string, unknown>) => void, maintenant?: () => number }} options
 */
export const creerPasserelle = ({ secrets, cible = CIBLE_TEST, limites = LIMITES, journal = () => {}, maintenant = Date.now } = {}) => {
  if (!secrets?.commande || !secrets?.statut || secrets.commande === secrets.statut) throw new Error("Deux secrets distincts sont exigés (commande, statut).");
  if (Number(cible.port) === PORT_PRODUCTION) throw new Error("Cible refusée : le port 5678 est celui de la production n8n.");
  if (cible.host !== "127.0.0.1") throw new Error("Cible refusée : seule une instance locale (127.0.0.1) est autorisée.");

  const fenetres = new Map(); // `${route}|${ip}` → horodatages de la dernière minute
  const commandesHeure = [];
  const depasse = (cle, max, dureeMs) => {
    const t = maintenant();
    const liste = (fenetres.get(cle) ?? []).filter((x) => t - x < dureeMs);
    if (liste.length >= max) { fenetres.set(cle, liste); return true; }
    liste.push(t);
    fenetres.set(cle, liste);
    return false;
  };

  return http.createServer((req, res) => {
    const debut = maintenant();
    const route = Object.prototype.hasOwnProperty.call(ROUTES, req.url) ? ROUTES[req.url] : null;
    const ip = String(req.headers["cf-connecting-ip"] ?? req.socket.remoteAddress ?? "?");
    const repondre = (code, corps, extra = {}) => {
      if (res.headersSent) return;
      res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", ...extra });
      res.end(typeof corps === "string" ? corps : JSON.stringify(corps));
      journal({ le: new Date(maintenant()).toISOString(), methode: req.method, route: route ?? "autre", code, dureeMs: maintenant() - debut, ip: createHash("sha256").update(`dotendi|${ip}`).digest("hex").slice(0, 12) });
    };
    // 1. Chemin exact, sinon rien n'est révélé (même réponse pour toute route inconnue).
    if (!route) { req.resume(); return repondre(404, { erreur: "introuvable" }); }
    // 2. Méthode.
    if (req.method !== "POST") { req.resume(); return repondre(405, { erreur: "méthode non autorisée" }, { allow: "POST" }); }
    // 3. Débit par IP (avant l'authentification : limite aussi les essais de secret).
    if (depasse(`${route}|${ip}`, limites.parMinute[route], 60_000)) { req.resume(); return repondre(429, { erreur: "trop de requêtes" }, { "retry-after": "60" }); }
    // 4. Secret propre à la route, vérifié ici puis à nouveau par n8n.
    if (!secretValide(req.headers[ENTETE_SECRET], secrets[route])) { req.resume(); return repondre(403, { erreur: "accès refusé" }); }
    // 5. Type et taille du corps.
    if (!String(req.headers["content-type"] ?? "").toLowerCase().startsWith("application/json")) { req.resume(); return repondre(415, { erreur: "JSON attendu" }); }
    if (Number(req.headers["content-length"] ?? 0) > limites.corpsOctets) { req.resume(); return repondre(413, { erreur: "corps trop volumineux" }); }
    if (route === "commande") {
      const t = maintenant();
      while (commandesHeure.length && t - commandesHeure[0] > 3_600_000) commandesHeure.shift();
      if (commandesHeure.length >= limites.commandesParHeure) { req.resume(); return repondre(429, { erreur: "trop de commandes pour l'heure en cours" }, { "retry-after": "3600" }); }
    }
    const morceaux = [];
    let taille = 0;
    const minuteur = setTimeout(() => { repondre(408, { erreur: "délai dépassé" }); req.destroy(); }, limites.delaiMs);
    req.on("data", (m) => {
      taille += m.length;
      if (taille > limites.corpsOctets) { clearTimeout(minuteur); repondre(413, { erreur: "corps trop volumineux" }); req.destroy(); return; }
      morceaux.push(m);
    });
    req.on("error", () => clearTimeout(minuteur));
    req.on("end", () => {
      if (res.headersSent) return;
      if (route === "commande") commandesHeure.push(maintenant());
      const corps = Buffer.concat(morceaux);
      // 6. Transmission : en-têtes en liste blanche (cookies, authorization, x-forwarded-* supprimés), Host réécrit.
      const amont = http.request({ host: cible.host, port: cible.port, method: "POST", path: req.url, timeout: limites.delaiMs,
        headers: { host: `${cible.host}:${cible.port}`, "content-type": "application/json", "content-length": corps.length, [ENTETE_SECRET]: req.headers[ENTETE_SECRET] } }, (r) => {
        const recu = [];
        let n = 0;
        r.on("data", (m) => { n += m.length; if (n <= limites.reponseOctets) recu.push(m); });
        r.on("end", () => {
          clearTimeout(minuteur);
          if (n > limites.reponseOctets) return repondre(502, { erreur: "réponse invalide" });
          // 7. Réponse : seul le corps JSON de n8n passe ; ses en-têtes sont remplacés.
          repondre(r.statusCode ?? 502, Buffer.concat(recu).toString("utf8") || "{}");
        });
      });
      amont.on("timeout", () => amont.destroy(new Error("délai")));
      amont.on("error", () => { clearTimeout(minuteur); repondre(502, { erreur: "service indisponible" }); });
      amont.end(corps);
    });
  });
};

// ---------- Lancement direct ----------
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const secrets = JSON.parse(readFileSync(path.join("workspace", "orchestration", "n8n-test", "secrets-webhooks.json"), "utf8"));
  const fichierJournal = path.join("workspace", "orchestration", "passerelle.jsonl");
  mkdirSync(path.dirname(fichierJournal), { recursive: true });
  const port = 5700;
  const serveur = creerPasserelle({ secrets, journal: (e) => appendFileSync(fichierJournal, `${JSON.stringify(e)}\n`, "utf8") });
  serveur.listen(port, "127.0.0.1", () => console.log(`Passerelle prête : http://127.0.0.1:${port} → ${CIBLE_TEST.host}:${CIBLE_TEST.port} (routes : ${Object.keys(ROUTES).join(", ")}) ; journal ${fichierJournal}`));
  const arreter = () => serveur.close(() => process.exit(0));
  process.on("SIGINT", arreter);
  process.on("SIGTERM", arreter);
}
