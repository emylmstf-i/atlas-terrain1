"use strict";

// Taux de TVA appliqué aux devis (20 %). C'est le SEUL endroit où il est défini.
const TAUX_TVA = 0.20;

// Remise maximale qu'un commercial peut accorder, en % (au-delà : accord du directeur commercial).
const REMISE_MAX = 15;
const MESSAGE_REMISE_MAX =
  "Remise maximale autorisée : " + REMISE_MAX + " %. Au-delà, demandez l'accord du directeur commercial.";
const MESSAGE_REMISE_NEGATIVE = "La remise ne peut pas être négative.";
const MESSAGE_QUANTITE = "Quantité refusée : saisissez un nombre entier, au moins 1.";

// Règle d'arrondi : on arrondit au centime à CHAQUE étape
// (ligne, remise, total HT, TVA, total TTC).
// Tous les calculs se font en centimes (nombres entiers) pour éviter les erreurs de virgule.

// ---------------------------------------------------------------------------
// Catalogue : 10 produits fictifs (prix HT en centimes : 4500 = 45,00 MAD)
// ---------------------------------------------------------------------------
const PRODUITS = [
  { ref: "ATL-001", nom: "Thé vert en vrac (1 kg)",          prixCentimes: 4500,   image: "🍵" },
  { ref: "ATL-002", nom: "Huile de table (carton 12 × 1 L)", prixCentimes: 12000,  image: "🫒" },
  { ref: "ATL-003", nom: "Sucre en morceaux (2 kg)",         prixCentimes: 3500,   image: "🧊" },
  { ref: "ATL-004", nom: "Farine de blé (sac 25 kg)",        prixCentimes: 18950,  image: "🌾" },
  { ref: "ATL-005", nom: "Eau minérale (pack 6 × 1,5 L)",    prixCentimes: 2400,   image: "💧" },
  { ref: "ATL-006", nom: "Café moulu (500 g)",               prixCentimes: 6275,   image: "☕" },
  { ref: "ATL-007", nom: "Riz long grain (5 kg)",            prixCentimes: 8900,   image: "🍚" },
  { ref: "ATL-008", nom: "Savon de ménage (lot de 10)",      prixCentimes: 5490,   image: "🧼" },
  { ref: "ATL-009", nom: "Sardines à l'huile (carton 50)",   prixCentimes: 32500,  image: "🐟" },
  { ref: "ATL-010", nom: "Balance commerciale électronique", prixCentimes: 99999,  image: "⚖️" }
];

// Noms des « tiroirs » où les données sont rangées dans le téléphone
const CLE_DEVIS = "atlas-terrain.devis";
const CLE_VISITES = "atlas-terrain.visites";

// ---------------------------------------------------------------------------
// Outils
// ---------------------------------------------------------------------------

// Affiche un montant en centimes au format « 1 234,56 MAD »
function formaterMontant(centimes) {
  const negatif = centimes < 0;
  const abs = Math.abs(centimes);
  const entier = Math.floor(abs / 100).toString();
  const decimales = (abs % 100).toString().padStart(2, "0");
  // Espace insécable entre les milliers et avant « MAD » (évite une coupure de ligne)
  const milliers = entier.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (negatif ? "-" : "") + milliers + "," + decimales + " MAD";
}

function lireStockage(cle, valeurParDefaut) {
  try {
    const texte = localStorage.getItem(cle);
    return texte ? JSON.parse(texte) : valeurParDefaut;
  } catch (e) {
    return valeurParDefaut;
  }
}

function ecrireStockage(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
    return true;
  } catch (e) {
    afficherMessage("Impossible d'enregistrer sur ce téléphone (mémoire pleine ou navigation privée).");
    return false;
  }
}

let minuterieMessage = null;
function afficherMessage(texte) {
  const zone = document.getElementById("message");
  zone.textContent = texte;
  zone.hidden = false;
  clearTimeout(minuterieMessage);
  minuterieMessage = setTimeout(() => { zone.hidden = true; }, 2500);
}

// Affiche (ou efface) un message d'erreur sous un champ de saisie
function afficherErreur(champ, zone, message) {
  zone.textContent = message || "";
  zone.hidden = !message;
  if (message) champ.setAttribute("aria-invalid", "true");
  else champ.removeAttribute("aria-invalid");
}

function trouverProduit(ref) {
  return PRODUITS.find((p) => p.ref === ref);
}

