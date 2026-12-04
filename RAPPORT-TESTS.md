# Rapport de tests · Rencontres au bout du monde

Environnement : Google Chrome (moteur Chromium) piloté par Playwright, page ouverte en `file://` (comme un utilisateur qui double-clique sur `index.html`). Fenêtres testées : 1280×720, 900×500, mobile 844×390 (paysage, tactile) et 390×844 (portrait).

## 1. Partie complète jouée au clavier (`tests/playthrough.py`)

Un bot joue toute l'histoire avec de **vrais événements clavier** : il court, saute, grimpe, appuie sur E, utilise les pouvoirs et tape les réponses aux portes. Il ne téléporte jamais le personnage.

**Résultat : réussi, 13 salles sur 13, 53 vérifications, 0 erreur JavaScript, environ 5 min 10 s.** Journal complet : `tests/playthrough-report.txt`.

Vérifications principales, dans l'ordre de l'histoire :

- **Musée 2026.** Arrivée du minibus, entrée, lecture d'une carte `<article>` avec E (avec sa source). Marches `<li>`, lettres du `<h1>`, échelle `<ul>`, mezzanine, photo, portail.
- **Antarctique.** Le joueur contrôle bien le père. Banquise mobile, falaise de glace.
- **2006.** Interrupteur `<input type=checkbox>`, rebond sur le `<button>`, pont de données. Porte `<form>` ouverte avec « 2008 », fragment INTELLIGENCE.
- **2011.** Plateformes mobiles avec Ralenti, lasers. Démarche scientifique dans l'ordre, tiroir `<details>` déplié, traversée sur la planche.
- **2016.** 3 déchets `<span>`, marches recyclées, énergie éolienne choisie dans le `<select>`, ascenseur, falaise.
- **2020.** Couloir de contamination traversé avec le Bouclier, plan `<table>`, pont `<progress>` rempli en aidant 3 habitants.
- **2023.** Robot apaisé, **Kernel Panic** réparé, mur `<textarea>` devenu pont, double saut sur la corniche.
- **Clairière.** 5 fragments uniques. **Retour 2026 :** sortie du musée, carte trouvée dans les racines.
- **2046.** Indices 1 à 6, pont reconstruit par coopération, boue nettoyée. 3 énergies propres, pollution sous 20 % avec l'`<input type=range>`. Drones apaisés devenus plateformes, robots chasseurs apaisés.
- **Laboratoire.** Code 2026, révélation, **écran de victoire « Retrouvailles »**.

## 2. Fonctionnalités (`tests/features.py`) : 15 / 15

| Test | Résultat |
|---|---|
| Pas de bouton « Continuer » sans sauvegarde | ✔ |
| « Continuer » après rechargement de la page | ✔ |
| Reprise au bon niveau, au bon drapeau, avec fragments et personnage | ✔ |
| Pause (P), temps de jeu figé, reprise (Échap) | ✔ ✔ ✔ |
| Mode inspecteur (I) et infobulle de balise | ✔ |
| Pouvoir Ralenti (1) | ✔ |
| Toujours posé sur le sol après redimensionnement (collisions recalculées) | ✔ |
| Bouton « Réduire les animations » | ✔ |
| Salle des collections : 29 cartes, dont 4 imaginaires | ✔ |
| Mobile : commandes tactiles visibles, ▶ déplace, ▲ fait sauter | ✔ ✔ ✔ |
| Conseil « mode paysage » en portrait | ✔ |

## 3. Chargement et rendu (`tests/smoke.py`, `tests/tour.py`)

- Chargement en `file://` : aucune requête échouée, aucune erreur ni avertissement dans la console.
- Captures de chaque salle à plusieurs positions de caméra (`tests/shots/`) : décors distincts par époque, aucun élément hors cadre ni superposé de façon gênante.

## 4. Bugs trouvés par les tests et corrigés

1. Le rebond du ressort `<button>` était raccourci quand on relâchait la touche de saut : le serveur de 2006 était inaccessible.
2. La variable CSS `--plank` n'était pas appliquée (`Object.assign` sur `style`) : la planche du tiroir était trop courte.
3. Le `<dialog>` volait le focus : E ne faisait plus avancer les dialogues.
4. E devant le `<textarea>`, le `<select>` ou le `<input type=range>` appelait le gestionnaire au lieu de donner le focus.
5. Un élément révélé en cours de partie (portail vers 2046) restait ignoré par le moteur.
6. La reprise d'une sauvegarde après la récupération de la carte laissait le portail de 2046 verrouillé.
7. Le décor de l'écran d'accueil écrasait la sauvegarde : « Continuer » repartait du début.
8. L'attribut `hidden` du bouton « Continuer » était annulé par le CSS.
9. Les cartes du musée, accrochées au mur, étaient hors de portée de la touche E.
10. Géométrie rééquilibrée : caisse de 2016 trop haute, sortie du couloir de 2020 trop étroite pour sauter, plateformes de 2011 trop exigeantes, machines de coopération hors de portée.
11. Ajout de la montée automatique des petites marches (≤ 44 px).
12. Une cinématique interrompue par un changement de salle ne laisse plus le héros invisible.

## 5. Limites connues

- **Navigateurs.** Les tests automatisés tournent sous Chromium. Firefox et Safari n'ont pas été testés automatiquement. Les fonds de quatre salles (CSS de l'agent C) utilisent `:has()` (Firefox 121+, Safari 15.4+). Sans `:has()`, le fond par défaut de l'époque s'affiche, et le jeu reste jouable.
- **`<select>` au clavier sur macOS.** Les flèches ouvrent le menu natif au lieu de changer directement la valeur. Le choix à la souris ou au doigt fonctionne partout.
- **Difficulté.** Les lasers de 2011 et les débris de 2046 demandent un peu de timing. Le bot y perd parfois un cœur, ce qui est voulu. Le Bouclier et le Ralenti facilitent ces passages.
- **Son.** Le jeu n'a pas de musique, seulement des effets sonores discrets synthétisés en WebAudio. Le navigateur exige un premier clic avant d'activer le son.
- **Performance.** Les effets du Kernel Panic et du Ralenti utilisent des filtres CSS, qui peuvent ralentir les machines très modestes. Le bouton ◐ les supprime.
- **Sauvegarde.** Elle est locale à chaque navigateur (`localStorage`). En navigation privée, elle peut ne pas persister, et le jeu continue sans elle.
