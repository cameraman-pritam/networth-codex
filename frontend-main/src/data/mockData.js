export const STUDENT_PROFILE = {
  initials: "NW",
  name: "Student Account",
  firstName: "there",
  subtitle: "Student Plan",
  runwayDays: 28,
};

export const SIDEBAR_VAULT = {
  name: "Goa Winter Trip",
  progressPct: 78,
  current: 195,
  target: 250,
};

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Overview", icon: "dashboard" },
  { to: "/tracker", label: "Ledger", icon: "receipt_long" },
  { to: "/goals", label: "Vaults", icon: "lock" },
  { to: "/challenges", label: "Guardrails", icon: "local_fire_department" },
  { to: "/analytics", label: "Insights", icon: "insights" },
  { to: "/settings", label: "Settings", icon: "tune" },
];

export const DASHBOARD_KPIS = [
  {
    id: "balance",
    icon: "account_balance",
    iconBoxClass:
      "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green",
    badgeAmount: 65,
    badgeShowSign: true,
    badgeText: null,
    badgeClass:
      "text-success bg-success-bg dark:bg-mocha-green/15 dark:text-mocha-green tabular-nums",
    amount: 420,
    valueText: null,
    title: "Available Balance",
    subtitle: "28 days of runway",
  },
  {
    id: "vaults",
    icon: "lock",
    iconBoxClass:
      "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    badgeAmount: null,
    badgeText: "Locked",
    badgeClass:
      "text-light-on-surface bg-light-surface-container-low dark:text-mocha-lavender dark:bg-mocha-lavender/15",
    amount: 195,
    valueText: null,
    title: "Protected Vaults",
    subtitle: "Goa Trip & Hackathon",
  },
  {
    id: "outflows",
    icon: "receipt_long",
    iconBoxClass:
      "bg-accent-transport-bg text-accent-transport dark:bg-mocha-pink/15 dark:text-mocha-pink",
    badgeAmount: 14.06,
    badgeSuffix: "/d",
    badgeText: null,
    badgeClass:
      "text-light-on-surface bg-light-surface-container-low dark:text-mocha-sky dark:bg-mocha-sky/15 tabular-nums",
    amount: 121.5,
    valueText: null,
    title: "Monthly Spend",
    subtitle: "18 recorded entries",
  },
  {
    id: "streak",
    icon: "local_fire_department",
    iconBoxClass:
      "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    badgeAmount: null,
    badgeText: "On track",
    badgeClass:
      "text-success bg-success-bg dark:bg-mocha-teal/15 dark:text-mocha-teal",
    amount: null,
    valueText: "12 Days",
    title: "Steady Streak",
    subtitle: "Within daily ceiling",
  },
];

export const DASHBOARD_FIELD_SPEND = [
  {
    name: "Food",
    amount: 48.2,
    dotClass: "bg-accent-food dark:bg-mocha-peach",
    color: "#fe640b",
    darkColor: "#de9263",
    dash: "140 352",
    offset: 0,
  },
  {
    name: "Leisure",
    amount: 32.5,
    dotClass: "bg-accent-leisure dark:bg-mocha-mauve",
    color: "#8839ef",
    darkColor: "#b086df",
    dash: "95 352",
    offset: -140,
  },
  {
    name: "Study",
    amount: 24.8,
    dotClass: "bg-accent-stationery dark:bg-mocha-blue",
    color: "#1e66f5",
    darkColor: "#6997e0",
    dash: "70 352",
    offset: -235,
  },
  {
    name: "Transit",
    amount: 16.0,
    dotClass: "bg-accent-transport dark:bg-mocha-pink",
    color: "#ea76cb",
    darkColor: "#d89cc7",
    dash: "47 352",
    offset: -305,
  },
];

export const DASHBOARD_RECENT_ENTRIES = [
  {
    id: "r1",
    item: "Hostel mess extra meal",
    field: "Food • Need",
    badgeClass:
      "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    date: "18 Dec 2026",
    amount: 4.5,
    isCredit: false,
  },
  {
    id: "r2",
    item: "Lab printouts & bindings",
    field: "Study • Need",
    badgeClass:
      "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-blue/15 dark:text-mocha-blue",
    date: "15 Dec 2026",
    amount: 8.2,
    isCredit: false,
  },
  {
    id: "r3",
    item: "Late-night pizza split (1/4)",
    field: "Leisure • Want",
    badgeClass:
      "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    date: "16 Dec 2026",
    amount: 12.0,
    isCredit: false,
  },
  {
    id: "r4",
    item: "Transit pass fare refund",
    field: "Refund",
    badgeClass:
      "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green",
    date: "14 Dec 2026",
    amount: 9.0,
    isCredit: true,
  },
];

