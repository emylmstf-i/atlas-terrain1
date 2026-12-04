# Atlas Terrain

Application web pour téléphone, destinée aux commerciaux terrain d'Atlas Distribution.
Elle fonctionne sans serveur ni compte. Toutes les données (devis en cours, visites) restent
dans le navigateur du téléphone.

## Les 3 onglets

| Onglet | Ce qu'on y fait |
|---|---|
| 📦 Catalogue | Voir les 10 produits (référence, nom, prix HT), les retrouver avec la recherche (par nom ou référence, sans tenir compte des majuscules ni des accents) et les ajouter au devis. |
| 🧾 Devis | Régler les quantités et la remise en %. On y lit le total HT, la TVA à 20 % et le total TTC. |
| 📝 Visites | Saisir le client, la date et le compte rendu, puis enregistrer. La liste s'affiche en dessous. |

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page : en-tête, les 3 onglets et la barre d'onglets en bas. |
| `style.css` | L'apparence, conçue d'abord pour un écran de téléphone. |
| `app.js` | Les produits, les calculs du devis et l'enregistrement des données. |
| `README.md` | Ce mode d'emploi. |
| `manifest.json`, `sw.js`, icônes | L'installation sur téléphone et le mode hors ligne (voir plus bas). |

## Modifier les réglages

- **Taux de TVA** : dans `app.js`, ligne 4, `const TAUX_TVA = 0.20;`. C'est le seul endroit où il est défini.
- **Remise maximale** : dans `app.js`, ligne 7, `const REMISE_MAX = 15;`. Au-delà, la remise est refusée avec un message. Les remises négatives et les quantités nulles, négatives ou à virgule sont aussi refusées.
- **Produits** : dans `app.js`, la liste `PRODUITS`. Les prix y sont écrits en centimes : `4500` = 45,00 MAD.

## Règle de calcul

Les montants sont arrondis au centime à chaque étape, dans cet ordre :

1. Sous-total HT = somme des (prix × quantité)
2. Remise = sous-total × % de remise, arrondie au centime
3. Total HT = sous-total − remise
4. TVA = total HT × 20 %, arrondie au centime
5. Total TTC = total HT + TVA

Les calculs se font en centimes (nombres entiers), ce qui évite les erreurs de virgule de l'ordinateur.

## Ouvrir l'application

- **Sur un ordinateur** : double-cliquer sur `index.html`.
- **En ligne** : publier tous les fichiers de la racine dans un dossier du site (par exemple GitHub Pages : `https://emylmstf-i.github.io/atlas-terrain1/`). Tous les liens sont relatifs, donc rien d'autre à régler.

Aucune ressource n'est chargée depuis Internet : ni police, ni bibliothèque, ni envoi de données.

## Appli installable et hors ligne

| Fichier | Rôle |
|---|---|
| `manifest.json` | La « carte d'identité » de l'appli : nom, couleurs, icônes. Le téléphone s'en sert pour proposer l'installation et ouvrir l'appli en plein écran. |
| `sw.js` | Le « service worker » : il garde une copie de tous les fichiers dans le téléphone, pour que l'appli marche en mode avion. |
| `icon-192.png`, `icon-512.png` | Les icônes de l'appli. |
| `icon-maskable-512.png` | L'icône avec marges, qu'Android peut découper en rond. |
| `apple-touch-icon.png` | L'icône pour l'écran d'accueil de l'iPhone. |

Le mode hors ligne ne marche que lorsque l'appli est publiée sur un site en `https://`, comme GitHub Pages. Il ne marche pas en double-cliquant sur le fichier.

### Installer l'appli

- **Android (Chrome)** : ouvrir l'adresse de l'appli, puis menu **⋮** → **Installer l'application** (ou **Ajouter à l'écran d'accueil**).
- **iPhone (Safari)** : ouvrir l'adresse de l'appli dans **Safari**, puis bouton **Partager** (carré avec une flèche vers le haut) → **Sur l'écran d'accueil** → **Ajouter**.

### Publier une mise à jour

1. Modifier les fichiers de l'appli.
2. Dans `sw.js`, en haut du fichier, **augmenter le numéro de version** : `"atlas-v1"` devient `"atlas-v2"`, puis `"atlas-v3"`, etc.
3. Si un fichier a été ajouté à l'appli, l'ajouter aussi à la liste `FICHIERS_APPLI` dans `sw.js`.

À l'ouverture suivante, avec du réseau, le téléphone télécharge la nouvelle version. Un bandeau jaune « Nouvelle version disponible » s'affiche alors : le toucher suffit pour afficher la nouvelle version. L'ancienne copie est supprimée automatiquement. Les devis et les visites enregistrés ne sont pas touchés.

## Limites à connaître

- Les données sont propres à **un téléphone et un navigateur**. Si on efface les données du navigateur, si on désinstalle l'appli ou si on utilise la navigation privée, elles sont perdues.
- Il n'y a pas de synchronisation entre commerciaux.
- La toute première ouverture doit se faire avec du réseau. Ensuite, l'appli marche en mode avion.
- Tous les produits et exemples sont fictifs.
