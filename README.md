# Sous - where your money goes

A private monthly salary and spending tracker. It runs in the browser, installs on your phone like an app, and works offline. **Your data never leaves your device**: no server, no account, no analytics, no external requests.

Live: https://ryadlagdim.github.io/sous/

## What it does

- **Fast entry**: the big `+` button, amount first, category chips (recent ones first), "25 café" style quick line, optional voice dictation. Installed app shortcuts: *Add expense* and *Scan receipt*.
- **Salary and months**: set your monthly salary once, it is added every month. One-off incomes too. Month navigation.
- **Where it goes**: spending by category (donut), per day (bars with your daily allowance line), budget vs actual per category, savings rate, projected month end (fixed costs are not extrapolated).
- **Day by day**: daily allowance, what is left today, a 7-day strip (green under, red over), streaks for days logged and days under allowance.
- **Budgets and alerts**: budget per category, a toast at 80% and when you go over.
- **Recurring expenses**: rent, subscriptions, added automatically on their day. A **subscription detector** suggests recurring costs it finds in your history.
- **Insights and comparison**: plain sentences ("Groceries is up 40%"), month vs previous month per category, 6-month trend, month report you can copy or print.
- **Savings**: a dedicated tab. Put money aside or withdraw (optionally for a goal), set a monthly savings target (it is reserved, so your daily allowance and "safe per day" shrink accordingly), progress for the month, total saved, 6-month bars, goals with progress, history you can undo.
- **Receipt scanner**: take or pick a photo, local OCR (Tesseract, bundled, French + English) reads amount, date and merchant, you confirm before saving. The photo is compressed and kept in an on-device **receipt vault** (or discarded, your choice).
- **Receipt vault**: gallery or list, search, filter by month and category, sort by date, amount or merchant, each receipt is linked to its expense, storage meter, one-tap recompression.
- **Backup**: JSON (data only), JSON with receipt images, CSV export, JSON/CSV import.
- **French and English everywhere**: every screen, tab, button, toast, error, receipt view, insight, month report and the README basics. Switch in Settings (*Auto / Français / English*). *Auto* follows the browser language and falls back to French when the browser asks for neither French nor English. The installed app's name and shortcuts follow the same choice. MAD by default (EUR, USD, GBP, CAD, AED, SAR, CHF, XOF, TND, DZD available), light/dark theme.

## Privacy

- The live link is a demo on `ryadlagdim.github.io`, an address shared with other projects of the same owner. Browser storage is separated per address (origin), not per project folder, so any script on that address could read it. Only the owner publishes there, and this app loads no outside code, but for real salary and receipts prefer your own isolated host (own domain or separate account) or back up often. A backup (JSON) is always one tap away in Settings.
- Data is stored in `localStorage` (entries) and `IndexedDB` (receipt images) of your browser. Nothing is uploaded.
- A strict Content-Security-Policy blocks any request to other sites.
- OCR runs fully in your browser from files in `vendor/`.
- Exception: **voice dictation** uses the browser's own speech service (Chrome and Safari send audio to Google or Apple). The app says so next to the microphone button. Typing is fully local.
- Browsers can erase site data (clearing data, low storage on iOS for sites you do not use). Make backups. The app asks for persistent storage and reminds you to back up.

## Install

- **Android (Chrome)**: open the link, menu, *Install app* (or *Add to Home screen*). Long-press the icon for the *Add expense* and *Scan receipt* shortcuts.
- **iPhone/iPad (Safari)**: open the link, Share, *Add to Home Screen*. Needs iOS 16.4+ for best offline/storage behaviour. iOS has no manifest shortcuts and no voice dictation in installed web apps.
- **Desktop (Chrome/Edge)**: install icon in the address bar.
- After the first visit it works offline. In Settings, *Download the scanner (for offline use)* caches the OCR files (about 5 MB) so scanning also works without a connection.

## Develop

```
npm test                       # 33 tests on the pure logic and the translations (node:test, no dependencies)
python3 -m http.server 8080    # then open http://localhost:8080
```

No build step, no dependencies. Files: `src/logic.js` (pure logic), `src/app.js` (UI), `src/vault.js` (receipts, compression, OCR), `src/i18n.js` (both languages, month names, language detection), `src/demo.js`, `sw.js` (offline), `manifest.webmanifest` (French) and `manifest.en.webmanifest`.

### Translations

All user-visible text lives in `src/i18n.js`: one `T.fr` and one `T.en` block with the same keys (a test fails if a key is missing on one side, or if `app.js` uses a key that does not exist). Dates, numbers and currency use `Intl` in the selected language. The saved choice is `settings.lang` (`null` = follow the browser, via `detectLang()`; French when the browser language is neither French nor English).

## En français

Suivi privé de salaire et de dépenses mensuelles. Il tourne dans le navigateur, s'installe sur le téléphone comme une appli et fonctionne hors ligne. **Tes données ne quittent jamais ton appareil** : pas de serveur, pas de compte, pas de statistiques, aucune requête externe.

En ligne : https://ryadlagdim.github.io/sous/

### Ce que ça fait