export const INITIAL_TRACKER_ENTRIES = [
  {
    id: "t1",
    title: "Late-night delivery order",
    meta: "19 Dec",
    channel: "Digital",
    category: "Food",
    tag: "Food • Digital",
    tagClass:
      "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    amount: 8.5,
    isCredit: false,
  },
  {
    id: "t2",
    title: "Music & cloud subscription",
    meta: "18 Dec",
    channel: "Digital",
    category: "Leisure",
    tag: "Leisure • Digital",
    tagClass:
      "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    amount: 6.0,
    isCredit: false,
  },
  {
    id: "t3",
    title: "Late-night pizza split (1/4)",
    meta: "Group split • 16 Dec",
    channel: "Split",
    category: "Leisure",
    tag: "Leisure • Split",
    tagClass:
      "bg-accent-leisure-bg text-accent-leisure dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    amount: 12.0,
    isCredit: false,
  },
  {
    id: "t4",
    title: "Lab printouts & bindings",
    meta: "15 Dec",
    channel: "Cash",
    category: "Study",
    tag: "Study • Cash",
    tagClass:
      "bg-accent-stationery-bg text-accent-stationery dark:bg-mocha-blue/15 dark:text-mocha-blue",
    amount: 8.2,
    isCredit: false,
  },
  {
    id: "t5",
    title: "Metro smart card top-up",
    meta: "15 Dec",
    channel: "Digital",
    category: "Transit",
    tag: "Transit • Digital",
    tagClass:
      "bg-accent-transport-bg text-accent-transport dark:bg-mocha-pink/15 dark:text-mocha-pink",
    amount: 5.0,
    isCredit: false,
  },
  {
    id: "t6",
    title: "Hostel mess extra meal",
    meta: "14 Dec",
    channel: "Digital",
    category: "Food",
    tag: "Food • Digital",
    tagClass:
      "bg-accent-food-bg text-accent-food dark:bg-mocha-peach/15 dark:text-mocha-peach",
    amount: 4.5,
    isCredit: false,
  },
  {
    id: "t7",
    title: "Transit pass fare refund",
    meta: "14 Dec",
    channel: "Refund",
    category: "Refund",
    tag: "Refund",
    tagClass:
      "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green",
    amount: 9.0,
    isCredit: true,
  },
];

export const INITIAL_VAULTS = [
  {
    id: "v1",
    name: "Goa Winter Trip",
    subtitle: "Target: 8 Jan 2027 • Weekly lock",
    weeklyAmount: 20,
    icon: "lock",
    iconBoxClass:
      "bg-light-secondary-container text-light-on-secondary-container dark:bg-mocha-mauve/15 dark:text-mocha-mauve",
    current: 195,
    target: 250,
    amountClass: "text-light-primary dark:text-mocha-mauve",
    barClass:
      "bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-pink",
    footerLeft: "24-hour unlock cooldown active",
    gapAmount: 55,
    complete: false,
  },
  {
    id: "v2",
    name: "Weekend Hackathon",
    subtitle: "Target: 22 Jan 2027 • Fully funded",
    weeklyAmount: null,
    icon: "verified",
    iconBoxClass:
      "bg-success-bg text-success dark:bg-mocha-green/15 dark:text-mocha-green",
    current: 85,
    target: 85,
    amountClass: "text-success dark:text-mocha-green",
    barClass: "bg-success dark:bg-mocha-green",
    footerLeft: null,
    gapAmount: 0,
    complete: true,
  },
];

export const MICRO_EARN_IDEAS = [
  { id: "m1", label: "Peer tutoring session (2 hrs)", amount: 30 },
  { id: "m2", label: "Sell last semester textbooks", amount: 25 },
];

export const OPT_DOWN_SCRIPTS = [
  {
    id: "s1",
    title: "Skipping a pricey cafe run",
    quote:
      '"Keeping things light this month for the Goa trip—happy to grab chai near campus instead."',
  },
  {
    id: "s2",
    title: "Passing on a group cab split",
    quote:
      '"I will take the metro back to stay on budget this week—catch you all at the gate at 7."',
  },
];

export const ANALYTICS_CARDS = [
  {
    id: "a1",
    kicker: "CATEGORY TREND",
    kickerClass: "text-accent-food dark:text-mocha-peach",
    valueText: "+18% Food",
    amount: null,
    suffix: "",
    desc: "Late-night delivery orders rose slightly after 10 PM during mid-terms.",
  },
  {
    id: "a2",
    kicker: "UNUSED SUBSCRIPTIONS",
    kickerClass: "text-light-error dark:text-mocha-red",
    valueText: null,
    amount: 14.99,
    suffix: " / mo",
    desc: "Two quiet streaming trials renewed automatically. Canceling adds ~1.1 runway days.",
  },
  {
    id: "a3",
    kicker: "EXAM-WEEK ADJUSTMENT",
    kickerClass: "text-accent-stationery dark:text-mocha-sky",
    valueText: null,
    amount: 22.4,
    showSign: true,
    suffix: "",
    desc: "Expected coffee and print spend during finals; already buffered for next month.",
  },
];

export const EVAL_STRIP_ITEMS = [
  {
    id: "e1",
    label: "Categorization accuracy",
    value: "99.2% rule-based",
    valueClass: "text-success dark:text-mocha-green",
  },
  {
    id: "e2",
    label: "Local PII masking",
    value: "100% on-device",
    valueClass: "text-success dark:text-mocha-teal",
  },
  {
    id: "e3",
    label: "Preview latency",
    value: "42 ms (sample data)",
    valueClass: "text-light-on-surface dark:text-mocha-lavender",
  },
];

export const CSV_EXPORT_COLUMNS = [
  "date",
  "description",
  "channel",
  "category",
  "amount_minor",
  "currency",
  "status",
];
