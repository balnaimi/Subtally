// Shared locale bundle (renderer translations + main-process UI strings + currency labels).
// UI strings for English. Arabic lives only in locale modules —
// never in component code.
const en = {
  app: {
    title: 'Subtally',
    tagline: 'Subscriptions, tallied.',
    subtitle: 'Subscriptions & payments tracker'
  },
  nav: {
    home: 'Home',
    primary: 'Primary navigation',
    accounts: 'Accounts',
    payments: 'Payments',
    insights: 'Insights',
    add: 'Add',
    categories: 'Categories',
    stats: 'Statistics',
    settings: 'Settings',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
    arabic: 'Arabic',
    english: 'English'
  },
  common: {
    listSeparator: ', ',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    back: 'Back',
    search: 'Search',
    loading: 'Loading…',
    error: 'Error',
    yes: 'Yes',
    no: 'No',
    ok: 'OK',
    close: 'Close',
    actions: 'Actions',
    details: 'Details',
    none: 'None',
    all: 'All',
    confirm: 'Confirm',
    create: 'Create',
    copy: 'Copy',
    copied: 'Copied',
    name: 'Name',
    email: 'Email',
    status: 'Status',
    saved: 'Saved'
  },
  confirmDialog: {
    deleteTitle: 'Confirm deletion',
    pinRemoveTitle: 'Remove saved lock PIN'
  },
  errorBoundary: {
    title: 'An unexpected error occurred in the interface',
    hint: 'You can reload the app. If the error keeps happening after updating, restart the program.',
    reload: 'Reload'
  },
  paymentCatalog: {
    services: {
      PAYPAL: 'PayPal',
      STRIPE: 'Stripe',
      APPLE_PAY: 'Apple Pay',
      GOOGLE_PAY: 'Google Pay',
      AMAZON_PAY: 'Amazon Pay',
      SAMSUNG_PAY: 'Samsung Pay',
      SKRILL: 'Skrill',
      NETELLER: 'Neteller',
      WISE: 'Wise (TransferWise)',
      REVOLUT: 'Revolut',
      PAYONEER: 'Payoneer',
      MADA_PAY: 'Mada',
      STC_PAY: 'STC Pay',
      OTHER: 'Other / Manual'
    },
    brands: {
      VISA: 'Visa',
      MASTERCARD: 'Mastercard',
      AMEX: 'American Express',
      DISCOVER: 'Discover',
      MADA: 'Mada',
      DINERS: 'Diners Club',
      JCB: 'JCB',
      UNIONPAY: 'UnionPay',
      OTHER: 'Other'
    }
  },
  electron: {
    menuCut: 'Cut',
    menuCopy: 'Copy',
    menuPaste: 'Paste',
    menuSelectAll: 'Select All',
    backupSaveTitle: 'Save full backup',
    backupOpenTitle: 'Restore backup',
    diagnosticsSaveTitle: 'Save diagnostics report',
    fatalStartupTitle: 'Could not start Subtally',
    fatalStartupBody:
      '{{detail}}\n\nYour data is usually stored here (not removed by app updates):\n{{dbPath}}'
  },
  errors: {
    generic: 'Something went wrong. Try again or restart the app.',
    noDatabase: 'The database is not ready yet. Restart the app.',
    noWindow: 'The app window is not available.',
    noBackupDir: 'Choose a backup folder first.',
    badPin: 'PIN must be at least 4 digits.',
    database: 'Could not save to the database. Try again.',
    network: 'Could not reach the network. Check your connection.',
    updateCheckFailed: 'Could not check for updates.',
    backupInvalidFile: 'This backup file is invalid or corrupted.',
    backupUnsupportedVersion: 'This backup version is not supported by the app.',
    backupCorruptRow: 'The backup file contains invalid data.',
    backupImportInvalid: 'Invalid restore options.',
    backupMissingSource: 'No backup file was selected.',
    backupPassphrase: 'This backup is encrypted. Enter its passphrase to continue.',
    snapshotInvalid: 'That recovery copy was not written by this app.',
    snapshotMissing: 'That recovery copy no longer exists.'
  },
  home: {
    title: 'Home',
    subtitle: 'A quick overview of your account stats and payments',
    tabGeneral: 'General stats',
    tabDue: 'Upcoming due dates',
    tabPayments: 'Payment methods & cards',
    paymentMethodsSection: 'Payment methods & wallets',
    cardsSection_one: 'Card ({{count}})',
    cardsSection_zero: 'Cards ({{count}})',
    cardsSection_two: 'Cards ({{count}})',
    cardsSection_few: 'Cards ({{count}})',
    cardsSection_many: 'Cards ({{count}})',
    cardsSection_other: 'Cards ({{count}})',
    paidLastMonth: 'Paid last month',
    projectedNextMonth: 'Projected next month',
    noLinkedCard: 'No linked card',
    recentPayments: 'Recent payments',
    noRecentPayments: 'No payments recorded yet.',
    paymentViaUnknown: 'Unspecified payment method',
    onlineAccounts: 'My online accounts',
    onlineAccountsHint: 'All your site accounts — free or paid — in one place.',
    attentionBannerTitle: 'Payment confirmation needed (due date reached)',
    attentionMore_one: 'and {{count}} more — see «My Accounts»',
    attentionMore_zero: 'and {{count}} more — see «My Accounts»',
    attentionMore_two: 'and {{count}} more — see «My Accounts»',
    attentionMore_few: 'and {{count}} more — see «My Accounts»',
    attentionMore_many: 'and {{count}} more — see «My Accounts»',
    attentionMore_other: 'and {{count}} more — see «My Accounts»',
    nearestDue: 'Next due',
    recentAdded: 'Recently added',
    markPaid: 'Mark paid',
    markPaidErrorTitle: 'Payment was not saved',
    markPaidErrorBody: 'Could not write to the database. Try again or restart the program. Reason:',
    noDueSoon: 'No upcoming due dates in the list yet.',
    statsCashflowHint:
      'The amounts below are the sum of expected payment dates in each period (each full payment in its month, not spread across other months). For yearly/monthly calendar views and year-over-year comparisons from actual payments, use the «Spending & Calendar» page.',
    cardsCount: 'Number of cards',
    nearestCardExpiry: 'Nearest expiry',
    cardsExpiringSoon: 'Expiring soon (3 months)',
    cardsExpiringSoonHint: 'Cards that need renewal or an update in payment methods',
    cardsExpiredCount: 'Expired cards',
    noCards: 'No cards recorded yet.',
    allCardsExpired: 'All recorded cards are expired — review payment methods.',
    dueTodayTitle: 'Needs payment today',
    dueTodayCount_one: '{{count}} account reached its due date',
    dueTodayCount_zero: '{{count}} accounts reached their due date',
    dueTodayCount_two: '{{count}} accounts reached their due date',
    dueTodayCount_few: '{{count}} accounts reached their due date',
    dueTodayCount_many: '{{count}} accounts reached their due date',
    dueTodayCount_other: '{{count}} accounts reached their due date',
    dueTodayView: 'View all due',
    welcomeHint: 'Your digital accounts — websites and apps — at a glance.',
    statActive: 'Active accounts',
    statDueMonth: 'Due this month',
    cashflowTitle: 'Cash flow summary',
    cashflowHint: 'Due totals by payment schedule in your primary currency.',
    cashflowPeriod: 'This month',
    cashflowPaid: 'Due this month',
    cashflowRemaining: 'Next month',
    cashflowSpent: 'Next 30 days',
    actionsTitle: 'Needs your attention',
    actionsSubtitle: 'Payments to confirm, upcoming due dates, and card renewals.',
    actionsEmpty: 'All clear — nothing needs action right now.',
    recentAccountsTitle: 'Recently added accounts',
    recentAccountsSubtitle: 'The latest accounts you added to the app.',
    recentAccountsEmpty: 'No accounts yet — add your first account.',
    addedOn: 'Added {{date}}',
    dueSoonLine: 'Due {{date}}',
    cardExpiryLine: 'Card expiring soon — review payment methods',
    cardLinkedAccounts: 'Linked accounts: {{names}}',
    trialEndingLine: 'Trial ends {{date}}',
    pinnedAccountsTitle: 'Pinned accounts',
    pinnedAccountsSubtitle: 'Quick access to accounts you chose to show on Home.',
    addAccount: 'Add account',
    viewAccounts: 'All accounts',
    viewInsights: 'Spending & calendar',
    viewPayments: 'Payment methods',
    statDue30: 'Due in 30 days',
    topCategories: 'Top categories this month',
    paymentsSnapshot: 'Payment methods',
    paymentsEmpty: 'No payment methods yet.',
    budgetAdjust: 'Adjust budget'
  },
  layout: {
    desktopOnly: 'Desktop app',
    darkMode: 'Dark mode',
    systemOk: 'All systems operational',
    autoBackupStatusReady: 'Auto-backup ready',
    autoBackupStatusRunning: 'Backing up…',
    autoBackupStatusOk: 'Backup saved',
    autoBackupStatusError: 'Backup failed'
  },
  list: {
    statusPaused: 'Paused',
    title: 'All accounts',
    subtitle: 'All active accounts — paid or currently free.',
    recordKind: 'Payment status',
    recordKindAll: 'All',
    recordKindPaid: 'Paid',
    recordKindFree: 'Currently free',
    filtersToggle: 'Filter & sort options',
    filtersToggleHint: 'Tap to collapse or expand',
    filtersPanelHint: 'The view updates automatically; «Refresh list» to fetch immediately.',
    filterCategory: 'Category',
    filterTag: 'Tag',
    filterCurrency: 'Currency',
    dueSoon: 'Due within 30 days',
    filterStatusAll: 'All statuses',
    filterStatusDueSoon: 'Due soon',
    filterStatusOverdue: 'Overdue',
    statusActive: 'Active',
    summaryActive: 'Active',
    summaryDueSoon: 'Due soon',
    summaryOverdue: 'Overdue',
    name: 'Name',
    showingOf: 'Showing {{shown}} of {{total}}',
    loadMore: 'Show more',
    colAccount: 'Account',
    colPayDue: 'Payment & due date',
    colStatus: 'Status',
    nextDue: 'Next due',
    amount: 'Amount',
    amountAndApprox: 'Amount & estimate ({{code}})',
    qar: 'In primary currency (approx.)',
    primaryApprox: 'Approx. ({{code}})',
    billing: 'Payment type',
    billingAndPeriod: 'Billing & period',
    period: {
      day: 'Daily',
      everyDays_one: 'Daily — every {{count}} day',
      everyDays_zero: 'Daily — every {{count}} days',
      everyDays_two: 'Daily — every {{count}} days',
      everyDays_few: 'Daily — every {{count}} days',
      everyDays_many: 'Daily — every {{count}} days',
      everyDays_other: 'Daily — every {{count}} days',
      everyWeeks_one: 'Weekly — every {{count}} week',
      everyWeeks_zero: 'Weekly — every {{count}} weeks',
      everyWeeks_two: 'Weekly — every {{count}} weeks',
      everyWeeks_few: 'Weekly — every {{count}} weeks',
      everyWeeks_many: 'Weekly — every {{count}} weeks',
      everyWeeks_other: 'Weekly — every {{count}} weeks',
      everyMonths_one: 'Monthly — every {{count}} month',
      everyMonths_zero: 'Monthly — every {{count}} months',
      everyMonths_two: 'Monthly — every {{count}} months',
      everyMonths_few: 'Monthly — every {{count}} months',
      everyMonths_many: 'Monthly — every {{count}} months',
      everyMonths_other: 'Monthly — every {{count}} months',
      everyYears_one: 'Yearly — every {{count}} year',
      everyYears_zero: 'Yearly — every {{count}} years',
      everyYears_two: 'Yearly — every {{count}} years',
      everyYears_few: 'Yearly — every {{count}} years',
      everyYears_many: 'Yearly — every {{count}} years',
      everyYears_other: 'Yearly — every {{count}} years'
    },
    category: 'Category',
    empty: 'No accounts yet. Add from «Add» or from My Accounts.',
    domain: 'Domain',
    applyFilters: 'Refresh list',
    searchPlaceholder: 'Name, site, email address, notes, or tags…',
    searchSlashHint: 'Keyboard shortcut: / to focus here',
    sortBy: 'Sort by',
    sortDirectionShort: 'Direction',
    sort: {
      nextDue: 'Due date',
      title: 'Title',
      category: 'Category',
      amount: 'Amount',
      primary: 'Primary currency estimate',
      qar: 'Primary currency',
      asc: 'Ascending',
      desc: 'Descending'
    }
  },
  cancelled: {
    title: 'Accounts deleted from sites',
    subtitle:
      'Accounts you cancelled or deleted from the service — you can no longer sign in on the site. Reactivating means the account works again.',
    backToActive: '← Active accounts',
    empty: 'No deleted accounts at the moment.',
    reactivate: 'Reactivate account',
    markedOn: 'Deleted from site on {{date}}'
  },
  platform: {
    website: 'Website',
    app: 'App',
    both: 'Website & app'
  },
  billing: {
    one_time: 'One-time payment',
    recurring: 'Recurring',
    free_account: 'Account with no payment currently'
  },
  accounts: {
    title: 'My accounts',
    subtitle:
      'Websites and apps — email address, phone, or username for each account. No passwords stored.',
    addCta: '+ Add account',
    tabActive: 'Active accounts',
    tabDeleted: 'Deleted from sites',
    filterAll: 'All',
    filterFree: 'Free',
    filterPaid: 'Paid',
    statusFree: 'Free',
    statusRecurring: 'Recurring payment',
    statusOneTime: 'One-time payment',
    colPayment: 'Payment',
    searchExplain: 'Search by name, link, email address, phone, username, or account holder.',
    searchPlaceholder: 'Example: netflix.com or service name…',
    filterByEmail: 'Filter by email address',
    allEmails: 'All email addresses',
    filterByHolder: 'Filter by account holder',
    allHolders: 'All account holders',
    addFromClipboard: 'Add from clipboard',
    emailMatchCount_one: '{{count}} account uses {{email}}',
    emailMatchCount_zero: '{{count}} accounts use {{email}}',
    emailMatchCount_two: '{{count}} accounts use {{email}}',
    emailMatchCount_few: '{{count}} accounts use {{email}}',
    emailMatchCount_many: '{{count}} accounts use {{email}}',
    emailMatchCount_other: '{{count}} accounts use {{email}}',
    searchResultCount_one: '{{count}} result',
    searchResultCount_zero: '{{count}} results',
    searchResultCount_two: '{{count}} results',
    searchResultCount_few: '{{count}} results',
    searchResultCount_many: '{{count}} results',
    searchResultCount_other: '{{count}} results',
    noSearchResults: 'No results for this search or filter.',
    clearFilters: 'Clear search & filter',
    empty: 'No online accounts yet.',
    colSite: 'Site / service',
    colEmail: 'Email address',
    colPurpose: 'Notes',
    incompleteBanner_one:
      '{{count}} account is missing an email address, phone, or username — complete login details.',
    incompleteBanner_zero:
      '{{count}} accounts are missing an email address, phone, or username — complete login details.',
    incompleteBanner_two:
      '{{count}} accounts are missing an email address, phone, or username — complete login details.',
    incompleteBanner_few:
      '{{count}} accounts are missing an email address, phone, or username — complete login details.',
    incompleteBanner_many:
      '{{count}} accounts are missing an email address, phone, or username — complete login details.',
    incompleteBanner_other:
      '{{count}} accounts are missing an email address, phone, or username — complete login details.',
    incompleteFilter: 'Incomplete',
    filterPlatform: 'Account type',
    filterPlatformAll: 'All types',
    pin: 'Pin',
    unpin: 'Unpin',
    pinnedBadge: 'Pinned',
    pinToHomeLabel: 'Show on Home page',
    pinToHomeHint: 'This account appears under «Pinned accounts» on Home for quick access.',
    pinToHomeShort: 'Home',
    mergeSectionTitle: 'Similar accounts',
    mergeSectionHint:
      'If this is a duplicate account, merge it here — payments move over, missing details combine, then the duplicate is removed.',
    mergeIntoThis: 'Merge into this account',
    mergeConfirmTitle: 'Merge two accounts',
    mergeConfirmBody:
      '«{{merge}}» will be merged into «{{keep}}», payments moved, and the duplicate deleted. This cannot be undone.',
    mergeConfirmBtn: 'Yes, merge'
  },
  trash: {
    title: 'Trash',
    tab: 'Trash',
    subtitle: 'Deleted accounts stay here for 30 days. Restore one, or remove it for good.',
    empty: 'Trash is empty.',
    kindAccount: 'Account',
    deletedAt: 'Deleted {{date}}',
    expiresAt: 'Kept until {{date}}',
    restore: 'Restore',
    deleteForever: 'Delete permanently',
    deleteForeverTitle: 'Delete this account permanently?',
    deleteForeverMessage:
      'This removes the saved copy of “{{title}}” for good. It cannot be restored.',
    deleteForeverConfirm: 'Delete permanently',
    emptyTrash: 'Empty trash',
    emptyTitle: 'Empty the trash?',
    emptyMessage: 'Every saved copy in the trash will be removed for good. This cannot be undone.',
    emptyConfirm: 'Empty trash',
    restoreSuccess: 'Restored “{{title}}”.',
    restoreConflict:
      'Could not restore “{{title}}” because a record with the same ID already exists.',
    restoreMissing: 'That item is no longer in the trash.',
    restoreInvalid: 'That saved copy could not be read.',
    deleteSuccess: 'Removed “{{title}}” from the trash.',
    emptySuccess: 'The trash is empty.',
    loadError: 'Could not load the trash.'
  },
  attachments: {
    title: 'Receipts and attachments',
    hint: 'Attach receipts or invoices as images or PDFs, up to 10 MB each. They stay in your local database.',
    add: 'Add files',
    loading: 'Loading attachments…',
    empty: 'No receipts attached yet.',
    open: 'Open',
    remove: 'Remove',
    removeTitle: 'Remove this attachment?',
    removeMessage: '“{{name}}” will be removed from this account.',
    removeConfirm: 'Remove',
    removed: 'Attachment removed.',
    loadError: 'Could not load attachments.',
    typeError: 'Only PNG, JPEG, WebP and PDF files can be attached.',
    sizeError: 'Each file must be 10 MB or smaller.',
    readError: 'Could not read that file.',
    saveError: 'Could not save the attachment.',
    openError: 'Could not open the attachment.',
    added_one: 'Added {{count}} attachment.',
    added_other: 'Added {{count}} attachments.',
    unitMb: 'MB',
    unitKb: 'KB'
  },
  interval: {
    day: 'Daily',
    week: 'Weekly',
    month: 'Monthly',
    quarter: 'Every 3 months',
    year: 'Yearly',
    custom_months: 'Custom period (months)'
  },
  form: {
    newTitle: 'Add new account',
    newUnifiedHint:
      'Each entry is an online account. Choose whether it is currently free or has recurring/one-time payment — you can change that later from details.',
    accountPayMode: 'Payment status',
    accountPayFree: 'Currently free',
    accountPayPaid: 'With payment',
    accountPayFreeHint:
      'No payment: platform type (website/app), login details, and signup reason — no amounts or due dates.',
    accountPayPaidHint: 'Recurring or one-time payment — enter amount, payment method, and dates.',
    billingType: 'Payment type',
    freeTitle: 'Service name',
    identitySection: 'Account details',
    identitySectionHint:
      'Fill in what applies — some services use an email address, others a phone number or username.',
    platformType: 'Where is this account?',
    holder: 'Account holder (optional)',
    holderPlaceholder: 'Me, a friend, a family member…',
    holderHint: 'Who uses this account? A free-form name for filtering and per-person spending.',
    loginUsername: 'Username (optional)',
    loginUsernamePlaceholder: 'username',
    loginEmail: 'Email address (optional)',
    loginEmailPlaceholder: 'you@example.com',
    loginPhone: 'Login phone (optional)',
    loginPhonePlaceholder: '+XX XXXXXXXX',
    loginIdentityHint: "You don't need all fields — only what you actually use to sign in.",
    recoveryContact: 'Account recovery',
    recoveryContactHint: 'Email address or phone used to reset your password, if any.',
    recoveryEmail: 'Email address',
    recoveryPhone: 'Phone',
    recoveryEmailPlaceholder: 'recovery@example.com',
    recoveryPhonePlaceholder: '+XX XXXXXXXX',
    freeEmail: 'Email address for this account',
    freeEmailPlaceholder: 'you@example.com',
    freeEmailHint: 'Helps you remember where you used this email address later.',
    notesPlaceholder: 'Example: membership ID, trial details, anything you want to remember…',
    notesHint: 'Optional — your notes or any details you want to remember about this account.',
    freeCreatedAt: 'Account creation date (optional)',
    freeCreatedAtHint: 'For reference only — does not affect financial reminders.',
    editTitle: 'Edit',
    title: 'Title',
    notes: 'Notes',
    website: 'Website URL',
    websitePlaceholder: 'netflix.com',
    websiteFaviconHint:
      'When you enter a valid address, the site logo appears automatically next to the name.',
    accountLabel: 'Account (optional)',
    accountLabelPlaceholder: 'Example: your email on the service, family, or secondary account',
    accountLabelHint:
      'Distinguishes multiple accounts on the same site or different family member accounts.',
    category: 'Category',
    billingModel: 'Billing model',
    interval: 'Interval',
    intervalCount: 'Count',
    intervalCountHintYear:
      'For the first registration (e.g. 5-year domain): set the count to cover the initial term. On each later renewal, choose the term from the details page without changing this number if you prefer.',
    intervalMonths: 'Number of months (custom)',
    autoRenew: 'Auto-renew',
    amount: 'Amount',
    amountOriginal: 'Amount in original currency',
    currency: 'Currency',
    selectCurrency: 'Select currency',
    currencyRequired: 'Select a currency.',
    addCategoryHere: 'New category',
    newCategoryPlaceholder: 'Category name',
    noCategoriesHint: 'No categories yet; you can add them here or from Settings → Categories.',
    noCurrenciesHint: 'Currencies are ready from the global list.',
    currencyNotInList: 'Additional code',
    startDate: 'Start date',
    paidDate: 'Payment date',
    nextDue: 'Next due date',
    nextDueOptional: 'Next due date (optional)',
    endDate: 'End of term (optional)',
    isDomain: 'This is a domain (website address)',
    recalcFx: 'Update estimate with current rates',
    approxPrimary: 'Estimate in {{label}} ({{code}})',
    recurringStartRequired:
      'For recurring: enter a start date so the app can calculate the next due date.',
    oneTimePaidDateRequired: 'Enter the payment date.',
    paymentMethod: 'Payment method',
    paymentOptgroupServices: 'Payment services & wallets',
    paymentOptgroupCards: 'Credit cards',
    paymentMethodHint:
      'Choose a payment service or a card you added in Settings → Payment Methods. One method per account — either a service or a card directly.',
    required: 'Required',
    invalidNumber: 'Invalid number',
    needsPaymentMethodTitle: 'No payment method yet',
    needsPaymentMethodBody:
      'Add a payment service or wallet, or register a credit card from Settings → Payment Methods so the account can be linked when saving.',
    goAddPaymentMethod: 'Go to payment methods',
    editCancelledHint:
      'This account is in the deleted archive (since {{date}}). You can edit data for review; to restore it to active lists, use «Reactivate» from the details page.',
    editCancelledHintBody: 'Cancellation will not be removed automatically when saving.',
    tags: 'Tags',
    tagsPlaceholder: 'work, family, streaming…',
    tagsHint:
      'Optional labels for cross-cutting filters (e.g. family, tax-deductible). Unlike category, you can assign several tags per account.',
    trialEndsOn: 'Trial ends on',
    trialEndsOnHint: 'Optional — reminds you before the trial converts to paid.',
    renewalCancelled: 'Auto-renew cancelled (payment may still run until period ends)',
    duplicateWarningTitle: 'Similar account already exists',
    duplicateWarningHint: 'Review the list above to avoid duplicate entries.'
  },
  onboarding: {
    welcomeTitle: 'Welcome to Subtally',
    welcomeBody:
      "In a few short steps we'll set up the app: your summary currency, optional lock, then a payment method if you like. Subtally is a desktop app that keeps all of your data on this device.",
    start: "Let's start",
    currencyTitle: 'What is your primary currency?',
    currencyHint:
      'Stats and approximate amounts are shown in this currency. You can change it later in Settings.',
    languageTitle: 'Choose app language',
    languageHint: 'You can change this later in Settings.',
    languageArabic: 'Arabic',
    languageEnglish: 'English',
    continue: 'Continue',
    pinTitle: 'App protection',
    pinHint: 'You can require a PIN on every launch for more privacy, or continue without a lock.',
    pinEnableChoice: 'I want to enable a PIN on launch',
    skipPin: 'Continue without lock',
    paymentTitle: 'Payment method',
    paymentHint:
      'If you add a service (such as a wallet or gateway), it will appear when you add an account later. You can skip this step and return from Settings → Payment Methods.',
    paymentAccountPlaceholder: 'Your username on the service, email address, or phone…',
    skipPayment: "Skip for now — I'll add later",
    addPaymentAndFinish: 'Save method and finish setup',
    paymentAccountRequired: 'Enter your account details on the service, or choose «Skip for now».'
  },
  due: {
    captionToday: 'Due today',
    captionTomorrow: 'Due tomorrow',
    captionDays_one: 'In {{count}} day',
    captionDays_zero: 'In {{count}} days',
    captionDays_two: 'In {{count}} days',
    captionDays_few: 'In {{count}} days',
    captionDays_many: 'In {{count}} days',
    captionDays_other: 'In {{count}} days',
    captionOverdue_one: '{{count}} day overdue',
    captionOverdue_zero: '{{count}} days overdue',
    captionOverdue_two: '{{count}} days overdue',
    captionOverdue_few: '{{count}} days overdue',
    captionOverdue_many: '{{count}} days overdue',
    captionOverdue_other: '{{count}} days overdue'
  },
  detail: {
    pauseAccount: 'Pause',
    resumeAccount: 'Resume',
    pausedHint:
      'Paused accounts stay saved but are left out of due dates, reminders, projections and search results for action. Nothing is deleted.',
    pausedSince: 'Paused since {{date}}',
    auditRevert: 'Restore this value',
    auditRevertConfirm: 'Put «{{field}}» back to «{{value}}»?',
    auditReverted: 'Value restored',
    auditRevertUnsupported: 'This change cannot be restored automatically.',
    payAmountInvalid: 'Enter a valid amount (zero or more).',
    payDateInvalid: 'Choose a valid payment date.',
    dueProgressTitle: 'Progress through period until due',
    payments: 'Payment history',
    paymentsSection: 'Payments',
    paymentsSectionHint:
      'Record one payment, or generate several backdated payments if the account is old.',
    paymentNoteMarkPaid: 'Recorded from «Mark paid» button',
    paymentsLedgerEmptyExplain:
      'If you paid a due amount and tapped «Mark paid» but the payment list is empty, it may be from an older version or a save failure (you would see a message). To fix this: add a payment from the panel above, or generate past payments. From now on, «Mark paid» adds one row with the due date you paid for.',
    openPaymentPanel: 'Record payment',
    closePaymentPanel: 'Hide',
    addPayment: 'Record one payment',
    renewDomain: 'Record domain renewal',
    paidAt: 'Payment date',
    renewalYears: 'Term in years',
    paymentNote: 'Note',
    recordPayment: 'Save payment',
    recordRenewal: 'Save renewal',
    advanceRecurring: 'Update next due date after this payment',
    advanceRecurringHint:
      'If enabled: after saving the payment, «Next due» advances by «Renewal term for this payment» above (or the default count in the form if left blank). Good for domains: a 5-year payment then a 1-year payment without changing account settings. Turn off to keep dates as they are.',
    renewalStepsThisPayment: 'Renewal term for this payment (number of interval steps)',
    renewalStepsHint:
      'Each «step» = one interval unit in the account (e.g. one year if the interval is yearly). Domain example: first time 5, next time 1 or 2 depending on what you paid.',
    renewalStepsLine_one: 'Covered {{count}} {{unit}}',
    renewalStepsLine_zero: 'Covered {{count}} {{unit}}',
    renewalStepsLine_two: 'Covered {{count}} {{unit}}',
    renewalStepsLine_few: 'Covered {{count}} {{unit}}',
    renewalStepsLine_many: 'Covered {{count}} {{unit}}',
    renewalStepsLine_other: 'Covered {{count}} {{unit}}',
    renewalStepsLineNoUnit_one: 'Covered {{count}} step',
    renewalStepsLineNoUnit_zero: 'Covered {{count}} steps',
    renewalStepsLineNoUnit_two: 'Covered {{count}} steps',
    renewalStepsLineNoUnit_few: 'Covered {{count}} steps',
    renewalStepsLineNoUnit_many: 'Covered {{count}} steps',
    renewalStepsLineNoUnit_other: 'Covered {{count}} steps',
    renewalStepUnit: {
      day_one: 'day',
      day_zero: 'days',
      day_two: 'days',
      day_few: 'days',
      day_many: 'days',
      day_other: 'days',
      week_one: 'week',
      week_zero: 'weeks',
      week_two: 'weeks',
      week_few: 'weeks',
      week_many: 'weeks',
      week_other: 'weeks',
      month_one: 'month',
      month_zero: 'months',
      month_two: 'months',
      month_few: 'months',
      month_many: 'months',
      month_other: 'months',
      year_one: 'year',
      year_zero: 'years',
      year_two: 'years',
      year_few: 'years',
      year_many: 'years',
      year_other: 'years'
    },
    backfillTitle: 'Past payments (automatic)',
    backfillExplain:
      'Adds a payment at the account amount for each due date in the range, according to the billing interval (e.g. monthly). Dates that already have a payment are skipped.',
    backfillFrom: 'First payment date in range',
    backfillUntil: 'Until date (inclusive)',
    backfillGenerate: 'Generate payments',
    backfillAdvanceNext: 'After generation: update «Next due» to the first cycle after today',
    backfillNeedsRecurring: 'The account must have recurring payment to use this option.',
    backfillNeedDates: 'Choose start and end dates.',
    backfillUntilBeforeFrom: 'End date cannot be before start date.',
    backfillNothingNew: 'No payments to generate (all dates may already exist).',
    backfillDone_one: 'Added {{count}} payment.',
    backfillDone_zero: 'Added {{count}} payments.',
    backfillDone_two: 'Added {{count}} payments.',
    backfillDone_few: 'Added {{count}} payments.',
    backfillDone_many: 'Added {{count}} payments.',
    backfillDone_other: 'Added {{count}} payments.',
    backfillNoteAuto: 'Generated past payment',
    confirmDeleteSub: 'Move this account and all its payments to Trash?',
    copyTitle: 'Copy name',
    copyDue: 'Copy due date',
    copyUrl: 'Copy URL',
    copied: 'Copied',
    needsPaidHint:
      'This account has reached or passed its due date. Tap «Mark paid» after confirming to update dates (for recurring), or it will stay highlighted for attention.',
    accountLabel: 'Account',
    freeEmail: 'Email address',
    freePurposeTitle: 'Notes',
    freeCreatedAt: 'Created on',
    freeAccountHint:
      'Your account is still on the site with no current payment. Use «Enable payment for account» or «Edit» to change the payment type.',
    paidAccountHint:
      'This account is linked to payment. If you stopped payment tracking but your account remains on the site, use «Stop payment tracking — keep account».',
    copyEmail: 'Copy email address',
    copyUsername: 'Copy username',
    copyPhone: 'Copy phone',
    loginUsername: 'Username',
    loginEmail: 'Email address',
    loginPhone: 'Phone',
    recoveryContact: 'Recovery',
    holder: 'Account holder',
    addPaidBtn: 'Enable payment for account',
    stopPayBtn: 'Stop payment tracking — keep account',
    stopPayTitle: 'Stop payment tracking while keeping the account',
    stopPayConfirm:
      'Payment and due-date tracking will be removed; the account stays as a free account. Previous payment history remains for review. Continue?',
    stopPayConfirmBtn: 'Yes, stop payment tracking',
    markAccountDeleted: 'I deleted my account from the site',
    accountDeletedTitle: 'Account deleted from site',
    accountDeletedConfirm:
      'You will no longer be able to sign in to this site with this account. The account moves to «Deleted accounts». You can reactivate if the account comes back. Continue?',
    accountDeletedConfirmBtn: 'Yes, account deleted',
    reactivate: 'Reactivate account',
    cancelledBannerTitle: 'Account deleted from site',
    cancelledBannerBody: 'Deleted on: {{date}}',
    cancelledBannerLink: 'View deleted accounts',
    paymentsDisabledCancelled: 'Recording new payments is not available for deleted accounts',
    paymentsReadOnlyCancelled:
      'You can only review previous payment history. To add new payments, reactivate the account from the details page.',
    trialBannerTitle: 'Trial period',
    trialBannerBody: 'Trial ends on {{date}}',
    renewalCancelledTitle: 'Auto-renew cancelled',
    renewalCancelledBody:
      'You turned off auto-renewal; payment may remain active until the current period ends.',
    auditTitle: 'Price & name changes',
    auditField: {
      title: 'Name',
      amount_original: 'Amount',
      currency_code: 'Currency'
    }
  },
  categories: {
    title: 'Categories',
    name: 'Name',
    add: 'Add category',
    sort: 'Sort order',
    confirmDelete: 'Delete this category? Linked accounts may lose their category.',
    duplicate: 'A category with this name already exists.',
    statsOverview: 'Quick stats',
    statsOverviewHint: 'Number of categories and active accounts in each (excluding deleted).',
    totalCategories: 'Number of categories',
    uncategorizedTitle: 'Uncategorized',
    uncategorizedHint: 'Active accounts not assigned to a category',
    activeCount_one: '{{count}} active account',
    activeCount_zero: '{{count}} active accounts',
    activeCount_two: '{{count}} active accounts',
    activeCount_few: '{{count}} active accounts',
    activeCount_many: '{{count}} active accounts',
    activeCount_other: '{{count}} active accounts',
    manageSection: 'Manage categories'
  },
  tags: {
    title: 'Tags',
    intro:
      'Tags are flexible labels across categories — use them for themes like family, work, or tax-deductible. One account can have several tags.',
    name: 'Name',
    add: 'Add tag',
    confirmDelete: 'Delete this tag? It will be removed from all linked accounts.',
    statsOverview: 'Quick stats',
    statsOverviewHint: 'Number of tags and active accounts using each tag.',
    totalTags: 'Number of tags',
    untaggedTitle: 'Without tags',
    untaggedHint: 'Active accounts with no tags assigned',
    activeCount_one: '{{count}} active account',
    activeCount_zero: '{{count}} active accounts',
    activeCount_two: '{{count}} active accounts',
    activeCount_few: '{{count}} active accounts',
    activeCount_many: '{{count}} active accounts',
    activeCount_other: '{{count}} active accounts',
    manageSection: 'Manage tags',
    noTagsHint: 'No tags yet — add one below or when editing an account.',
    addToAccount: 'Add another tag',
    selected: 'Selected'
  },
  stats: {
    title: 'Summary',
    monthlyEstimate: 'Monthly estimate (recurring only)',
    yearlyEstimate: 'Yearly estimate (recurring only)',
    yearlyFromMonthlyHint: "Equals monthly estimate × 12 based on each account's recurring rate.",
    byCategory: 'By category (monthly estimate)',
    due30: 'Due within 30 days (primary currency)',
    recurringAccounts: 'Recurring billing',
    recurringAccountsHint: 'Accounts with renewing payments (monthly, yearly…)',
    refreshFx: 'Refresh exchange rates',
    perMonth: 'per month'
  },
  undo: {
    accountDeleted: 'Account deleted',
    accountMerged: 'Accounts merged',
    categoryDeleted: 'Category deleted',
    tagDeleted: 'Tag deleted',
    paymentDeleted: 'Payment deleted',
    methodDeleted: 'Payment method deleted',
    button: 'Undo',
    ok: 'Restored',
    failed: 'Could not undo that change'
  },
  insights: {
    exchangeTitle: 'Exchange rates',
    exchangeHint: 'Rates are cached locally. Refresh them when you need current conversions.',
    priceTitle: 'Price changes',
    priceHint: 'Recorded changes to what you pay, newest first.',
    priceEmpty: 'No price changes recorded.',
    priceFrom: 'from {{amount}}',
    priceTo: 'to {{amount}}',
    priceIncrease: 'up {{percent}}%',
    priceDecrease: 'down {{percent}}%',
    title: 'Spending & Calendar',
    subtitle: 'Due dates on the calendar and a look at your past payments.',
    backHome: '← Home',
    tabSummary: 'Summary',
    tabCalendar: 'Calendar',
    tabHistory: 'Payment history',
    tabYear: 'Year in review',
    forecastTitle: 'Next 12 months',
    forecastHint: 'Projected from the billing cycle of every active account.',
    forecastTotal: 'Total for the next 12 months',
    forecastPeak: 'Heaviest month',
    forecastLightest: 'Lightest month',
    forecastEmpty: 'Nothing is projected yet.',
    forecastMonthsCount: '{{count}} billing date(s)',
    duplicatesTitle: 'Possible double payments',
    duplicatesHint:
      'These accounts look like the same subscription. Open one of them to merge the two into a single account.',
    duplicatesEmpty: 'No duplicate-looking accounts.',
    duplicatesAccounts: '{{count}} accounts',
    duplicatesOpen: 'Open',
    dormantTitle: 'Possibly unused',
    dormantHint:
      'Still set to renew, but nothing has been paid for {{months}} months or more. Worth a look before it renews again.',
    dormantEmpty: 'No dormant accounts.',
    dormantLastPaid: 'Last payment: {{date}}',
    dormantNeverPaid: 'No payment recorded',
    dormantMonths: '{{count}} months without a payment',
    categoryBudgetTitle: 'Budget by category',
    categoryBudgetHint:
      'Set a monthly cap for a category to compare it with what is actually due. Leave empty for no cap.',
    categoryBudgetNone: 'No category limits set.',
    categoryBudgetOver: 'Over by {{amount}}',
    categoryBudgetLeft: '{{amount}} left',
    categoryBudgetLimitLabel: 'Monthly limit',
    categoryBudgetDue: 'Due this month: {{amount}}',
    cashflowExplain:
      'Each due date is counted at the full period amount (e.g. monthly payment in its payment month, or yearly in its renewal month). Amounts are not spread across other months.',
    dueThisMonth: 'Due this month',
    dueNextMonth: 'Due next month',
    projectedYear: 'Total due this calendar year',
    yearLabel: 'Year {{year}}',
    monthNumbered: 'Month {{month}} — {{year}}',
    dueEvents_one: '{{count}} payment date',
    dueEvents_zero: '{{count}} payment dates',
    dueEvents_two: '{{count}} payment dates',
    dueEvents_few: '{{count}} payment dates',
    dueEvents_many: '{{count}} payment dates',
    dueEvents_other: '{{count}} payment dates',
    due30: 'Due within 30 days',
    byCategoryThisMonth: 'By category — due this month',
    byHolderTitle: 'Spending by person — this month',
    byHolderHint: 'Paid accounts grouped by account holder.',
    calYear: 'Year view',
    calMonth: 'Month view',
    prev: 'Previous',
    next: 'Next',
    tapForMonth: 'Tap to view days in this month',
    monthGridHint: 'Days with a light color have a payment due. Tap an account name for details.',
    weekday: {
      sun: 'Sun',
      mon: 'Mon',
      tue: 'Tue',
      wed: 'Wed',
      thu: 'Thu',
      fri: 'Fri',
      sat: 'Sat'
    },
    historyExplain:
      'Choose a month or account (or «All») to view payment details: date, amount, and what was paid for. Default sort is newest first.',
    historyFilterMonth: 'By month',
    historyFilterSub: 'By account',
    historyPickMonth: 'Month',
    historyPickSub: 'Account',
    historyAllMonths: 'All months',
    historyAllSubs: 'All accounts',
    historySortNewest: 'Newest first',
    historySortOldest: 'Oldest first',
    historyPaymentsCount_one: '{{count}} payment',
    historyPaymentsCount_zero: '{{count}} payments',
    historyPaymentsCount_two: '{{count}} payments',
    historyPaymentsCount_few: '{{count}} payments',
    historyPaymentsCount_many: '{{count}} payments',
    historyPaymentsCount_other: '{{count}} payments',
    historyPaymentsTotal: 'Total: {{amount}}',
    historyPaymentFor: 'For {{title}}',
    historyPaymentNote: 'Note: {{note}}',
    historyTotalsFold: 'Quick totals (years & months)',
    historyByYear: 'Total paid by year',
    historyByMonth: 'Total paid by month',
    historyEmpty: 'No payments recorded yet.',
    historyEmptyFilter: 'No payments in this selection.',
    historyTrendUp: 'About {{pct}}% higher than the previous year',
    historyTrendDown: 'About {{pct}}% lower than the previous year',
    historyTrendUpFlat: 'Slightly higher than the previous year',
    historyTrendDownFlat: 'Slightly lower than the previous year',
    historyMonthDeltaUp: '{{amount}} higher than the previous month',
    historyMonthDeltaDown: '{{amount}} lower than the previous month',
    yearPickerLabel: 'Year',
    yearLoadError: 'Could not load this year.',
    yearTitle: '{{year}} in review',
    yearHint: 'What you paid, where it went, and what changed.',
    yearEmpty: 'No payments were recorded for {{year}}.',
    yearTotal: 'Total paid',
    yearPayments: 'Payments recorded',
    yearAccounts: 'Accounts paid',
    yearPeakMonth: 'Highest month',
    yearTopAccounts: 'Top accounts this year',
    yearTopAccountsHint: 'Ranked by total paid.',
    yearNoAccounts: 'No payments in this year.',
    yearMonthly: 'Month by month',
    yearPriceChanges: 'Price changes this year',
    yearNoPriceChanges: 'No price changes were recorded this year.',
    yearSavePdf: 'Save as PDF',
    yearSavingPdf: 'Saving…',
    yearSaveCanceled: 'PDF export canceled.',
    yearSaveFailed: 'Could not save the PDF.',
    yearSaveSuccess: 'Saved to {{path}}',
    yearPrepared: 'Prepared locally on {{date}}.'
  },
  settings: {
    autoBackupEncrypt: 'Encrypt automatic backups',
    autoBackupEncryptHint:
      'Encrypts the automatic backup with your app-lock PIN, so the file is unreadable without it. Restoring it asks for that PIN. A short PIN is weaker than a long passphrase, so this protects against a lost or copied file rather than a determined attacker.',
    autoBackupEncryptNeedsPin: 'Set an app lock PIN first — it is the key.',
    autoBackupEncryptOn: 'Automatic backups are encrypted.',
    pinRemoveStepCurrent: 'Enter your current PIN to confirm',
    pinRemoveFailed: 'Could not remove the PIN.',
    title: 'Settings',
    tabApp: 'App settings',
    tabCategories: 'Categories',
    tabTags: 'Tags',
    tabPayments: 'Payment methods',
    tabExport: 'Backup & export',
    tabDanger: 'Reset',
    dangerZoneTitle: 'Danger zone — erase all local data',
    languageTitle: 'App language',
    languageHint: 'Interface language for menus, screens, and messages.',
    languageArabic: 'Arabic',
    languageEnglish: 'English',
    appearanceTitle: 'Appearance',
    appearanceHint: 'Choose light or dark theme.',
    primaryCurrencyTitle: 'Primary currency',
    dangerResetIntro:
      'Deletes all accounts, payments, categories, payment methods, and local copies for this app on this device, then creates a new empty database. This cannot be undone.',
    dangerResetExportHint:
      'If you need a copy, export a backup from the «Export & backup» tab before continuing.',
    dangerResetStep1Prompt:
      'Click below only if you are absolutely sure. We will ask you to type a random number to confirm.',
    dangerResetShowCode: 'Continue — show confirmation code',
    dangerResetChallenge: 'Type this number in the field, then press «Execute wipe»:',
    dangerResetInputLabel: 'Confirm number',
    dangerResetExecute: 'Execute full wipe and empty the app',
    dangerResetCancel: 'Cancel',
    dangerResetCodeMismatch: 'Number does not match. Try again or cancel.',
    dangerResetDone: 'The local database has been reset.',
    dangerResetFailed: 'Could not complete the operation',
    primaryCurrencyHint: 'Used in stats and the estimate box when you pay in another currency.',
    testNotify: 'Test notification',
    testNotifyBody: 'This is a test message with sample account lines.',
    pinSection: 'App lock (PIN)',
    pinHint:
      'Optional. When enabled, the code is required on every launch. Save after entering the code twice to confirm.',
    pinHintShort:
      'Protects app launch. Activation status is shown below; use the buttons to set or change the code.',
    pinBadgeOn: 'Enabled',
    pinBadgeOff: 'Disabled',
    pinStoredPausedHint: 'A code is saved but launch prompt is currently off.',
    pinAutoLockLabel: 'Lock automatically after inactivity',
    pinAutoLockHint:
      'Locks the app after the chosen time with no mouse or keyboard activity. The current screen stays in memory until you unlock it.',
    pinAutoLockOff: 'Off',
    pinAutoLock1: '1 minute',
    pinAutoLock5: '5 minutes',
    pinAutoLock15: '15 minutes',
    pinAutoLock30: '30 minutes',
    pinAutoLock60: '60 minutes',
    pinBtnSet: 'Set PIN',
    pinBtnChange: 'Change PIN',
    pinLockPause: 'Stop requiring PIN on launch',
    pinLockResume: 'Require PIN on launch again',
    pinBtnCancel: 'Cancel',
    pinBtnSave: 'Save PIN',
    pinBtnContinue: 'Continue',
    pinBtnSaveNew: 'Save new PIN',
    pinChangeStepCurrent: 'Enter your current PIN to continue changing it.',
    pinChangeStepNew: 'Choose a new PIN and confirm it twice.',
    pinSetTitle: 'Set login PIN (enter twice to confirm).',
    pinCurrentLabel: 'Current PIN',
    pinOnceNew: 'New PIN',
    pinTwiceNew: 'Confirm new PIN',
    pinWrongCurrent: 'Current PIN is incorrect.',
    pinLockPausedOk: 'Launch PIN prompt stopped; the PIN is still saved.',
    pinLockResumedOk: 'Launch PIN prompt enabled again.',
    pinRemoveStored: 'Remove PIN from device',
    pinRemoveBoxTitle: 'Permanently remove PIN from this device',
    pinRemoveBoxHint:
      'The stored PIN will be removed entirely and will not be required on launch; you can set a new one later if you wish.',
    pinRemoveConfirm:
      'The PIN will be deleted from this device and will not be required on launch. Confirm removal?',
    pinRemovedOk: 'PIN removed and lock disabled on this device.',
    pinEnable: 'Require PIN on launch',
    pinOnce: 'PIN',
    pinTwice: 'Confirm PIN',
    pinSave: 'Apply lock settings',
    fxExplain:
      'Uses an available network source to store «latest reference rates in USD», then estimates your currency amount against the primary currency. If the connection fails, the last stored rates remain; if nothing is stored or the currency is missing, the built-in estimate fills in.',
    fxStepLive: 'If the request fails, a message with a brief reason appears below the button.',
    fxStepBuiltin:
      'Without a network fetch, approximate built-in numbers are used (may not cover every currency).',
    fxStepOverrides:
      'You can set manual multipliers as JSON below: amount × multiplier = value in primary currency.',
    fxErrorDetail: 'Error details from network or processing',
    fxSection: 'Exchange rates to primary currency',
    refreshFxButton: 'Update exchange rates from the internet',
    currenciesTitle: 'Currencies',
    currenciesHint: 'Currencies are built into the app.',
    currencyCode: 'Currency code',
    addCurrency: 'Add currency',
    currenciesEmpty: 'No currencies added yet.',
    confirmDeleteCurrency: 'Remove this currency from the list?',
    currencyInUse: 'Cannot delete: accounts use this currency.',
    currencyDuplicate: 'This code is already added.',
    fxOverrides: 'Manual overrides (multiplier to primary currency). JSON:',
    fxOverridesHint: '{"USD":3.64,"EUR":3.95} — currency amount × value = primary currency.',
    fxOverridesInvalid: 'Invalid JSON format. Use numbers only as values, e.g.: {"USD":3.64}',
    fxCache: 'Last successful network exchange-rate fetch',
    saveSettings: 'Save settings',
    version: 'App version',
    desktopOnly: 'Desktop app — does not run on phones or tablets.',
    themeLight: 'Light mode',
    themeDark: 'Dark mode',
    themeUseLight: 'Use light',
    themeUseDark: 'Use dark',
    reminders: 'Desktop reminders',
    remindersHint:
      'When the app opens: notify with names and amounts due, plus free trials ending, within the number of days you choose (once per calendar day). Your system must support desktop notifications.',
    remindersEnable: 'Enable reminders',
    reminderDaysLabel: 'Window in days (due within)',
    reminderDaysHint:
      'For example, 7 means every account due, and every free trial ending, within a week from today appears in the alert.',
    reminderDigestSchedTitle: 'Extra digests (weekly / monthly)',
    reminderWeekly: 'Weekly alert with upcoming due summary (within two weeks)',
    reminderMonthly: 'Monthly alert with upcoming summary',
    reminderSnoozeTitle: 'Snooze reminders',
    reminderSnoozeHint:
      'Keeps desktop reminders quiet until the day you choose. Payments and due dates are not affected.',
    reminderSnooze1d: 'Quiet for 1 day',
    reminderSnooze7d: 'Quiet for 1 week',
    reminderSnoozeResume: 'Resume now',
    reminderSnoozedUntil: 'Reminders are paused until {{date}}.',
    reminderSnoozeActive: 'Reminders are active.',
    reminderSchedHint:
      'Sent once per calendar week or month when the app opens if accounts are due within the digest period.',
    themeMode: {
      light: 'Light',
      dark: 'Dark',
      system: 'System'
    },
    budgetTitle: 'Monthly budget',
    budgetHint:
      'Optional cap for projected spending this month (primary currency). Shown on Home when set.',
    budgetLabel: 'Monthly limit',
    budgetPlaceholder: 'Leave empty to disable',
    shortcutsTitle: 'Keyboard shortcuts',
    shortcutsHint:
      'Press ? for the shortcut list and F1 for the user guide. Single-key shortcuts work outside text fields.',
    closeActionTitle: 'When closing the window',
    closeActionHint: 'Choose what happens when you click the window close button (X).',
    closeActionAsk: 'Ask every time',
    closeActionTray: 'Run in background (tray icon)',
    closeActionQuit: 'Quit completely',
    autoBackupTitle: 'Automatic backup',
    autoBackupHint:
      'After enabling and choosing a folder: saves a full JSON backup after each data change (a few seconds after you stop editing). Filenames include your device name so shared folders (e.g. Dropbox) stay separate per machine.',
    autoBackupEnable: 'Enable automatic backup',
    deviceName: 'Device name',
    deviceNamePlaceholder: 'e.g. Home PC',
    deviceNameHint:
      'Shown in backup filenames (Arabic or English). Leave empty to use the computer name.',
    autoBackupDays: 'Keep dated backups (days)',
    autoBackupDaysHint:
      "Deletes this device's dated copies older than this. Each device's «latest» file is kept.",
    autoBackupChooseDir: 'Choose backup folder',
    autoBackupRunNow: 'Backup now to folder',
    autoBackupOk: 'Backup saved',
    lastAutoBackup: 'Last automatic backup',
    lastManualBackup: 'Last manual backup',
    backupReminder: 'No manual backup recorded yet — consider exporting from this tab.',
    checkUpdates: 'Check for updates',
    updateAvailable: 'Update available: {{latest}} (you have {{current}})',
    updateCurrent: 'You are on the latest version ({{version}}).',
    updateError: 'Could not check for updates',
    snapshotsTitle: 'Recovery copies',
    snapshotsHint:
      'Before upgrading the database, and before a restore, the app keeps a copy of your data. If something goes wrong, put one back from here.',
    snapshotsEmpty: 'No recovery copies yet.',
    snapshotsKindMigration: 'Before upgrade',
    snapshotsKindRestore: 'Before restore',
    snapshotsSchema: 'Schema v{{v}}',
    snapshotsRestore: 'Put back',
    snapshotsRestored: 'Recovery copy restored. Reloading…',
    snapshotsConfirmTitle: 'Put this copy back?',
    snapshotsConfirmBody:
      'The database you have now is copied first, then replaced with «{{file}}». The app reloads when it is done.',
    snapshotsUnitKb: 'KB',
    snapshotsUnitMb: 'MB',
    diagnosticsTitle: 'Diagnostics',
    diagnosticsHint:
      'Saves a support file with your app and system versions and the database health check. It contains row counts only — no account names, amounts or passwords.',
    diagnosticsButton: 'Save diagnostics report',
    diagnosticsOk: 'Report saved'
  },
  closeChoice: {
    title: 'Close Subtally?',
    message: 'Keep the app running in the background (system tray icon) or quit completely?',
    background: 'Run in background',
    quit: 'Quit completely',
    cancel: 'Cancel',
    remember: 'Remember my choice',
    backupBusy: 'Wait until the backup finishes before quitting completely.'
  },
  about: {
    title: 'About Subtally',
    label: 'About the app',
    footerLabel: 'About',
    storyOrigin:
      'Subtally was born from the need to organize the many accounts scattered across sites and services—and the recurring payments tied to them.',
    storyPurpose:
      'It keeps account details, services, renewal dates, payment methods, budgets, and spending reports in one local, private place.',
    storyShare:
      'It started as a personal tool for staying on top of renewals. The new Subtally identity carries that idea forward with a brighter, clearer workspace.',
    storyFree: 'Subtally is free and open source, with no cloud account, telemetry, or lock-in.',
    licenseLine: 'Free software under the GNU GPL v3.0 or later (GPL-3.0-or-later).',
    viewSource: 'View on GitHub',
    versionLine: 'Version {{version}}'
  },
  updates: {
    checking: 'Checking for updates…',
    currentShort: 'v{{version}} — up to date',
    availableShort: 'Update v{{version}} available',
    errorShort: 'Could not check updates',
    dialogTitle: 'Update {{version}} available',
    dialogErrorTitle: 'Could not check for updates',
    dialogErrorBody:
      'The app will retry automatically. The issue may be temporary (network or server).',
    dialogCurrentTitle: 'You are on v{{version}}',
    dialogCurrentBody: 'You are using the latest release.',
    dialogSubtitle: 'You have v{{current}} — v{{latest}} is available.',
    whatsNew: "What's new",
    notesEnglishOnly:
      'Release notes are shown in English until an Arabic translation is published for this version.',
    noNotes: 'No release notes for this version.',
    download: 'Download update',
    remindLater: 'Remind me later',
    downloadStarting: 'Preparing download…',
    downloading: 'Downloading update…',
    downloadProgress: 'Downloading update… {{percent}}%',
    downloadVerifying: 'Verifying the download…',
    downloadComplete: 'Update downloaded.',
    cancelDownload: 'Cancel download',
    downloadCanceled: 'Download canceled.',
    openUpdate: 'Open update',
    showInFolder: 'Show in folder',
    openDownloadPage: 'Open download page',
    tryAgain: 'Try again',
    unitMb: 'MB',
    unitKb: 'KB',
    downloadErrorNetwork: 'Download failed. Check your connection and try again.',
    downloadErrorUnavailable: 'No compatible update file is available for this computer.',
    downloadErrorChecksum: 'Could not verify the downloaded update. Nothing was saved.',
    downloadErrorStorage:
      'Could not save the update file. Check available disk space and permissions.',
    downloadErrorGeneric: 'Could not complete the update download.',
    downloadBusy: 'An update download is already running.',
    downloadFileMissing: 'The downloaded update file is no longer available. Download it again.'
  },
  pin: {
    title: 'Enter login PIN',
    subtitle: 'This device has lock enabled',
    unlock: 'Unlock',
    wrong: 'Incorrect PIN',
    tooShort: 'PIN is too short',
    mismatch: 'PIN and confirmation do not match',
    enabledOk: 'PIN saved and lock enabled.',
    disabledOk: 'Lock disabled.',
    setFailed: 'Could not save PIN.',
    changedOk: 'New PIN saved successfully.'
  },
  payment: {
    pageTitle: 'Payment methods',
    pageSubtitle: 'Credit cards, payment services, and wallets — accounts link to them when added.',
    walletTab: 'Payment service or wallet',
    cardTab: 'Credit card',
    addWallet: 'Add service-based method',
    serviceName: 'Service name',
    accountOnService: 'Your account or ID on the service',
    optionalLinkCard: 'Link a saved card (optional — shown if you have cards)',
    editWalletTitle: 'Edit payment method',
    editCardTitle: 'Edit card',
    savedCardPickerLabel: 'Saved cards (link list)',
    savedCardPickerHint:
      'This list shows cards you added under «Credit card». Pick one to link to this service, or leave «None» if there is no link.',
    saveWallet: 'Save',
    noWallets: 'No wallet methods yet.',
    confirmDeleteWallet: 'Delete this method?',
    linkedCard: 'Linked card',
    addCard: 'Add card (last digits + expiry)',
    cardBrand: 'Network / brand',
    cardDescription: 'Description (optional)',
    cardDescriptionPlaceholder: 'Example: card nickname or features',
    cardDescriptionHint:
      'Shown when choosing the card in an account or wallet link; useful if you have more than one card of the same type.',
    cardLast4: 'Last 4 digits of card',
    cardExpMonth: 'Expiry month',
    cardExpYear: 'Expiry year',
    saveCard: 'Save card',
    noCards: 'No cards yet.',
    confirmDeleteCard: 'Delete this card? Links from services and accounts will be removed.',
    expiresShort: '{{m}}/{{y}}',
    cardExpired: 'Card has expired based on the displayed month.',
    monthsUntilExpiry_one: 'About {{count}} month until expiry (rough estimate).',
    monthsUntilExpiry_zero: 'About {{count}} months until expiry (rough estimate).',
    monthsUntilExpiry_two: 'About {{count}} months until expiry (rough estimate).',
    monthsUntilExpiry_few: 'About {{count}} months until expiry (rough estimate).',
    monthsUntilExpiry_many: 'About {{count}} months until expiry (rough estimate).',
    monthsUntilExpiry_other: 'About {{count}} months until expiry (rough estimate).',
    expiryBarHint: 'The bar nears the end as expiry approaches'
  },
  backup: {
    previewOverlap:
      'Overlaps with your data: {{conflicts}} record(s) share an id and {{similar}} account(s) look similar.',
    previewOverlapTruncated: '(list truncated)',
    strategyTitle: 'Import method',
    strategyReplace: 'Replace everything',
    strategyReplaceHint:
      'Deletes what you have and restores the file contents. A safety copy is taken first.',
    strategyMerge: 'Merge with existing data',
    strategyMergeHint:
      'Adds what is in the file and merges it with your data without deleting anything.',
    duplicateTitle: 'When an id already exists',
    duplicateKeepLocal: 'Keep the local record',
    duplicatePreferImport: 'Replace it with the imported one',
    mergeWarningBody:
      'Nothing in your current data is deleted; new accounts are added and similar ones are merged as you choose.',
    title: 'Backup & restore',
    hint: 'One file saves the entire app: accounts, payments, categories, payment methods, and all settings. With auto-backup enabled, «subtally-latest-{device}.json» in your backup folder is always updated. On another device, tap «Restore» and choose the file.',
    exportButton: 'Backup',
    restoreButton: 'Restore',
    versionHint: 'File format version: {{exportV}} — the app reads older files automatically.',
    exportOk: 'Backup saved',
    importOk: 'Restore complete. Reloading…',
    error: 'Export or import failed',
    canceled: 'Canceled',
    passphraseLabel: 'Passphrase (optional)',
    passphraseHint:
      'A passphrase encrypts the file (AES-256). Keep it safe: a backup saved with one cannot be opened without it.',
    exportEncryptedButton: 'Save encrypted backup',
    passphraseNeededTitle: 'This backup is encrypted',
    passphraseNeededHint: 'Enter the passphrase that was used when the file was saved.',
    passphraseWrong: 'Wrong passphrase, or the file is damaged. Try again.',
    passphraseUnlock: 'Open file',
    encryptedBadge: 'Encrypted',
    restoreConfirmTitle: 'Confirm restore',
    restoreConfirmBody:
      'Everything on this device will be replaced with the file contents — accounts, payments, categories, payment methods, and settings — so the app matches the backup.',
    restoreWarningTitle: 'Warning',
    restoreWarningBody:
      'Any current data on this device will be deleted and replaced by the file. If you are not sure, back up this device first.',
    previewFileCounts: 'In file: {{parts}}',
    fileSubs_one: '{{count}} account',
    fileSubs_zero: '{{count}} accounts',
    fileSubs_two: '{{count}} accounts',
    fileSubs_few: '{{count}} accounts',
    fileSubs_many: '{{count}} accounts',
    fileSubs_other: '{{count}} accounts',
    filePays_one: '{{count}} payment',
    filePays_zero: '{{count}} payments',
    filePays_two: '{{count}} payments',
    filePays_few: '{{count}} payments',
    filePays_many: '{{count}} payments',
    filePays_other: '{{count}} payments',
    fileCats_one: '{{count}} category',
    fileCats_zero: '{{count}} categories',
    fileCats_two: '{{count}} categories',
    fileCats_few: '{{count}} categories',
    fileCats_many: '{{count}} categories',
    fileCats_other: '{{count}} categories',
    fileCards_one: '{{count}} card',
    fileCards_zero: '{{count}} cards',
    fileCards_two: '{{count}} cards',
    fileCards_few: '{{count}} cards',
    fileCards_many: '{{count}} cards',
    fileCards_other: '{{count}} cards',
    fileWallets_one: '{{count}} payment method',
    fileWallets_zero: '{{count}} payment methods',
    fileWallets_two: '{{count}} payment methods',
    fileWallets_few: '{{count}} payment methods',
    fileWallets_many: '{{count}} payment methods',
    fileWallets_other: '{{count}} payment methods',
    previewExportMeta: 'File version {{v}} • App {{app}} • {{when}}',
    previewDeviceLabel: 'From device: {{device}}',
    importCancel: 'Cancel',
    restoreConfirmButton: 'Restore now',
    importApplying: 'Restoring…'
  },
  export: {
    csvTitle: 'Spreadsheet (CSV)',
    csvButton: 'Download CSV (Excel)',
    csvHint: 'UTF-8 file with headers; opens in Excel or LibreOffice.',
    icsTitle: 'Calendar (iCalendar)',
    icsButton: 'Download .ics file',
    icsHint: 'Due dates as all-day events; import the file into your calendar app.'
  },
  accountImport: {
    cta: 'Import accounts',
    title: 'Import accounts',
    hint: 'Bring your existing logins from a password manager. Passwords are ignored — only the site name, link, username, and notes are read.',
    formats:
      'CSV exports from Chrome, Edge, Firefox, Bitwarden, 1Password, KeePassXC, or a generic CSV are supported.',
    privacy: 'The file is processed on this device and is never uploaded.',
    choose: 'Choose CSV file',
    file: 'File: {{name}}',
    format: 'Detected format: {{format}}',
    entries: 'Entries in file: {{total}}',
    ready: 'Ready to import: {{count}}',
    duplicates: 'Duplicates: {{count}}',
    skipped: 'Rows skipped: {{count}}',
    skipDuplicates: 'Skip accounts that already exist',
    freeNote:
      'Imported entries start as free accounts. You can enable payment tracking for any of them later.',
    importButton: 'Import accounts',
    importing: 'Importing…',
    success: 'Imported {{count}} accounts. They are now in your account list.',
    nothing: 'There are no new accounts to import.',
    errorRead: 'Could not read that file.',
    errorUnsupported: 'This CSV does not look like a supported password-manager export.',
    errorEmpty: 'The selected CSV file is empty.',
    errorInvalid: 'The selected CSV file is malformed.',
    errorImport: 'Could not import the accounts. Nothing was changed.',
    tooLarge: 'That file is too large. Choose a CSV smaller than 5 MB.',
    noCandidates: 'No accounts were found in that file.',
    viewAccounts: 'View accounts'
  },
  review: {
    cta: 'Review accounts',
    title: 'Account review',
    subtitle: 'Go through your accounts and decide what still earns its place — free and paid.',
    progress: '{{done}} of {{total}} reviewed',
    neverReviewed: 'Never reviewed',
    lastReviewed: 'Last reviewed {{date}}',
    keep: 'Still using — keep',
    pause: 'Pause',
    cancelSubscription: 'Cancel subscription',
    deleteAccount: 'Delete account',
    open: 'Open account',
    noAccountsTitle: 'No active accounts',
    noAccountsBody: 'Add an account, then come back to review it here.',
    doneTitle: 'Review complete',
    doneBody: 'You went through every active account. Here is what changed in this session.',
    kept: 'Kept: {{count}}',
    paused: 'Paused: {{count}}',
    cancelled: 'Cancelled: {{count}}',
    deleted: 'Deleted: {{count}}',
    monthlyStopped: 'Monthly recurring cost paused or removed: {{amount}}',
    backToAccounts: 'Back to accounts',
    cancelConfirmTitle: 'Cancel this subscription?',
    cancelConfirmBody:
      '«{{title}}» will be marked as cancelled. Its payment history stays in Subtally.',
    cancelConfirmButton: 'Yes, cancel subscription',
    deleteConfirmTitle: 'Delete this account?',
    deleteConfirmBody:
      '«{{title}}» and its payment history will move to Trash. You can undo this from the toast or restore it for 30 days.',
    deleteConfirmButton: 'Yes, delete account',
    loadError: 'Could not load accounts for review.'
  },
  statementScan: {
    title: 'Scan a bank or card statement',
    hint: 'Load a CSV with date, description, and amount (or debit) columns. Subtally looks for merchants that repeat on a regular schedule.',
    advice: 'Use a longer statement — three to twelve months works best.',
    privacy: 'The file is processed on this device and is never uploaded.',
    choose: 'Choose CSV file',
    file: 'File: {{name}}',
    entries: 'Transactions: {{count}}',
    skipped: 'Rows skipped: {{count}}',
    recurring: 'Recurring charges: {{count}}',
    matches: 'Possible matches: {{count}}',
    noRecurring: 'No regular repeating charges were found. A longer statement usually helps.',
    amountNote: 'Amounts are shown from the statement, using its currency when present.',
    occurrenceLine: 'Occurrences: {{count}} · {{period}}',
    periodWeekly: 'weekly',
    periodBiweekly: 'every two weeks',
    periodMonthly: 'monthly',
    periodQuarterly: 'quarterly',
    periodSemiannual: 'every six months',
    periodYearly: 'yearly',
    lastLine: 'Last charge: {{date}}',
    amountLine: 'Statement amount: {{amount}}',
    matched: 'Possible match: {{title}}',
    noMatch: 'No match in Subtally',
    addAccount: 'Add account',
    openAccount: 'Open account',
    tooLarge: 'That file is too large. Choose a CSV smaller than 10 MB.',
    errorRead: 'Could not read that file.',
    errorUnsupported: 'This CSV needs date, description, and amount or debit columns.',
    errorEmpty: 'The selected CSV file is empty.',
    errorInvalid: 'The selected CSV file is malformed.'
  },
  notify: {
    digestTitle: 'Subtally',
    digestBody_one: 'You have {{count}} account due within a week.',
    digestBody_zero: 'You have {{count}} accounts due within a week.',
    digestBody_two: 'You have {{count}} accounts due within a week.',
    digestBody_few: 'You have {{count}} accounts due within a week.',
    digestBody_many: 'You have {{count}} accounts due within a week.',
    digestBody_other: 'You have {{count}} accounts due within a week.',
    digestIntro_one: 'You have {{count}} account due within about {{days}} days:',
    digestIntro_zero: 'You have {{count}} accounts due within about {{days}} days:',
    digestIntro_two: 'You have {{count}} accounts due within about {{days}} days:',
    digestIntro_few: 'You have {{count}} accounts due within about {{days}} days:',
    digestIntro_many: 'You have {{count}} accounts due within about {{days}} days:',
    digestIntro_other: 'You have {{count}} accounts due within about {{days}} days:',
    digestMore: 'and {{n}} more',
    trialTitle: 'Free trials ending soon — Subtally',
    trialIntro: 'Trials ending within about {{days}} days ({{count}}):',
    trialLine: '• {{title}}{{account}} — trial ends {{date}}',
    weeklyDigestTitle: 'Weekly digest — Subtally',
    weeklyDigestIntro_one: 'Amounts due soon ({{count}} account):',
    weeklyDigestIntro_zero: 'Amounts due soon ({{count}} accounts):',
    weeklyDigestIntro_two: 'Amounts due soon ({{count}} accounts):',
    weeklyDigestIntro_few: 'Amounts due soon ({{count}} accounts):',
    weeklyDigestIntro_many: 'Amounts due soon ({{count}} accounts):',
    weeklyDigestIntro_other: 'Amounts due soon ({{count}} accounts):',
    monthlyDigestTitle: 'Monthly digest — Subtally',
    monthlyDigestIntro_one: 'Amounts due this month (about {{count}} account):',
    monthlyDigestIntro_zero: 'Amounts due this month (about {{count}} accounts):',
    monthlyDigestIntro_two: 'Amounts due this month (about {{count}} accounts):',
    monthlyDigestIntro_few: 'Amounts due this month (about {{count}} accounts):',
    monthlyDigestIntro_many: 'Amounts due this month (about {{count}} accounts):',
    monthlyDigestIntro_other: 'Amounts due this month (about {{count}} accounts):',
    dueTodayTitle: 'Due today — Subtally',
    dueTodayIntro_one: '{{count}} account needs payment today:',
    dueTodayIntro_zero: '{{count}} accounts need payment today:',
    dueTodayIntro_two: '{{count}} accounts need payment today:',
    dueTodayIntro_few: '{{count}} accounts need payment today:',
    dueTodayIntro_many: '{{count}} accounts need payment today:',
    dueTodayIntro_other: '{{count}} accounts need payment today:'
  },
  commandPalette: {
    title: 'Command palette',
    placeholder: 'Search or jump to…',
    empty: 'No matches',
    hint: '↑↓ navigate · Enter open · Esc close',
    openLabel: 'Search',
    openHint: 'Open command palette (Ctrl+K)',
    newAccount: 'Add new account',
    sectionNav: 'Go to',
    sectionAccount: 'Account'
  },
  shortcuts: {
    title: 'Keyboard shortcuts',
    subtitle:
      'Most shortcuts work anywhere; single-key shortcuts are ignored while typing in a field.',
    palette: 'Open command palette',
    paletteKeys: 'Ctrl+K',
    new: 'Add new account',
    newKeys: 'n',
    help: 'Show keyboard shortcuts',
    helpKeys: '?',
    guide: 'Open the user guide',
    guideKeys: 'F1',
    escape: 'Close palette or dialog',
    escapeKeys: 'Esc'
  },
  guide: {
    open: 'Open user guide',
    eyebrow: 'Help',
    title: 'User guide',
    subtitle:
      'A practical walkthrough of Subtally, from the first account to backups, reviews and receipts.',
    version: 'Covers Subtally v{{version}}',
    contents: 'On this page',
    quickTitle: 'Quick start',
    quickBody: 'New here? These four actions cover the essentials.',
    quick: {
      accounts: 'Add an account',
      import: 'Import or scan',
      review: 'Review accounts',
      backup: 'Set up backups'
    },
    supportTitle: 'Need a hand?',
    supportBody:
      'If something here is unclear or the app does something unexpected, ask on GitHub Discussions or open a GitHub issue. Please do not post personal account data in public.',
    supportDiscussions: 'GitHub Discussions',
    supportIssues: 'Report an issue',
    sections: {
      start: {
        title: 'Start here',
        blocks: [
          {
            type: 'p',
            text: 'Subtally is a private, offline desktop tracker for every online account you use, free or paid. It keeps renewal dates, payment details, budgets, receipts and reports on this device.'
          },
          {
            type: 'steps',
            items: [
              'Finish the short setup: choose your primary currency, optionally set an app-lock PIN and add a payment method if you use one.',
              'Open My accounts and choose Add. Pick Currently free for an account with no payment, or With payment for a subscription or one-time purchase.',
              'Enter the service name and whatever details you know. You can complete the rest later by editing the account.',
              'Use Review accounts now and then, and turn on automatic backups once the data matters to you.'
            ]
          },
          {
            type: 'bullets',
            items: [
              'Subtally is a desktop-only app for Linux, Windows and macOS; there is no mobile version.',
              'The interface opens in English. Switch between English and Arabic from the top bar at any time.',
              'Use the search button (Ctrl/Cmd+K) or keyboard shortcuts to move faster; this guide opens with F1 or the question-mark button in the top bar.'
            ]
          },
          {
            type: 'note',
            text: 'Nothing is uploaded to a cloud. To move your data to another computer, use a backup file from Settings → Backup & export.'
          }
        ]
      },
      home: {
        title: 'Home',
        blocks: [
          {
            type: 'p',
            text: 'Home is the daily overview: what is due, what needs action and what changed recently.'
          },
          {
            type: 'bullets',
            items: [
              'The stat cards show active accounts, accounts due this month, accounts due within 30 days and recurring billing accounts.',
              'Needs your attention collects reached due dates, upcoming due dates, free trials ending soon and cards expiring within three months. Use Mark paid when a payment is complete.',
              'The cash-flow summary groups due amounts by schedule in your primary currency. Pin the accounts you check most often and they appear on Home.',
              'The budget banner appears when a monthly limit is set. Adjust the limit from Home or from Settings → App settings.'
            ]
          },
          {
            type: 'note',
            text: 'Home is about upcoming and overdue money. For past payments and yearly totals, open Insights.'
          }
        ]
      },
      accounts: {
        title: 'Accounts and subscriptions',
        blocks: [
          {
            type: 'p',
            text: 'My accounts is the full list of your accounts. Each one can be free or paid, and the payment mode can be changed later from the account page.'
          },
          {
            type: 'bullets',
            items: [
              'Choose Currently free for a login with no payment. Free accounts can still hold login details, notes, holder, category and tags.',
              'For paid accounts choose With payment, then Recurring or One-time. Set the amount, currency, interval, start date and next due date.',
              'Account holder is a free-form name for the person who uses the account: you, a family member or a friend. Account is a separate label for telling apart two logins on the same site.',
              'Trial end date and auto-renew are optional; they control trial reminders and Home indicators.',
              'Website, login username, email, phone and recovery contact are optional. Passwords are never requested or stored.',
              'Use the search box, the All / Due soon / Overdue chips and Filter & sort to narrow by title, site, holder, email, category, tag, currency, platform, payment status or due window.'
            ]
          },
          {
            type: 'p',
            text: 'Open any row to see its details. There you can edit it, record payments, attach receipts, merge a duplicate, review the audit trail, pause it, mark it cancelled or delete it.'
          },
          {
            type: 'note',
            text: 'Paused accounts stay saved but leave due dates, reminders and projections. Deleted from sites keeps accounts you can no longer sign in to; Trash holds accounts deleted by mistake.'
          }
        ]
      },
      payments: {
        title: 'Payments, methods and receipts',
        blocks: [
          {
            type: 'p',
            text: 'Subtally records payments and stores the payment methods you use. It never connects to a bank or charges a card.'
          },
          {
            type: 'bullets',
            items: [
              'Add wallets or services and cards from Payment methods. A card keeps the brand, last four digits, expiry and an optional description; the full card number is never requested.',
              'Link the payment method to an account in the account form. Cards close to expiry appear on Home.',
              'From an account page, use Record payment to save a payment and optionally advance the next due date. Recurring accounts can also generate past payments for a date range.',
              'Mark paid is the fast action on Home, the accounts list and the account page. For recurring accounts it records a payment and moves the schedule forward.',
              'Payment history keeps every saved payment. Accounts that were cancelled or had payment tracking stopped remain readable.'
            ]
          },
          {
            type: 'p',
            text: 'Receipts and attachments: on the account page, use Receipts and attachments → Add files. PNG, JPEG, WebP and PDF files up to 10 MB each are accepted. Open with the system viewer or remove an attachment after confirmation. Attachments are stored in the local database, follow the account into Trash and merges, and are included in backups.'
          },
          {
            type: 'note',
            text: 'Deleting an account moves its payments, audit changes and receipts to Trash for 30 days.'
          }
        ]
      },
      review: {
        title: 'Review accounts',
        blocks: [
          {
            type: 'p',
            text: 'Review accounts is a guided pass over every active account, free and paid. It is useful after a price change, at the end of a trial or once a month.'
          },
          {
            type: 'steps',
            items: [
              'Open Review accounts from My accounts, the command palette or the page itself.',
              'For each account choose Still using — keep, Pause, Cancel subscription or Delete account. Cancel and delete ask for confirmation.',
              'The session ends with a summary of what changed and the monthly recurring cost you paused or removed.'
            ]
          },
          {
            type: 'bullets',
            items: [
              'The queue starts with the accounts you have not reviewed for the longest time, and every decision saves the review date.'
            ]
          },
          {
            type: 'note',
            text: 'Pause keeps the account and its history but removes it from due dates and reminders. Cancel marks the subscription as ended. Delete moves the account to Trash for 30 days.'
          }
        ]
      },
      import: {
        title: 'Import accounts',
        blocks: [
          {
            type: 'p',
            text: 'Bring existing logins in from a password manager without copying them by hand.'
          },
          {
            type: 'bullets',
            items: [
              'Supported CSV exports: Chrome, Edge, Firefox, Bitwarden, 1Password, KeePassXC and generic CSV.',
              'Open Settings → Backup & export → Import accounts, choose the file and check the preview. It shows detected format, entries, ready accounts, duplicates and skipped rows.',
              'Only the site name, URL, username or email and notes are read. Password columns are ignored and never saved.',
              'Keep Skip accounts that already exist on to avoid duplicates. Imported accounts start as free accounts; open one later to enable payment tracking.'
            ]
          },
          {
            type: 'note',
            text: 'Files are processed on this device. A file larger than 5 MB is rejected.'
          }
        ]
      },
      scan: {
        title: 'Scan a bank or card statement',
        blocks: [
          {
            type: 'p',
            text: 'Use a statement to find merchants that charge you on a repeating schedule, including ones you forgot to add.'
          },
          {
            type: 'steps',
            items: [
              'Export a CSV statement with date, description and amount (or debit) columns.',
              'Open Settings → Backup & export → Scan a bank or card statement and choose the file.',
              'Review each merchant: occurrences, rhythm, last charge, statement amount and any possible match in your accounts.',
              'Choose Open account for a likely match, or Add account to start a new form with the merchant prefilled.'
            ]
          },
          {
            type: 'bullets',
            items: [
              'Three to twelve months works best. The scan needs at least two similar charges from the same merchant.',
              'It recognises weekly, every-two-weeks, monthly, quarterly, every-six-months and yearly rhythms.',
              'When a debit column exists, only debit rows are used. A type column that says credit is skipped. Ambiguous dates are read day-first unless the file clearly uses month-first.',
              'Possible matches are suggestions based on shared words in account titles and website names. Check the account before you decide.'
            ]
          },
          {
            type: 'note',
            text: 'The file is processed in memory on this device. Statement transactions are not stored; only accounts you choose to add are saved.'
          }
        ]
      },
      insights: {
        title: 'Insights and reports',
        blocks: [
          {
            type: 'p',
            text: 'Insights turns your saved accounts and payments into spending, timing and price-change views. It has four tabs: Summary, Calendar, Payment history and Year in review.'
          },
          {
            type: 'bullets',
            items: [
              'Summary: next 12 months projection, possible double payments, possibly unused accounts, budgets by category and spending by holder.',
              'Calendar: year and month views of due dates. Payment history: past payments filtered by month or account, with totals.',
              'Year in review: total paid, number of payments, accounts paid, highest month, top accounts, month by month rows and recorded price changes.',
              'Save as PDF on Year in review exports just the report. Exchange rates used for estimates can be refreshed or adjusted in Settings.'
            ]
          },
          {
            type: 'note',
            text: 'Possible double payments and possibly unused accounts are hints. Open the account before merging or cancelling.'
          }
        ]
      },
      trash: {
        title: 'Trash and recovery',
        blocks: [
          {
            type: 'p',
            text: 'Deleting an account is recoverable. The account, its payment history, changes and receipts move to Trash.'
          },
          {
            type: 'bullets',
            items: [
              'Open My accounts → Trash. Restore returns an account only when its saved record ID is free; if something else uses that ID, Subtally refuses instead of overwriting it.',
              'Delete permanently removes one saved copy; Empty trash removes all of them. Both ask for confirmation.',
              'Entries older than 30 days are removed automatically when Trash is opened.',
              'The delete toast also offers immediate Undo. Trash is local and is not included in backups; a full replace from a backup clears it.'
            ]
          },
          {
            type: 'note',
            text: 'Cancelled accounts are different: they stay in Deleted from sites and can be reactivated. Trash is for accounts you delete in Subtally.'
          }
        ]
      },
      backup: {
        title: 'Backups and restore',
        blocks: [
          {
            type: 'p',
            text: 'A backup is a JSON file you control. It contains accounts, payments, categories, payment methods, tags, audit history, settings and receipts. Use it to move to another computer or recover from a mistake.'
          },
          {
            type: 'steps',
            items: [
              'Open Settings → Backup & export.',
              'Use Backup to save a file. Add a passphrase to encrypt it with AES-256; the app asks for that passphrase when restoring.',
              'Enable Automatic backup, choose a folder and set how many dated copies to keep. The latest file is refreshed after data changes.',
              'On another computer use Restore and pick the file. Replace everything wipes current data first and takes a safety copy; Merge adds data without deleting.'
            ]
          },
          {
            type: 'bullets',
            items: [
              'When an ID already exists in Merge, choose whether to keep the local record or replace it with the imported one. Similar accounts can be reviewed before merging.',
              'Backups include receipts and use export format version 10. Older backups remain readable.',
              'Recovery copies in the same tab hold snapshots taken before migrations and restores. Restore one from there if an upgrade or restore goes wrong.',
              'The same tab also exports a CSV spreadsheet and an .ics calendar of due dates.'
            ]
          },
          {
            type: 'note',
            text: 'An encrypted backup cannot be opened without its passphrase. Plain backups are readable JSON, so store them privately.'
          }
        ]
      },
      updates: {
        title: 'Updates',
        blocks: [
          {
            type: 'p',
            text: 'Subtally checks GitHub Releases at launch and periodically. If the check fails it stays quiet and never blocks the app.'
          },
          {
            type: 'bullets',
            items: [
              'To check immediately, open Settings → App settings and choose Check for updates.',
              'When a newer version exists, choose Download update in the update dialog or banner. The matching file for this computer downloads inside the app with progress and a Cancel button.',
              'Subtally verifies the downloaded file against the release’s SHA-256 checksum before keeping it.',
              'After the download finishes, choose Open update to launch the installer, DMG or AppImage, or Show in folder to find it. Updates are never installed silently.',
              'On Linux, AppImage files are marked executable. On macOS, open the DMG and drag Subtally to Applications. On Windows, run the Setup file.',
              'If in-app download is unavailable, Open download page takes you to the GitHub release.'
            ]
          },
          {
            type: 'note',
            text: 'Downloading an update is your choice and sends no account data. The app still works offline; updates are only offered when GitHub can be reached.'
          }
        ]
      },
      privacy: {
        title: 'PIN, privacy and security',
        blocks: [
          {
            type: 'p',
            text: 'Subtally is offline-first. Data lives in a local SQLite database and there is no account, cloud service or telemetry.'
          },
          {
            type: 'bullets',
            items: [
              'Set an app-lock PIN in Settings → App settings. It is stored as a salted scrypt hash; attempts are rate-limited; idle auto-lock can be set to 1, 5, 15, 30 or 60 minutes or turned off.',
              'With the PIN enabled, the app starts locked and locks again after the chosen idle time. The lock overlay keeps the open screen in memory until you unlock.',
              'The clipboard is read only when you press Add from clipboard. Attachment previews are written to a temporary folder for the system viewer and the folder is cleared on the next start.',
              'The only network requests are the GitHub Releases update check and an update download you explicitly start. Both send no account data, and no analytics, crash reporting or cloud sync is included.',
              'Diagnostics contains versions, counts, permission states and configuration flags but not account titles, notes, amounts, usernames or emails.'
            ]
          },
          {
            type: 'note',
            text: 'Settings → Reset deletes all local data after a confirmation code and cannot be undone. Take a backup first.'
          }
        ]
      },
      settings: {
        title: 'Settings and preferences',
        blocks: [
          {
            type: 'p',
            text: 'Settings has five tabs: App settings, Categories, Tags, Backup & export and Reset.'
          },
          {
            type: 'bullets',
            items: [
              'App settings: language, appearance (system, light or dark), close behavior, monthly budget, keyboard shortcuts, primary currency, reminders, trial reminders, app-lock PIN, auto-lock, exchange rates, updates and diagnostics.',
              'Desktop reminders can be turned on with a due window, trial reminders, weekly and monthly digests. Snooze quiets all desktop reminders for 1 day or 1 week without changing due dates.',
              'When closing the window you can choose to ask every time, run in the background with a tray icon, or quit completely.',
              'Categories and Tags organise accounts. Both can be managed with their account counts.',
              'Backup & export: import accounts, statement scan, manual backup, automatic backup, CSV and iCalendar files, and recovery copies.',
              'Reset: delete all local data after a generated confirmation code. Useful before handing over the computer or starting fresh.'
            ]
          },
          {
            type: 'note',
            text: 'Language and theme can also be switched quickly from the top bar.'
          }
        ]
      },
      shortcuts: {
        title: 'Shortcuts and daily tips',
        blocks: [
          {
            type: 'p',
            text: 'These shortcuts work from most screens. Ctrl applies on Windows and Linux; Cmd applies on macOS.'
          },
          {
            type: 'bullets',
            items: [
              'Ctrl/Cmd + K — open the command palette.',
              'N — add a new account.',
              '? — show the keyboard shortcuts.',
              'F1 — open this user guide.',
              'Esc — close a dialog, palette or overlay.',
              '/ — focus the search box on My accounts.'
            ]
          },
          {
            type: 'bullets',
            items: [
              'Use Add from clipboard on My accounts to paste a copied link and prefill the title and website.',
              'Pin the accounts you check often so they appear on Home.',
              'Run Review accounts after a trial ends or a price changes.',
              'Run the statement scan when you suspect a subscription is missing.',
              'Turn on Automatic backup into a folder you control and test a restore now and then.'
            ]
          },
          {
            type: 'note',
            text: 'The command palette searches your accounts and also jumps to pages.'
          }
        ]
      }
    }
  },
  budget: {
    title: 'Monthly budget',
    remaining: '{{amount}} remaining this month',
    over: 'Over budget by {{amount}}'
  },
  tray: {
    show: 'Show Subtally',
    quit: 'Quit',
    tooltip: 'Subtally',
    tooltipDue: 'Due payments'
  },
  fx: {
    fetchError:
      'Could not fetch rates from the internet. Check your network or try later; you can still use the built-in estimate or manual overrides.',
    updated: 'Rates updated and saved locally for the app.',
    builtinHint:
      'The current estimate does not fully rely on a live fetch if no rates have been loaded yet.',
    rateMissingHint:
      'Not enough rate data for this currency. Add a manual multiplier, refresh rates, or choose a better-supported primary currency.',
    offlineKeepBuiltin:
      'Could not reach the server; values use last saved rates or the built-in estimate.',
    noLiveCacheYet:
      'No successful internet fetch saved yet; built-in estimate remains active until the first successful update.'
  },
  update: {
    available: 'Update available',
    source: 'Source'
  },
  currencies: {
    AED: 'United Arab Emirates Dirham',
    AFN: 'Afghan Afghani',
    ALL: 'Albanian Lek',
    AMD: 'Armenian Dram',
    ANG: 'Netherlands Antillean Guilder',
    AOA: 'Angolan Kwanza',
    ARS: 'Argentine Peso',
    AUD: 'Australian Dollar',
    AWG: 'Aruban Florin',
    AZN: 'Azerbaijani Manat',
    BAM: 'Bosnia-Herzegovina Convertible Mark',
    BBD: 'Barbadian Dollar',
    BDT: 'Bangladeshi Taka',
    BGN: 'Bulgarian Lev',
    BHD: 'Bahraini Dinar',
    BIF: 'Burundian Franc',
    BMD: 'Bermudan Dollar',
    BND: 'Brunei Dollar',
    BOB: 'Bolivian Boliviano',
    BRL: 'Brazilian Real',
    BSD: 'Bahamian Dollar',
    BTN: 'Bhutanese Ngultrum',
    BWP: 'Botswanan Pula',
    BYN: 'Belarusian Ruble',
    BZD: 'Belize Dollar',
    CAD: 'Canadian Dollar',
    CDF: 'Congolese Franc',
    CHF: 'Swiss Franc',
    CLP: 'Chilean Peso',
    CNY: 'Chinese Yuan',
    COP: 'Colombian Peso',
    CRC: 'Costa Rican Colón',
    CUP: 'Cuban Peso',
    CVE: 'Cape Verdean Escudo',
    CZK: 'Czech Koruna',
    DJF: 'Djiboutian Franc',
    DKK: 'Danish Krone',
    DOP: 'Dominican Peso',
    DZD: 'Algerian Dinar',
    EGP: 'Egyptian Pound',
    ERN: 'Eritrean Nakfa',
    ETB: 'Ethiopian Birr',
    EUR: 'Euro',
    FJD: 'Fijian Dollar',
    FKP: 'Falkland Islands Pound',
    GBP: 'British Pound',
    GEL: 'Georgian Lari',
    GHS: 'Ghanaian Cedi',
    GIP: 'Gibraltar Pound',
    GMD: 'Gambian Dalasi',
    GNF: 'Guinean Franc',
    GTQ: 'Guatemalan Quetzal',
    GYD: 'Guyanaese Dollar',
    HKD: 'Hong Kong Dollar',
    HNL: 'Honduran Lempira',
    HRK: 'Croatian Kuna',
    HTG: 'Haitian Gourde',
    HUF: 'Hungarian Forint',
    IDR: 'Indonesian Rupiah',
    ILS: 'Israeli New Shekel',
    INR: 'Indian Rupee',
    IQD: 'Iraqi Dinar',
    IRR: 'Iranian Rial',
    ISK: 'Icelandic Króna',
    JMD: 'Jamaican Dollar',
    JOD: 'Jordanian Dinar',
    JPY: 'Japanese Yen',
    KES: 'Kenyan Shilling',
    KGS: 'Kyrgyz Som',
    KHR: 'Cambodian Riel',
    KMF: 'Comorian Franc',
    KPW: 'North Korean Won',
    KRW: 'South Korean Won',
    KWD: 'Kuwaiti Dinar',
    KYD: 'Cayman Islands Dollar',
    KZT: 'Kazakhstani Tenge',
    LAK: 'Laotian Kip',
    LBP: 'Lebanese Pound',
    LKR: 'Sri Lankan Rupee',
    LRD: 'Liberian Dollar',
    LSL: 'Lesotho Loti',
    LYD: 'Libyan Dinar',
    MAD: 'Moroccan Dirham',
    MDL: 'Moldovan Leu',
    MGA: 'Malagasy Ariary',
    MKD: 'Macedonian Denar',
    MMK: 'Myanmar Kyat',
    MNT: 'Mongolian Tugrik',
    MOP: 'Macanese Pataca',
    MRU: 'Mauritanian Ouguiya',
    MUR: 'Mauritian Rupee',
    MVR: 'Maldivian Rufiyaa',
    MWK: 'Malawian Kwacha',
    MXN: 'Mexican Peso',
    MYR: 'Malaysian Ringgit',
    MZN: 'Mozambican Metical',
    NAD: 'Namibian Dollar',
    NGN: 'Nigerian Naira',
    NIO: 'Nicaraguan Córdoba',
    NOK: 'Norwegian Krone',
    NPR: 'Nepalese Rupee',
    NZD: 'New Zealand Dollar',
    OMR: 'Omani Rial',
    PAB: 'Panamanian Balboa',
    PEN: 'Peruvian Sol',
    PGK: 'Papua New Guinean Kina',
    PHP: 'Philippine Peso',
    PKR: 'Pakistani Rupee',
    PLN: 'Polish Zloty',
    PYG: 'Paraguayan Guarani',
    QAR: 'Qatari Riyal',
    RON: 'Romanian Leu',
    RSD: 'Serbian Dinar',
    RUB: 'Russian Ruble',
    RWF: 'Rwandan Franc',
    SAR: 'Saudi Riyal',
    SBD: 'Solomon Islands Dollar',
    SCR: 'Seychellois Rupee',
    SDG: 'Sudanese Pound',
    SEK: 'Swedish Krona',
    SGD: 'Singapore Dollar',
    SHP: 'St. Helena Pound',
    SLE: 'Sierra Leonean Leone',
    SOS: 'Somali Shilling',
    SRD: 'Surinamese Dollar',
    SSP: 'South Sudanese Pound',
    STN: 'São Tomé & Príncipe Dobra',
    SVC: 'Salvadoran Colón',
    SYP: 'Syrian Pound',
    SZL: 'Swazi Lilangeni',
    THB: 'Thai Baht',
    TJS: 'Tajikistani Somoni',
    TMT: 'Turkmenistani Manat',
    TND: 'Tunisian Dinar',
    TOP: 'Tongan Paʻanga',
    TRY: 'Turkish Lira',
    TTD: 'Trinidad & Tobago Dollar',
    TWD: 'New Taiwan Dollar',
    TZS: 'Tanzanian Shilling',
    UAH: 'Ukrainian Hryvnia',
    UGX: 'Ugandan Shilling',
    USD: 'US Dollar',
    UYU: 'Uruguayan Peso',
    UZS: 'Uzbekistani Som',
    VES: 'Venezuelan Bolívar',
    VND: 'Vietnamese Dong',
    VUV: 'Vanuatu Vatu',
    WST: 'Samoan Tala',
    XAF: 'Central African CFA Franc',
    XCD: 'East Caribbean Dollar',
    XOF: 'West African CFA Franc',
    XPF: 'CFP Franc',
    YER: 'Yemeni Rial',
    ZAR: 'South African Rand',
    ZMW: 'Zambian Kwacha',
    ZWL: 'Zimbabwean Dollar (2009–2024)'
  }
}

export default en
