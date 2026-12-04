# Atlas Terrain

Application web pour téléphone, destinée aux commerciaux terrain d'Atlas Distribution.
Elle fonctionne sans serveur ni compte. Toutes les données (devis en cours, visites) restent
dans le navigateur du téléphone.

## Les 3 onglets

| Onglet | Ce qu'on y fait |
|---|---|
| 📦 Catalogue | Voir les 10 produits (référence, nom, prix HT) et les ajouter au devis. |
| 🧾 Devis | Régler les quantités et la remise en %. On y lit le total HT, la TVA à 20 % et le total TTC. |
| 📝 Visites | Saisir le client, la date et le compte rendu, puis enregistrer. La liste s'affiche en dessous. |

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page : en-tête, les 3 onglets et la barre d'onglets en bas. |
| `style.css` | L'apparence, conçue d'abord pour un écran de téléphone. |
| `app.js` | Les produits, les calculs du devis et l'enregistrement des données. |
| `README.md` | Ce mode d'emploi. |

## Modifier les réglages

- **Taux de TVA** : dans `app.js`, ligne 4, `const TAUX_TVA = 0.20;`. C'est le seul endroit où il est défini.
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
- **En ligne** : publier les 4 fichiers dans le dossier `/atlas-terrain/` du site. Tous les liens sont relatifs, donc rien d'autre à régler.

Aucune ressource n'est chargée depuis Internet : ni police, ni bibliothèque, ni envoi de données.

## Limites à connaître

- Les données sont propres à **un téléphone et un navigateur**. Si on efface les données du navigateur, ou si on utilise la navigation privée, elles sont perdues.
- Il n'y a pas de synchronisation entre commerciaux.
- Pour ouvrir l'application **sans aucun réseau**, il faudrait ajouter un petit fichier de « mise en cache hors ligne ». C'est une amélioration possible.
- Tous les produits et exemples sont fictifs.