// ---------------------------------------------------------------------------
// Calcul du devis (arrondi au centime à chaque étape)
// lignes : [{ ref, quantite }], remisePourcent : nombre entre 0 et 100
// ---------------------------------------------------------------------------
function calculerDevis(lignes, remisePourcent) {
  let brut = 0;
  for (const ligne of lignes) {
    const produit = trouverProduit(ligne.ref);
    if (!produit) continue;
    brut += produit.prixCentimes * ligne.quantite;      // déjà au centime
  }
  const remise = Math.round(brut * remisePourcent / 100); // arrondi étape 1
  const ht = brut - remise;
  const tva = Math.round(ht * TAUX_TVA);                  // arrondi étape 2
  const ttc = ht + tva;
  return { brut, remise, ht, tva, ttc };
}

// ---------------------------------------------------------------------------
// Contrôle des saisies : renvoie le message d'erreur, ou null si la valeur est acceptée
// ---------------------------------------------------------------------------
function verifierRemise(valeur) {
  if (typeof valeur !== "number" || !Number.isFinite(valeur)) return MESSAGE_REMISE_NEGATIVE;
  if (valeur < 0) return MESSAGE_REMISE_NEGATIVE;
  if (valeur > REMISE_MAX) return MESSAGE_REMISE_MAX;
  return null;
}

function verifierQuantite(valeur) {
  if (!Number.isInteger(valeur) || valeur < 1) return MESSAGE_QUANTITE;
  return null;
}

// ---------------------------------------------------------------------------
// État de l'application (chargé depuis le téléphone)
// ---------------------------------------------------------------------------
let devis = lireStockage(CLE_DEVIS, { lignes: [], remise: 0 });
if (!devis || !Array.isArray(devis.lignes)) devis = { lignes: [], remise: 0 };
devis.lignes = devis.lignes.filter((l) => trouverProduit(l.ref) && verifierQuantite(l.quantite) === null);
// Un devis enregistré avant cette règle peut contenir une remise devenue interdite : on la remet à 0.
if (verifierRemise(devis.remise) !== null) devis.remise = 0;

let visites = lireStockage(CLE_VISITES, []);
if (!Array.isArray(visites)) visites = [];

function enregistrerDevis() { ecrireStockage(CLE_DEVIS, devis); }

// ---------------------------------------------------------------------------
// Onglets
// ---------------------------------------------------------------------------
const TITRES = { catalogue: "Catalogue", devis: "Devis", visites: "Visites" };

