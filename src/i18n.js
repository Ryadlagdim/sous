export const T = {
  fr: {
    app: 'Sous', tagline: 'Où part ton argent',
    overview: 'Aperçu', transactions: 'Dépenses', budget: 'Budget', insights: 'Analyse', settings: 'Réglages',
    income: 'Revenus', spent: 'Dépensé', left: 'Reste', salary: 'Salaire', add: 'Ajouter',
    expense: 'Dépense', incomeOne: 'Revenu', amount: 'Montant', category: 'Catégorie', note: 'Note (facultatif)', date: 'Date',
    save: 'Enregistrer', saveAnother: 'Enregistrer et ajouter', cancel: 'Annuler', delete: 'Supprimer', edit: 'Modifier',
    byCategory: 'Par catégorie', dailyTrend: 'Dépenses par jour', vsBudget: 'Budget vs réel', noData: 'Rien pour ce mois. Ajoute ta première dépense avec le bouton +.',
    noBudget: 'Fixe un budget par catégorie dans l’onglet Budget.', of: 'sur', total: 'Total',
    perDay: 'par jour', avgDay: 'Moyenne/jour', projected: 'Fin de mois estimée', safeDay: 'Dispo par jour', daysLeft: 'jours restants',
    searchPh: 'Chercher une dépense…', allCats: 'Toutes catégories', noResults: 'Aucun résultat.', thisMonth: 'ce mois',
    budgetTitle: 'Budget par catégorie', budgetHint: 'Mets 0 pour ne pas suivre une catégorie.', totalBudget: 'Budget total', unbudgeted: 'Non budgétisé',
    recurring: 'Dépenses récurrentes', recHint: 'Loyer, abonnements… ajoutées automatiquement chaque mois.', addRec: 'Ajouter une récurrente', dayOfMonth: 'Jour du mois', every: 'Chaque mois le', active: 'Active', noRec: 'Aucune dépense récurrente.',
    salarySetup: 'Salaire mensuel', salaryHint: 'Ajouté automatiquement chaque mois, tu peux le modifier ensuite.', salaryAmount: 'Montant du salaire', salaryDay: 'Jour de paie', source: 'Source (facultatif)', extraIncome: 'Revenu ponctuel',
    compare: 'Comparaison avec le mois précédent', trend6: '6 derniers mois', vsPrev: 'vs mois précédent', more: 'de plus', less: 'de moins', same: 'identique',
    language: 'Langue', currency: 'Devise', theme: 'Thème', auto: 'Auto', light: 'Clair', dark: 'Sombre',
    data: 'Tes données', privacy: 'Tout reste dans ce navigateur. Aucun serveur, aucun compte, aucune analyse. Fais des sauvegardes régulières : vider les données du navigateur efface tout.',
    exportJson: 'Sauvegarde (JSON)', exportCsv: 'Exporter (CSV)', importFile: 'Importer un fichier', wipe: 'Tout effacer', wipeConfirm: 'Effacer toutes les données de cette appli ? Cette action est définitive.',
    imported: 'Importé', skippedRows: (n) => (n === 1 ? 'ignorée' : 'ignorées'), importErr: 'Fichier invalide.', installHint: 'Installe l’appli : menu du navigateur > Ajouter à l’écran d’accueil.', loadDemo: 'Charger des données de démo', demoConfirm: 'Ajouter des données de démo à tes données actuelles ?',
    saved: 'Enregistré', deleted: 'Supprimé', undo: 'Annuler', invalidAmount: 'Montant invalide', fromRec: 'récurrente',
    newCat: 'Nouvelle catégorie', catName: 'Nom', catRemove: 'Supprimer cette catégorie ? Ses dépenses passent dans « Autre ».', manageCats: 'Catégories', setupTitle: 'Bienvenue 👋', setupText: 'Commence par ton salaire mensuel. Tu pourras tout changer ensuite.', start: 'Commencer', skip: 'Plus tard',
    prev: 'Mois précédent', next: 'Mois suivant', backup: 'Dernière sauvegarde', never: 'jamais', persist: 'Stockage protégé', 
    voiceNote: 'La dictée utilise le service vocal de ton navigateur, qui peut envoyer l’audio à son fournisseur. La saisie texte reste 100% locale.', voice: 'Dicter', scan: 'Scanner un reçu', gallery: 'Galerie', scanning: 'Lecture du reçu…', scanFail: 'Lecture impossible. Remplis à la main.', scanOk: 'Vérifie les champs lus sur le reçu.', keepReceipt: 'Garder le reçu dans le coffre (sur cet appareil)', merchant: 'Commerçant',
    receipts: 'Reçus', receiptsHint: 'Photos de reçus stockées uniquement sur cet appareil.', sortBy: 'Trier par', sDateDesc: 'Date (récent)', sDateAsc: 'Date (ancien)', sValDesc: 'Montant (haut)', sValAsc: 'Montant (bas)', sMerchant: 'Commerçant', allMonths: 'Tous les mois', noReceipts: 'Aucun reçu. Scanne-en un avec le bouton +.', storageUsed: 'Espace utilisé', compressAll: 'Compresser les reçus', quality: 'Qualité des photos', qLow: 'Légère (petite taille)', qMed: 'Moyenne', qHigh: 'Haute', linked: 'Lié à une dépense', unlinked: 'Pas de dépense liée', makeExpense: 'Créer la dépense', viewReceipt: 'Voir le reçu', removeReceipt: 'Retirer le reçu', receiptCount: (n) => (n === 1 ? 'reçu' : 'reçus'), compressed: 'Compressé', saved2: 'économisés', list: 'Liste',
    backupFull: 'Sauvegarde avec reçus', prefetch: 'Télécharger le scanner (usage hors ligne)', prefetchDone: 'Scanner prêt hors ligne', prefetching: 'Téléchargement…', offlineOk: 'Fonctionne hors ligne',
    day: 'Jour', today: 'Aujourd’hui', allowance: 'Budget du jour', dayLeft: 'Reste aujourd’hui', overBy: 'Dépassé de', streakLog: (n) => (n === 1 ? 'jour de suite saisi' : 'jours de suite saisis'), streakUnder: (n) => (n === 1 ? 'jour sous le budget' : 'jours sous le budget'), nothingDay: 'Aucune dépense ce jour.', noAllowance: 'Ajoute ton salaire ou un budget pour voir ton budget du jour.',
    remindLog: 'Tu n’as encore rien saisi aujourd’hui. Pense à noter tes dépenses.', backupDue: 'Pense à faire une sauvegarde (JSON).', backupNow: 'Sauvegarder',
    savings: 'Épargne', saveAside: 'Mettre de côté', withdraw: 'Retirer', savedMonth: 'Épargné ce mois', monthlyTarget: 'Objectif d’épargne mensuel', targetHint: 'Ce montant est réservé chaque mois : il baisse ton budget du jour.', toGo: 'Reste à épargner', totalSaved: 'Total épargné', savingsHistory: 'Historique', noSavings: 'Rien de côté pour l’instant. Mets un premier montant de côté.', forGoal: 'Pour l’objectif', noGoalOpt: 'Épargne libre', targetReached: 'Objectif du mois atteint 🎉', savedRate: 'du revenu', last6: '6 derniers mois', withdrawn: 'retiré', putAside: 'mis de côté', freeLeft: 'Libre après épargne', savedToast: 'Épargne enregistrée', exceedsTotal: 'Tu ne peux pas retirer plus que le total de cet objectif.',
    privacyOrigin: 'Ce lien est un site de démo qui partage son adresse github.io avec d’autres projets. Le stockage du navigateur est séparé par adresse, pas par projet. Pour tes vrais chiffres, fais des sauvegardes (JSON).',
    goals: 'Objectifs d’épargne', addGoal: 'Nouvel objectif', goalName: 'Nom', goalTarget: 'Montant cible', contribute: 'Ajouter', contributeAmt: 'Montant à ajouter', noGoals: 'Aucun objectif.', goalDone: 'Atteint', remaining: 'Reste',
    subsFound: 'Abonnements détectés', subsHint: 'Dépenses qui reviennent chaque mois au même prix.', makeRec: 'Rendre récurrent', noSubs: 'Rien de détecté pour l’instant.',
    report: 'Rapport du mois', copy: 'Copier', print: 'Imprimer', copied: 'Copié', topExp: 'Plus grosses dépenses', alertWarn: (c) => `${c} : 80% du budget atteint`, alertOver: (c) => `${c} : budget dépassé`,
    close: 'Fermer', confirm: 'Confirmer', recAdded: 'Récurrente ajoutée', fixedCosts: 'Charges fixes', variable: 'Variables', demoLoaded: 'Données de démo ajoutées', quickHint: 'Astuce : écris « 25 café » ou dicte-le',
    i_top: (p) => `Ton plus gros poste : ${p.cat} avec ${p.amount} (${p.pct}% des dépenses).`,
    i_left: (p) => `Il te reste ${p.amount} ce mois-ci, soit ${p.rate}% de tes revenus.`,
    i_over_income: (p) => `Tu as dépensé ${p.amount} de plus que tes revenus ce mois-ci.`,
    i_safe: (p) => (p.days === 1 ? `Tu peux dépenser ${p.amount} pour demain.` : `Tu peux dépenser ${p.amount} par jour pendant les ${p.days} jours restants.`),
    i_pace: (p) => `À ce rythme tu finis le mois à ${p.projected}, au-dessus de tes revenus (${p.income}).`,
    i_over_budget: (p) => `${p.cat} : budget dépassé de ${p.over}.`,
    i_near_budget: (p) => `${p.cat} : il ne reste que ${p.left} avant la limite.`,
    i_up: (p) => `${p.cat} a augmenté de ${p.pct}% (+${p.diff}) par rapport au mois dernier.`,
    i_down: (p) => `${p.cat} a baissé de ${p.pct}% (-${p.diff}) par rapport au mois dernier. Bien joué.`,
    i_peak: (p) => `Ton plus gros jour : le ${p.day} avec ${p.amount}.`,
    i_fixed: (p) => `Charges fixes (récurrentes) : ${p.amount}, soit ${p.pct}% de tes dépenses.`,
    title: 'Sous - où part ton argent', navMain: 'Navigation principale', emoji: 'Emoji',
    langHint: 'Par défaut, l’appli suit la langue de ton navigateur (français si elle n’est pas reconnue).',
    pause: 'en pause', monthsCount: (n) => `${n} mois`, searchReceiptsPh: 'Chercher un reçu…',
    prevDay: 'Jour précédent', nextDay: 'Jour suivant',
    storageFull: 'Stockage plein ou bloqué : fais une sauvegarde.', receiptNotSaved: 'Reçu non enregistré (stockage).',
    importReplace: 'Remplacer les données actuelles par cette sauvegarde ?', downloadFailed: 'Échec du téléchargement (connexion ?)',
    copyFailed: 'Copie impossible', goalDefault: 'Objectif',
  },
  en: {
    app: 'Sous', tagline: 'Where your money goes',
    overview: 'Overview', transactions: 'Spending', budget: 'Budget', insights: 'Insights', settings: 'Settings',
    income: 'Income', spent: 'Spent', left: 'Left', salary: 'Salary', add: 'Add',
    expense: 'Expense', incomeOne: 'Income', amount: 'Amount', category: 'Category', note: 'Note (optional)', date: 'Date',
    save: 'Save', saveAnother: 'Save and add another', cancel: 'Cancel', delete: 'Delete', edit: 'Edit',
    byCategory: 'By category', dailyTrend: 'Spending per day', vsBudget: 'Budget vs actual', noData: 'Nothing this month yet. Add your first expense with the + button.',
    noBudget: 'Set a budget per category in the Budget tab.', of: 'of', total: 'Total',
    perDay: 'per day', avgDay: 'Average/day', projected: 'Projected month end', safeDay: 'Safe per day', daysLeft: 'days left',
    searchPh: 'Search spending…', allCats: 'All categories', noResults: 'No results.', thisMonth: 'this month',
    budgetTitle: 'Budget per category', budgetHint: 'Use 0 to not track a category.', totalBudget: 'Total budget', unbudgeted: 'Not budgeted',
    recurring: 'Recurring expenses', recHint: 'Rent, subscriptions… added automatically every month.', addRec: 'Add a recurring expense', dayOfMonth: 'Day of month', every: 'Every month on day', active: 'Active', noRec: 'No recurring expenses.',
    salarySetup: 'Monthly salary', salaryHint: 'Added automatically every month. You can edit it afterwards.', salaryAmount: 'Salary amount', salaryDay: 'Pay day', source: 'Source (optional)', extraIncome: 'One-off income',
    compare: 'Compared with last month', trend6: 'Last 6 months', vsPrev: 'vs last month', more: 'more', less: 'less', same: 'same',
    language: 'Language', currency: 'Currency', theme: 'Theme', auto: 'Auto', light: 'Light', dark: 'Dark',
    data: 'Your data', privacy: 'Everything stays in this browser. No server, no account, no tracking. Back up regularly: clearing browser data erases everything.',
    exportJson: 'Backup (JSON)', exportCsv: 'Export (CSV)', importFile: 'Import a file', wipe: 'Erase everything', wipeConfirm: 'Erase all data in this app? This cannot be undone.',
    imported: 'Imported', skippedRows: (n) => (n === 1 ? 'skipped' : 'skipped'), importErr: 'Invalid file.', installHint: 'Install the app: browser menu > Add to Home Screen.', loadDemo: 'Load demo data', demoConfirm: 'Add demo data to your current data?',
    saved: 'Saved', deleted: 'Deleted', undo: 'Undo', invalidAmount: 'Invalid amount', fromRec: 'recurring',
    newCat: 'New category', catName: 'Name', catRemove: 'Delete this category? Its expenses move to "Other".', manageCats: 'Categories', setupTitle: 'Welcome 👋', setupText: 'Start with your monthly salary. You can change everything later.', start: 'Start', skip: 'Later',
    prev: 'Previous month', next: 'Next month', backup: 'Last backup', never: 'never', persist: 'Protected storage',
    voiceNote: 'Dictation uses your browser’s speech service, which may send audio to its provider. Typing stays 100% local.', voice: 'Dictate', scan: 'Scan a receipt', gallery: 'Gallery', scanning: 'Reading receipt…', scanFail: 'Could not read it. Fill in by hand.', scanOk: 'Check the fields read from the receipt.', keepReceipt: 'Keep the receipt in the vault (on this device)', merchant: 'Merchant',
    receipts: 'Receipts', receiptsHint: 'Receipt photos are stored only on this device.', sortBy: 'Sort by', sDateDesc: 'Date (newest)', sDateAsc: 'Date (oldest)', sValDesc: 'Amount (high)', sValAsc: 'Amount (low)', sMerchant: 'Merchant', allMonths: 'All months', noReceipts: 'No receipts yet. Scan one with the + button.', storageUsed: 'Space used', compressAll: 'Compress receipts', quality: 'Photo quality', qLow: 'Light (small size)', qMed: 'Medium', qHigh: 'High', linked: 'Linked to an expense', unlinked: 'No linked expense', makeExpense: 'Create the expense', viewReceipt: 'View receipt', removeReceipt: 'Remove receipt', receiptCount: (n) => (n === 1 ? 'receipt' : 'receipts'), compressed: 'Compressed', saved2: 'saved', list: 'List',
    backupFull: 'Backup with receipts', prefetch: 'Download the scanner (for offline use)', prefetchDone: 'Scanner ready offline', prefetching: 'Downloading…', offlineOk: 'Works offline',
    day: 'Day', today: 'Today', allowance: 'Daily allowance', dayLeft: 'Left today', overBy: 'Over by', streakLog: (n) => (n === 1 ? 'day in a row logged' : 'days in a row logged'), streakUnder: (n) => (n === 1 ? 'day under allowance' : 'days under allowance'), nothingDay: 'No spending this day.', noAllowance: 'Add your salary or a budget to see your daily allowance.',
    remindLog: 'You have not logged anything today yet. Remember to note your spending.', backupDue: 'Time for a backup (JSON).', backupNow: 'Back up',
    savings: 'Savings', saveAside: 'Put aside', withdraw: 'Withdraw', savedMonth: 'Saved this month', monthlyTarget: 'Monthly savings target', targetHint: 'This amount is set aside every month: it lowers your daily allowance.', toGo: 'Left to save', totalSaved: 'Total saved', savingsHistory: 'History', noSavings: 'Nothing set aside yet. Put aside a first amount.', forGoal: 'For goal', noGoalOpt: 'General savings', targetReached: 'Monthly target reached 🎉', savedRate: 'of income', last6: 'Last 6 months', withdrawn: 'withdrawn', putAside: 'put aside', freeLeft: 'Free after savings', savedToast: 'Savings saved', exceedsTotal: 'You cannot withdraw more than this goal holds.',
    privacyOrigin: 'This link is a demo site that shares its github.io address with other projects. Browser storage is separated per address, not per project. Back up (JSON) your real figures.',
    goals: 'Savings goals', addGoal: 'New goal', goalName: 'Name', goalTarget: 'Target amount', contribute: 'Add', contributeAmt: 'Amount to add', noGoals: 'No goals yet.', goalDone: 'Reached', remaining: 'Remaining',
    subsFound: 'Detected subscriptions', subsHint: 'Spending that repeats every month at the same price.', makeRec: 'Make recurring', noSubs: 'Nothing detected yet.',
    report: 'Month report', copy: 'Copy', print: 'Print', copied: 'Copied', topExp: 'Biggest expenses', alertWarn: (c) => `${c}: 80% of budget reached`, alertOver: (c) => `${c}: over budget`,
    close: 'Close', confirm: 'Confirm', recAdded: 'Recurring added', fixedCosts: 'Fixed costs', variable: 'Variable', demoLoaded: 'Demo data added', quickHint: 'Tip: type "25 coffee" or dictate it',
    i_top: (p) => `Your biggest category: ${p.cat} at ${p.amount} (${p.pct}% of spending).`,
    i_left: (p) => `You have ${p.amount} left this month, ${p.rate}% of your income.`,
    i_over_income: (p) => `You spent ${p.amount} more than your income this month.`,
    i_safe: (p) => (p.days === 1 ? `You can spend ${p.amount} tomorrow.` : `You can spend ${p.amount} per day for the ${p.days} days left.`),
    i_pace: (p) => `At this pace you end the month at ${p.projected}, above your income (${p.income}).`,
    i_over_budget: (p) => `${p.cat}: over budget by ${p.over}.`,
    i_near_budget: (p) => `${p.cat}: only ${p.left} left before the limit.`,
    i_up: (p) => `${p.cat} is up ${p.pct}% (+${p.diff}) from last month.`,
    i_down: (p) => `${p.cat} is down ${p.pct}% (-${p.diff}) from last month. Nice.`,
    i_peak: (p) => `Your biggest day: day ${p.day} with ${p.amount}.`,
    i_fixed: (p) => `Fixed (recurring) costs: ${p.amount}, ${p.pct}% of spending.`,
    title: 'Sous - where your money goes', navMain: 'Main navigation', emoji: 'Emoji',
    langHint: 'By default the app follows your browser language (French when it is not recognised).',
    pause: 'paused', monthsCount: (n) => `${n} month${n === 1 ? '' : 's'}`, searchReceiptsPh: 'Search receipts…',
    prevDay: 'Previous day', nextDay: 'Next day',
    storageFull: 'Storage full or blocked: make a backup.', receiptNotSaved: 'Receipt not saved (storage).',
    importReplace: 'Replace current data with this backup?', downloadFailed: 'Download failed (connection?)',
    copyFailed: 'Copy failed', goalDefault: 'Goal',
  },
};
export const LANGS = ['fr', 'en'];

/**
 * Which language to use for a browser language list (navigator.languages, most wanted first).
 * The first supported language wins; French when nothing matches or nothing is known.
 */
export function detectLang(navLanguages) {
  const list = Array.isArray(navLanguages) ? navLanguages : navLanguages ? [navLanguages] : [];
  for (const raw of list) {
    const code = String(raw || '').trim().toLowerCase();
    if (/^fr\b/.test(code)) return 'fr';
    if (/^en\b/.test(code)) return 'en';
  }
  return 'fr';
}

/** The saved choice wins; otherwise the browser decides. */
export function resolveLang(saved, navLanguages) {
  return LANGS.includes(saved) ? saved : detectLang(navLanguages);
}

export const MONTHS_SHORT = {
  fr: ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

export const MONTHS = {
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
