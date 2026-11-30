"use strict";

// =====================================================================
// NUMÉRO DE VERSION DE L'APPLI
// À AUGMENTER À CHAQUE MISE À JOUR (atlas-v1 -> atlas-v2 -> atlas-v3...).
// C'est ce changement qui dit aux téléphones de télécharger la nouvelle version.
// =====================================================================
const VERSION_CACHE = "atlas-v1";

// Tous les fichiers de l'appli, gardés dans le téléphone pour le mode avion.
// Chemins relatifs : ils fonctionnent quel que soit le dossier de publication.
// Si vous ajoutez un fichier à l'appli, ajoutez-le aussi à cette liste.
const FICHIERS_APPLI = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./apple-touch-icon.png"
];

// 1. Installation : on télécharge et on range tous les fichiers dans le cache.
self.addEventListener("install", (evenement) => {
  evenement.waitUntil(
    caches.open(VERSION_CACHE)
      // cache: "reload" force le téléchargement de la version la plus récente
      .then((cache) => cache.addAll(FICHIERS_APPLI.map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

// 2. Activation : on supprime les anciennes versions du cache.
self.addEventListener("activate", (evenement) => {
  evenement.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(
        noms
          .filter((nom) => nom.startsWith("atlas-") && nom !== VERSION_CACHE)
          .map((nom) => caches.delete(nom))
      ))
      .then(() => self.clients.claim())
  );
});

// 3. Chaque fois que l'appli demande un fichier : on répond avec la copie
//    gardée dans le téléphone. Sans copie, on essaie Internet.
self.addEventListener("fetch", (evenement) => {
  const requete = evenement.request;
  if (requete.method !== "GET") return;
  if (new URL(requete.url).origin !== self.location.origin) return;

  // (caches.match ne recrée jamais un cache supprimé, contrairement à caches.open)
  const options = { cacheName: VERSION_CACHE, ignoreSearch: true };
  evenement.respondWith((async () => {
    const copie = await caches.match(requete, options);
    if (copie) return copie;
    try {
      return await fetch(requete);
    } catch (erreur) {
      // Hors ligne : pour l'ouverture d'une page, on renvoie l'appli elle-même.
      if (requete.mode === "navigate") {
        const accueil = await caches.match("./index.html", options);
        if (accueil) return accueil;
      }
      throw erreur;
    }
  })());
});