function ouvrirOnglet(nom) {
  for (const cle of Object.keys(TITRES)) {
    document.getElementById("onglet-" + cle).hidden = cle !== nom;
    const bouton = document.getElementById("bouton-" + cle);
    if (cle === nom) bouton.setAttribute("aria-current", "page");
    else bouton.removeAttribute("aria-current");
  }
  document.getElementById("titre-onglet").textContent = TITRES[nom];
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Affichage : Catalogue
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Recherche dans le catalogue (par nom ou par référence)
// ---------------------------------------------------------------------------

// Met un texte en minuscules et sans accents : « Thé » devient « the »
function normaliserTexte(texte) {
  return texte.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// Affiche seulement les produits qui contiennent le texte recherché
function filtrerCatalogue(texte) {
  const cherche = normaliserTexte(texte.trim());
  let trouves = 0;
  document.querySelectorAll("#liste-produits .produit").forEach((li) => {
    const visible = li.dataset.recherche.includes(cherche);
    li.hidden = !visible;
    if (visible) trouves += 1;
  });
  const message = document.getElementById("aucun-produit");
  message.hidden = trouves > 0;
  message.textContent = "Aucun produit ne correspond à « " + texte.trim() + " ».";
  document.getElementById("effacer-recherche").hidden = texte === "";
}

function brancherRecherche() {
  const champ = document.getElementById("recherche-produit");
  champ.addEventListener("input", () => filtrerCatalogue(champ.value));
  document.getElementById("effacer-recherche").addEventListener("click", () => {
    champ.value = "";
    filtrerCatalogue("");
    champ.focus();
  });
  // Touche « Rechercher » du clavier : on referme le clavier pour voir les résultats
  champ.addEventListener("keydown", (e) => { if (e.key === "Enter") champ.blur(); });
  // Le champ reste visible sous l'en-tête quand on fait défiler la liste
  const entete = document.querySelector(".entete");
  const ajuster = () => document.documentElement.style.setProperty("--hauteur-entete", entete.offsetHeight + "px");
  ajuster();
  window.addEventListener("resize", ajuster);
}

function afficherCatalogue() {
  const liste = document.getElementById("liste-produits");
  liste.innerHTML = "";
  for (const produit of PRODUITS) {
    const li = document.createElement("li");
    li.className = "produit carte";
    li.dataset.recherche = normaliserTexte(produit.nom + " " + produit.ref);

    const image = document.createElement("span");
    image.className = "produit-image";
    image.setAttribute("aria-hidden", "true");
    image.textContent = produit.image;

    const infos = document.createElement("div");
    infos.className = "produit-infos";
    const ref = document.createElement("small");
    ref.textContent = produit.ref;
    const nom = document.createElement("strong");
    nom.textContent = produit.nom;
    const prix = document.createElement("span");
    prix.className = "prix";
    prix.textContent = formaterMontant(produit.prixCentimes) + " HT";
    infos.append(ref, nom, prix);

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton bouton-ajout";
    bouton.textContent = "+ Devis";
    bouton.setAttribute("aria-label", "Ajouter " + produit.nom + " au devis");
    bouton.addEventListener("click", () => ajouterAuDevis(produit.ref));

    li.append(image, infos, bouton);
    liste.append(li);
  }
}

// ---------------------------------------------------------------------------
// Devis
// ---------------------------------------------------------------------------
function ajouterAuDevis(ref) {
  const ligne = devis.lignes.find((l) => l.ref === ref);
  if (ligne) ligne.quantite += 1;
  else devis.lignes.push({ ref, quantite: 1 });
  enregistrerDevis();
  afficherDevis();
  afficherMessage(trouverProduit(ref).nom + " ajouté au devis");
}

function afficherDevis() {
  const liste = document.getElementById("lignes-devis");
  liste.innerHTML = "";

  for (const ligne of devis.lignes) {
    const produit = trouverProduit(ligne.ref);
    const li = document.createElement("li");
    li.className = "ligne carte";

    const haut = document.createElement("div");
    haut.className = "ligne-haut";
    const nom = document.createElement("strong");
    nom.textContent = produit.image + " " + produit.nom;
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.className = "bouton-lien";
    retirer.textContent = "Retirer";
    retirer.addEventListener("click", () => {
      devis.lignes = devis.lignes.filter((l) => l.ref !== ligne.ref);
      enregistrerDevis();
      afficherDevis();
    });
    haut.append(nom, retirer);

    const bas = document.createElement("div");
    bas.className = "ligne-bas";
    const pu = document.createElement("span");
    pu.textContent = formaterMontant(produit.prixCentimes) + " HT ×";
    const quantite = document.createElement("input");
    quantite.type = "number";
    quantite.inputMode = "numeric";
    quantite.min = "1";
    quantite.step = "1";
    quantite.value = ligne.quantite;
    quantite.setAttribute("aria-label", "Quantité de " + produit.nom);
    const totalLigne = document.createElement("span");
    totalLigne.className = "total-ligne";
    totalLigne.textContent = formaterMontant(produit.prixCentimes * ligne.quantite);
    const erreurQuantite = document.createElement("p");
    erreurQuantite.className = "erreur";
    erreurQuantite.setAttribute("role", "alert");
    erreurQuantite.hidden = true;
    quantite.addEventListener("input", () => {
      if (quantite.value === "" && quantite.validity.valid) return; // champ en cours de saisie
      const q = Number(quantite.value);
      const erreur = quantite.validity.badInput ? MESSAGE_QUANTITE : verifierQuantite(q);
      afficherErreur(quantite, erreurQuantite, erreur);
      if (erreur) return;   // quantité refusée : on garde l'ancienne
      ligne.quantite = q;
      totalLigne.textContent = formaterMontant(produit.prixCentimes * q);
      enregistrerDevis();
      afficherTotaux();
    });
    // En quittant le champ, il réaffiche la dernière quantité acceptée
    quantite.addEventListener("change", () => { quantite.value = ligne.quantite; });
    bas.append(pu, quantite, totalLigne);

    li.append(haut, bas, erreurQuantite);
    liste.append(li);
  }

  const vide = devis.lignes.length === 0;
  document.getElementById("devis-vide").hidden = !vide;
  document.getElementById("bloc-totaux").hidden = vide;
  document.getElementById("remise").value = devis.remise;

  const pastille = document.getElementById("pastille-devis");
  pastille.hidden = vide;
  pastille.textContent = devis.lignes.length;

  afficherTotaux();
}

function afficherTotaux() {
  const t = calculerDevis(devis.lignes, devis.remise);
  document.getElementById("total-brut").textContent = formaterMontant(t.brut);
  document.getElementById("total-remise").textContent = formaterMontant(-t.remise);
  document.getElementById("total-ht").textContent = formaterMontant(t.ht);
  document.getElementById("total-tva").textContent = formaterMontant(t.tva);
  document.getElementById("total-ttc").textContent = formaterMontant(t.ttc);
}

// ---------------------------------------------------------------------------
// Visites
// ---------------------------------------------------------------------------
function formaterDate(iso) {
  const [a, m, j] = iso.split("-");
  return j + "/" + m + "/" + a;
}

function dateDuJour() {
  const d = new Date();
  const mois = String(d.getMonth() + 1).padStart(2, "0");
  const jour = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + mois + "-" + jour;
}

function afficherVisites() {
  const liste = document.getElementById("liste-visites");
  liste.innerHTML = "";
  // Les plus récentes en premier
  const triees = [...visites].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  for (const visite of triees) {
    const li = document.createElement("li");
    li.className = "visite carte";

    const haut = document.createElement("div");
    haut.className = "ligne-haut";
    const titre = document.createElement("strong");
    titre.textContent = visite.client;
    const date = document.createElement("span");
    date.className = "date";
    date.textContent = formaterDate(visite.date);
    haut.append(titre, date);

    const cr = document.createElement("p");
    cr.textContent = visite.compteRendu;

    const supprimer = document.createElement("button");
    supprimer.type = "button";
    supprimer.className = "bouton-lien";
    supprimer.textContent = "Supprimer";
    supprimer.addEventListener("click", () => {
      if (!confirm("Supprimer la visite chez « " + visite.client + " » ?")) return;
      visites = visites.filter((v) => v.id !== visite.id);
      ecrireStockage(CLE_VISITES, visites);
      afficherVisites();
    });

    li.append(haut, cr, supprimer);
    liste.append(li);
  }
  document.getElementById("visites-vide").hidden = visites.length > 0;
}

function brancherFormulaireVisite() {
  const form = document.getElementById("form-visite");
  const champDate = document.getElementById("visite-date");
  champDate.value = dateDuJour();

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const client = document.getElementById("visite-client").value.trim();
    const compteRendu = document.getElementById("visite-cr").value.trim();
    const date = champDate.value;
    if (!client || !compteRendu || !date) {
      afficherMessage("Merci de remplir les trois champs.");
      return;
    }
    visites.push({ id: Date.now(), client, date, compteRendu });
    if (ecrireStockage(CLE_VISITES, visites)) {
      form.reset();
      champDate.value = dateDuJour();
      afficherVisites();
      afficherMessage("Visite enregistrée");
    } else {
      visites.pop();
    }
  });
}