- **Saisie rapide** : le gros bouton `+`, le montant d'abord, des pastilles de catégories (les plus récentes en premier), une ligne du type « 25 café », dictée facultative. Une fois installée, l'appli a des raccourcis *Ajouter une dépense* et *Scanner un reçu*.
- **Salaire et mois** : tu règles ton salaire mensuel une fois, il est ajouté chaque mois. Revenus ponctuels aussi. Navigation d'un mois à l'autre.
- **Où part l'argent** : dépenses par catégorie (anneau), par jour (barres avec la ligne du budget du jour), budget vs réel par catégorie, taux d'épargne, fin de mois estimée (les charges fixes ne sont pas extrapolées).
- **Jour par jour** : budget du jour, ce qu'il reste aujourd'hui, une semaine en un coup d'œil (vert sous le budget, rouge au-dessus), séries de jours saisis et de jours sous le budget.
- **Budgets et alertes** : un budget par catégorie, une alerte à 80 % et un message quand tu dépasses.
- **Dépenses récurrentes** : loyer, abonnements, ajoutés tout seuls à leur date. Un **détecteur d'abonnements** propose celles qu'il repère dans ton historique.
- **Analyse et comparaison** : des phrases simples (« Courses a augmenté de 40 % »), mois courant vs mois précédent par catégorie, tendance sur 6 mois, rapport du mois à copier ou imprimer.
- **Épargne** : un onglet dédié. Mettre de côté ou retirer (éventuellement pour un objectif), un objectif d'épargne mensuel (réservé, donc le budget du jour et le « dispo par jour » baissent d'autant), la progression du mois, le total épargné, 6 mois en barres, des objectifs avec leur avancement, un historique qu'on peut annuler.
- **Scanner de reçus** : prends ou choisis une photo, l'OCR tourne sur l'appareil (Tesseract inclus, français + anglais), il lit le montant, la date et le commerçant, tu vérifies avant d'enregistrer. La photo est compressée et gardée dans un **coffre à reçus** sur l'appareil (ou jetée, à ton choix).
- **Coffre à reçus** : galerie ou liste, recherche, filtre par mois et par catégorie, tri par date, montant ou commerçant, chaque reçu relié à sa dépense, jauge d'espace utilisé, recompression en un geste.
- **Sauvegardes** : JSON (données seules), JSON avec les photos des reçus, export CSV, import JSON/CSV.
- **Français et anglais partout** : chaque écran, chaque message, chaque reçu, chaque analyse et le rapport du mois. Le choix est dans Réglages (*Auto / Français / English*) ; *Auto* suit la langue du navigateur et prend le français quand le navigateur ne demande ni français ni anglais. MAD par défaut (EUR, USD, GBP, CAD, AED, SAR, CHF, XOF, TND, DZD disponibles), thème clair/sombre.

### Confidentialité

- Le lien en ligne est une démo sur `ryadlagdim.github.io`, une adresse partagée avec d'autres projets du même propriétaire. Le stockage du navigateur est séparé par adresse, pas par dossier : n'importe quel script de cette adresse pourrait le lire. Seul le propriétaire publie là, et l'appli ne charge aucun code extérieur, mais pour de vrais salaires et de vrais reçus, préfère un hébergement isolé (ton domaine, un autre compte) ou fais des sauvegardes souvent. Une sauvegarde (JSON) est toujours à un geste dans Réglages.
- Les données sont dans le `localStorage` (écritures) et l'`IndexedDB` (photos des reçus) du navigateur. Rien n'est envoyé.
- Une Content-Security-Policy stricte bloque toute requête vers un autre site.
- L'OCR tourne entièrement dans le navigateur, avec les fichiers de `vendor/`.
- Exception : **la dictée** utilise le service vocal du navigateur (Chrome et Safari envoient l'audio à Google ou Apple). L'appli le dit à côté du micro. La saisie au clavier reste locale.
- Les navigateurs peuvent effacer les données d'un site (vider les données, manque de place sur iOS pour les sites peu utilisés). Fais des sauvegardes. L'appli demande un stockage persistant et te rappelle de sauvegarder.

### Installer

- **Android (Chrome)** : ouvre le lien, menu, *Installer l'application* (ou *Ajouter à l'écran d'accueil*). Un appui long sur l'icône donne les raccourcis *Ajouter une dépense* et *Scanner un reçu*.
- **iPhone/iPad (Safari)** : ouvre le lien, Partager, *Sur l'écran d'accueil*. iOS 16.4+ recommandé pour le hors ligne et le stockage. iOS ne propose pas les raccourcis du manifeste ni la dictée dans une appli web installée.
- **Ordinateur (Chrome/Edge)** : icône d'installation dans la barre d'adresse.
- Après la première visite, l'appli marche hors ligne. Dans Réglages, *Télécharger le scanner (usage hors ligne)* met en cache les fichiers de l'OCR (environ 5 Mo) pour scanner sans connexion.

### Développer

```
npm test                       # 33 tests sur la logique pure et les traductions (node:test, sans dépendances)
python3 -m http.server 8080    # puis ouvre http://localhost:8080
```

Pas d'étape de build, pas de dépendances. Fichiers : `src/logic.js` (logique pure), `src/app.js` (interface), `src/vault.js` (reçus, compression, OCR), `src/i18n.js` (les deux langues, noms des mois, détection de la langue), `src/demo.js`, `sw.js` (hors ligne), `manifest.webmanifest` (français) et `manifest.en.webmanifest`.

Tous les textes visibles sont dans `src/i18n.js` : un bloc `T.fr` et un bloc `T.en` avec les mêmes clés (un test échoue si une clé manque d'un côté, ou si `app.js` utilise une clé qui n'existe pas). Les dates, les nombres et la devise passent par `Intl` dans la langue choisie.

## Licenses

MIT for this project. Bundled in `vendor/tesseract/`: Tesseract.js (Apache-2.0), tesseract-core (Apache-2.0), traineddata for `eng` and `fra` from `@tesseract.js-data` (Apache-2.0).
