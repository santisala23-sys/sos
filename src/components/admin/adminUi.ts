/** Shared design tokens for the admin panel */
export const adminUi = {
  page: "space-y-6",
  shell: "min-h-screen lg:pl-[17.5rem]",
  main: "mx-auto max-w-[88rem] px-4 py-5 sm:px-6 lg:px-8 lg:py-8",

  pageHeader: "relative overflow-hidden rounded-[28px] bg-celeste p-5 sm:p-7",
  pageHeaderGlow: "hidden",
  pageEyebrow: "text-[11px] font-medium uppercase tracking-[0.22em] text-petroleo/75",
  pageTitle: "mt-2 text-petroleo",
  pageDescription: "mt-3 max-w-2xl text-sm font-light leading-relaxed text-petroleo sm:text-base",

  toolbar: "flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-petroleo/10 bg-white px-4 py-3",
  card: "rounded-[22px] border border-petroleo/10 bg-white p-5 sm:p-6",
  cardTitle: "text-sm font-medium text-petroleo",
  cardSubtitle: "mt-1 text-sm text-neutral-500",
  sectionTitle: "text-base font-medium text-petroleo",

  tableWrap: "overflow-hidden overflow-x-auto rounded-[22px] border border-petroleo/10 bg-white",
  tableHead: "border-b border-petroleo/10 bg-celeste/50 text-[11px] uppercase tracking-[0.14em] text-petroleo",
  tableRow: "transition-colors hover:bg-celeste/30",
  tableCell: "px-4 py-3.5 text-sm text-neutral-700",

  input:
    "w-full rounded-2xl border border-petroleo/20 bg-white py-2.5 pl-10 pr-4 text-sm text-petroleo placeholder:text-neutral-400 focus:border-violeta focus:outline-none focus:ring-2 focus:ring-violeta/20",
  inputPlain:
    "rounded-2xl border border-petroleo/20 bg-white px-3.5 py-2.5 text-sm text-petroleo placeholder:text-neutral-400 focus:border-violeta focus:outline-none focus:ring-2 focus:ring-violeta/20",
  label: "block text-sm font-medium text-petroleo",

  subTabGroup: "inline-flex flex-wrap gap-1 rounded-[22px] border border-petroleo/10 bg-white p-1",
  subTabActive: "rounded-full bg-petroleo px-4 py-2 text-sm font-medium text-crema",
  subTabInactive: "rounded-full px-4 py-2 text-sm font-medium text-petroleo transition-colors hover:bg-celeste",

  refreshBtn:
    "inline-flex items-center gap-2 rounded-full border-2 border-petroleo px-4 py-2 text-sm font-medium text-petroleo transition-colors hover:bg-petroleo hover:text-crema",
  primaryBtn:
    "inline-flex items-center justify-center gap-2 rounded-full border-2 border-violeta bg-violeta px-5 py-2.5 text-sm font-medium text-crema transition-transform hover:-translate-y-0.5 disabled:opacity-60",
  secondaryBtn:
    "inline-flex items-center justify-center gap-2 rounded-full border-2 border-petroleo/25 bg-white px-5 py-2.5 text-sm font-medium text-petroleo transition-colors hover:border-petroleo",
  editBtn:
    "inline-flex items-center gap-1.5 rounded-full border border-petroleo/20 bg-celeste px-3 py-1.5 text-xs font-medium text-petroleo transition-colors hover:border-petroleo",

  loading: "flex items-center gap-2 text-sm text-neutral-500",
  empty: "rounded-[22px] border border-dashed border-petroleo/25 bg-white px-6 py-12 text-center text-sm text-neutral-500",

  alertError:
    "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800",
  alertSuccess:
    "rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800",
  alertWarning:
    "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900",

  panelOverlay: "absolute inset-0 bg-neutral-900/50 backdrop-blur-[2px]",
  panelAside:
    "relative flex h-full w-full max-w-lg flex-col border-l border-violet-100 bg-white shadow-2xl shadow-violet-900/10",
  panelHeader:
    "flex items-center justify-between border-b border-neutral-100 bg-gradient-to-r from-violet-50/80 to-white px-5 py-4",
  panelBody: "flex-1 overflow-y-auto px-5 py-5",
  panelSection:
    "rounded-xl border border-neutral-100 bg-neutral-50/90 p-4 text-sm text-neutral-700",
  formCard:
    "rounded-2xl border border-violet-100/80 bg-white p-6 shadow-lg shadow-violet-500/5",
} as const;

export const adminStatAccents = {
  violet: { card: "border-violeta bg-violeta text-crema", icon: "bg-crema text-violeta" },
  red: { card: "border-red-200 bg-red-50 text-red-950", icon: "bg-red-600 text-white" },
  green: { card: "border-menta bg-menta text-petroleo", icon: "bg-petroleo text-menta" },
  amber: { card: "border-amarillo bg-amarillo text-petroleo", icon: "bg-petroleo text-amarillo" },
  blue: { card: "border-celeste bg-celeste text-petroleo", icon: "bg-petroleo text-celeste" },
  neutral: { card: "border-petroleo/10 bg-white text-petroleo", icon: "bg-petroleo text-crema" },
} as const;

export type AdminStatAccent = keyof typeof adminStatAccents;