// ---------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------
function demarrer() {
  document.getElementById("libelle-tva").textContent =
    "TVA " + String(TAUX_TVA * 100).replace(".", ",") + " %";

  document.querySelectorAll(".barre-onglets button").forEach((bouton) => {
    bouton.addEventListener("click", () => ouvrirOnglet(bouton.dataset.onglet));
  });

  const champRemise = document.getElementById("remise");
  const erreurRemise = document.getElementById("erreur-remise");
  champRemise.max = String(REMISE_MAX);
  champRemise.addEventListener("input", () => {
    const valeur = Number(String(champRemise.value).replace(",", "."));
    const erreur = champRemise.validity.badInput ? MESSAGE_REMISE_NEGATIVE : verifierRemise(valeur);
    afficherErreur(champRemise, erreurRemise, erreur);
    // Remise refusée : elle n'est pas appliquée, le devis repasse sans remise.
    devis.remise = erreur ? 0 : valeur;
    enregistrerDevis();
    afficherTotaux();
  });
  // En quittant le champ, il réaffiche la remise réellement appliquée
  champRemise.addEventListener("change", () => { champRemise.value = devis.remise; });

  document.getElementById("vider-devis").addEventListener("click", () => {
    if (!confirm("Vider tout le devis ?")) return;
    devis = { lignes: [], remise: 0 };
    enregistrerDevis();
    afficherDevis();
  });

  afficherCatalogue();
  brancherRecherche();
  afficherDevis();
  brancherFormulaireVisite();
  afficherVisites();
}

if (typeof document !== "undefined") demarrer();

// ---------------------------------------------------------------------------
// Mode hors ligne : démarre le service worker (fichier ./sw.js),
// qui garde une copie de l'appli dans le téléphone.
// ---------------------------------------------------------------------------
if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
  // Une copie de l'appli était déjà là : une nouvelle version vient d'être installée
  const avaitDejaUneVersion = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (avaitDejaUneVersion) afficherBandeauMiseAJour();
  });
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Pas de mode hors ligne possible (ex. fichier ouvert sans serveur) : l'appli marche quand même.
    });
  });
}

function afficherBandeauMiseAJour() {
  if (document.getElementById("bandeau-maj")) return;
  const bandeau = document.createElement("button");
  bandeau.id = "bandeau-maj";
  bandeau.type = "button";
  bandeau.className = "bandeau-maj";
  bandeau.textContent = "Nouvelle version disponible : touchez ici pour l'afficher";
  bandeau.addEventListener("click", () => window.location.reload());
  document.body.append(bandeau);
}
