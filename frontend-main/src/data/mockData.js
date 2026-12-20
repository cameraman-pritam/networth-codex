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
    iconBoxClass: "bg-success-bg text-success",
    badgeAmount: 65,
    badgeShowSign: true,
    badgeText: null,
    badgeClass: "text-success bg-success-bg tabular-nums",
    amount: 420,
    valueText: null,
    title: "Available Balance",
    subtitle: "28 days of runway",
  },
  {
    id: "vaults",
    icon: "lock",
    iconBoxClass: "bg-accent-leisure-bg text-accent-leisure",
    badgeAmount: null,
    badgeText: "Locked",
    badgeClass:
      "text-light-on-surface dark:text-dark-on-surface bg-light-surface-container-low dark:bg-dark-surface-container-low",
    amount: 195,
    valueText: null,
    title: "Protected Vaults",
    subtitle: "Goa Trip & Hackathon",
  },
  {
    id: "outflows",
    icon: "receipt_long",
    iconBoxClass: "bg-accent-transport-bg text-accent-transport",
    badgeAmount: 14.06,
    badgeSuffix: "/d",
    badgeText: null,
    badgeClass:
      "text-light-on-surface dark:text-dark-on-surface bg-light-surface-container-low dark:bg-dark-surface-container-low tabular-nums",
    amount: 121.5,
    valueText: null,
    title: "Monthly Spend",
    subtitle: "18 recorded entries",
  },
  {
    id: "streak",
    icon: "local_fire_department",
    iconBoxClass: "bg-accent-food-bg text-accent-food",
    badgeAmount: null,
    badgeText: "On track",
    badgeClass: "text-success bg-success-bg",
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
    dotClass: "bg-accent-food",
    color: "#9A5204",
    dash: "140 352",
    offset: 0,
  },
  {
    name: "Leisure",
    amount: 32.5,
    dotClass: "bg-accent-leisure",
    color: "#6D28D9",
    dash: "95 352",
    offset: -140,
  },
  {
    name: "Study",
    amount: 24.8,
    dotClass: "bg-accent-stationery",
    color: "#0369A1",
    dash: "70 352",
    offset: -235,
  },
  {
    name: "Transit",
    amount: 16.0,
    dotClass: "bg-accent-transport",
    color: "#9D174D",
    dash: "47 352",
    offset: -305,
  },
];

export const DASHBOARD_RECENT_ENTRIES = [
  {
    id: "r1",
    item: "Hostel mess extra meal",
    field: "Food • Need",
    badgeClass: "bg-accent-food-bg text-accent-food",
    date: "18 Dec 2026",
    amount: 4.5,
    isCredit: false,
  },
  {
    id: "r2",
    item: "Lab printouts & bindings",
    field: "Study • Need",
    badgeClass: "bg-accent-stationery-bg text-accent-stationery",
    date: "15 Dec 2026",
    amount: 8.2,
    isCredit: false,
  },
  {
    id: "r3",
    item: "Late-night pizza split (1/4)",
    field: "Leisure • Want",
    badgeClass: "bg-accent-leisure-bg text-accent-leisure",
    date: "16 Dec 2026",
    amount: 12.0,
    isCredit: false,
  },
  {
    id: "r4",
    item: "Transit pass fare refund",
    field: "Refund",
    badgeClass: "bg-success-bg text-success",
    date: "14 Dec 2026",
    amount: 9.0,
    isCredit: true,
  },
];

export const INITIAL_TRACKER_ENTRIES = [
  {
    id: "t1",
    title: "Hostel mess extra meal",
    meta: "18 Dec",
    channel: "Digital",
    tag: "Digital • Need",
    tagClass: "bg-accent-food-bg text-accent-food",
    amount: 4.5,
    isCredit: false,
  },
  {
    id: "t2",
    title: "Late-night pizza split (1/4)",
    meta: "Group split • 16 Dec",
    channel: "Split",
    tag: "Split • Want",
    tagClass: "bg-accent-leisure-bg text-accent-leisure",
    amount: 12.0,
    isCredit: false,
  },
  {
    id: "t3",
    title: "Lab printouts & bindings",
    meta: "15 Dec",
    channel: "Cash",
    tag: "Cash • Need",
    tagClass: "bg-accent-stationery-bg text-accent-stationery",
    amount: 8.2,
    isCredit: false,
  },
  {
    id: "t4",
    title: "Transit pass fare refund",
    meta: "14 Dec",
    channel: "Refund",
    tag: "Refund",
    tagClass: "bg-success-bg text-success",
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
      "bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container",
    current: 195,
    target: 250,
    amountClass: "text-light-primary dark:text-dark-primary",
    barClass: "bg-light-primary dark:bg-dark-primary",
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
    iconBoxClass: "bg-success-bg text-success",
    current: 85,
    target: 85,
    amountClass: "text-success",
    barClass: "bg-success",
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
    kickerClass: "text-accent-food",
    valueText: "+18% Food",
    amount: null,
    suffix: "",
    desc: "Late-night delivery orders rose slightly after 10 PM during mid-terms.",
  },
  {
    id: "a2",
    kicker: "UNUSED SUBSCRIPTIONS",
    kickerClass: "text-light-error dark:text-dark-error",
    valueText: null,
    amount: 14.99,
    suffix: " / mo",
    desc: "Two quiet streaming trials renewed automatically. Canceling adds ~1.1 runway days.",
  },
  {
    id: "a3",
    kicker: "EXAM-WEEK ADJUSTMENT",
    kickerClass: "text-accent-stationery",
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
    valueClass: "text-success",
  },
  {
    id: "e2",
    label: "Local PII masking",
    value: "100% on-device",
    valueClass: "text-success",
  },
  {
    id: "e3",
    label: "Preview latency",
    value: "42 ms (sample data)",
    valueClass: "text-light-on-surface dark:text-dark-on-surface",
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
