import React, { useMemo, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gauge,
  Layers,
  LineChart,
  Megaphone,
  Network,
  Shield,
  Sparkles,
  Users,
  Wrench,
  Pencil,
  X,
  Save,
  Plus,
  Trash2,
  AlertTriangle,
  Download,
  Cloud,
  CloudOff,
  Loader2,
  RefreshCw,
} from "lucide-react";

// LocalStorage key
const STORAGE_KEY = "timeline-ai4code-events";

// JSONBin.io configuration
// Set these in your .env file or replace with your values
const JSONBIN_API_KEY = import.meta.env.VITE_JSONBIN_API_KEY || "";
const JSONBIN_BIN_ID = import.meta.env.VITE_JSONBIN_BIN_ID || "";

// Helper to save to localStorage (used as cache)
const saveToLocalStorage = (events) => {
  try {
    const eventsToSave = events.map(({ icon, ...rest }) => rest);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(eventsToSave));
  } catch (e) {
    console.error("Failed to save to localStorage:", e);
  }
};

// Helper to load from localStorage
const loadFromLocalStorage = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error("Failed to load from localStorage:", e);
  }
  return null;
};

// JSONBin.io API helpers
const saveToJsonBin = async (events) => {
  if (!JSONBIN_API_KEY || !JSONBIN_BIN_ID) {
    console.warn("JSONBin not configured, using localStorage only");
    return false;
  }

  try {
    const eventsToSave = events.map(({ icon, ...rest }) => rest);
    const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Master-Key": JSONBIN_API_KEY,
      },
      body: JSON.stringify({ events: eventsToSave, updatedAt: new Date().toISOString() }),
    });

    if (!response.ok) {
      throw new Error(`JSONBin save failed: ${response.status}`);
    }

    console.log("Saved to JSONBin successfully");
    return true;
  } catch (e) {
    console.error("Failed to save to JSONBin:", e);
    return false;
  }
};

const loadFromJsonBin = async () => {
  if (!JSONBIN_API_KEY || !JSONBIN_BIN_ID) {
    console.warn("JSONBin not configured, using localStorage only");
    return null;
  }

  try {
    const response = await fetch(`https://api.jsonbin.io/v3/b/${JSONBIN_BIN_ID}/latest`, {
      headers: {
        "X-Master-Key": JSONBIN_API_KEY,
      },
    });

    if (!response.ok) {
      throw new Error(`JSONBin load failed: ${response.status}`);
    }

    const data = await response.json();
    console.log("Loaded from JSONBin successfully");
    return data.record?.events || null;
  } catch (e) {
    console.error("Failed to load from JSONBin:", e);
    return null;
  }
};

// Icon mapping for restoring icons after loading from localStorage
const iconMap = {
  Network,
  LineChart,
  Sparkles,
  Users,
  Megaphone,
  Gauge,
};

// Type config with default values
const typeConfig = {
  committee: {
    iconName: "LineChart",
    tone: "neutral",
    detailStep: "t3",
    defaultAgenda: [
      "KPIs : adoption & impact (tendances, écarts, actions)",
      "Use cases : avancement, blocages, décisions",
      "Partage veille : 1 pratique / 1 outil / 1 retour d'expérience",
      "Prochaines priorités (backlog 4 semaines)",
    ],
  },
  workshop: {
    iconName: "Sparkles",
    tone: "purple",
    detailStep: "t1",
  },
  training: {
    iconName: "Users",
    tone: "blue",
    detailStep: "t2",
  },
  keynote: {
    iconName: "Megaphone",
    tone: "red",
    detailStep: "t3",
  },
  maturity: {
    iconName: "Gauge",
    tone: "green",
    detailStep: "t3",
  },
};

const Badge = ({ children, tone = "neutral" }) => {
  const tones = {
    neutral: "bg-zinc-100 text-zinc-800 border-zinc-200",
    green: "bg-emerald-50 text-emerald-800 border-emerald-200",
    blue: "bg-sky-50 text-sky-800 border-sky-200",
    amber: "bg-amber-50 text-amber-900 border-amber-200",
    purple: "bg-violet-50 text-violet-900 border-violet-200",
    red: "bg-rose-50 text-rose-900 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${
        tones[tone] || tones.neutral
      }`}
    >
      {children}
    </span>
  );
};

const Card = ({ children, className = "" }) => (
  <div
    className={`rounded-2xl border border-zinc-200 bg-white/80 shadow-sm backdrop-blur ${className}`}
  >
    {children}
  </div>
);

const SectionTitle = ({ icon: Icon, title, subtitle }) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 rounded-xl border border-zinc-200 bg-white p-2 shadow-sm">
      <Icon className="h-5 w-5" />
    </div>
    <div>
      <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
      {subtitle ? (
        <p className="mt-1 text-sm text-zinc-600">{subtitle}</p>
      ) : null}
    </div>
  </div>
);

const IconBullet = ({ icon: Icon, children }) => (
  <div className="flex gap-3">
    <div className="mt-0.5 rounded-lg bg-zinc-50 p-1.5">
      <Icon className="h-4 w-4" />
    </div>
    <div className="text-sm text-zinc-700 leading-relaxed">{children}</div>
  </div>
);

const timelineSteps = [
  {
    id: "t0",
    label: "Temps 0",
    title: "Kickoff Comité AI4Code",
    status: "now",
    icon: Network,
    headline: "Lancer le pilotage, aligner, et rendre le comité rapidement autonome.",
    highlights: [
      "Objectifs (2–3 priorités)",
      "Cadre de mesure/suivi (KPIs + collecte)",
      "Équipes / référents / rituels",
      "Planifier le 1er workshop Use Cases",
      "Backlog initial : AI Policy, workshops, formations, use cases pilotes",
    ],
    outputs: [
      {
        k: "Décisions",
        v: "Priorités du programme + rituels + ownership",
      },
      {
        k: "Artefacts",
        v: "Backlog de chantiers + template CR + première version des KPIs",
      },
    ],
  },
  {
    id: "t1",
    label: "Temps 1",
    title: "Workshops Use Cases",
    status: "planned",
    icon: Sparkles,
    headline:
      "Identifier des cas d'usage implémentables, à fort impact — et enclencher des pilotes.",
    highlights: [
      "1h30 par équipe",
      "Priorisation : impact × faisabilité × risque",
      "Plan d'implémentation concret",
      "Sélection de 1–2 use cases pilotes",
    ],
    outputs: [
      { k: "Liste priorisée", v: "Use cases par équipe, score impact/faisabilité" },
      { k: "Plan pilote", v: "Backlog + critères de succès + risques" },
    ],
  },
  {
    id: "t2",
    label: "Temps 2",
    title: "Formations sur-mesure",
    status: "in-progress",
    icon: Users,
    headline:
      "Monter en compétence par niveau, avec mise en pratique sur vos sujets réels.",
    badges: [
      { tone: "green", text: "2 Context Engineering déjà réalisées" },
      { tone: "blue", text: "3 sessions restantes à calibrer / planifier" },
    ],
    highlights: [
      "Par niveau (leads / confirmés / débutants IA4Code)",
      "Patterns réutilisables : prompts, règles, checklists, conventions",
      "Modules possibles : AI Assisted Development, Context Engineering, DDD with AI, AI Toolchain",
    ],
    outputs: [
      { k: "Kit de pratique", v: "Templates + conventions + exemples réutilisables" },
      { k: "Alignement", v: "Règles de travail et garde-fous partagés" },
    ],
  },
  {
    id: "t3",
    label: "Temps 3",
    title: "Pilotage 6 mois : KPIs, support, industrialisation",
    status: "planned",
    icon: LineChart,
    headline:
      "Mesurer, ajuster, débloquer, et capitaliser dans un playbook source de vérité IA4Code.",
    highlights: [
      "Suivi adoption & impact via KPIs + ajustements continus",
      "Support terrain : déblocages, revues d'implémentations, recommandations",
      "Capitalisation : playbook / guidelines / policies / retours d'expérience",
    ],
    outputs: [
      { k: "Tableau de bord", v: "KPIs version light → enrichie" },
      { k: "Playbook", v: "Documents & ressources : la source de vérité IA4Code" },
    ],
  },
];

const perimeterItems = [
  {
    icon: Shield,
    title: "Audit IA & Software",
    desc: "Baseline pratiques / delivery / qualité / sécurité",
  },
  {
    icon: Layers,
    title: "Feuille de route IA",
    desc: "Priorités, séquencement, dépendances",
  },
  {
    icon: LineChart,
    title: "KPIs d'adoption & d'impact",
    desc: "Définition + méthode de collecte + suivi",
  },
  {
    icon: Users,
    title: "5 formations sur-mesure",
    desc: "(2 Context Engineering déjà réalisées)",
  },
  {
    icon: Sparkles,
    title: "4 workshops Use Cases",
    desc: "1h30 par équipe : cadrage, priorisation, quick wins, risques",
  },
  {
    icon: Megaphone,
    title: "2 keynotes expert",
    desc: "Embarquer / aligner / approfondir (ouvert freelances)",
  },
  {
    icon: Gauge,
    title: "AI Maturity Score × 2",
    desc: "Deux itérations (mars & juin)",
  },
  {
    icon: Wrench,
    title: "6 mois de support",
    desc: "+ animation mensuelle du comité AI4Code",
  },
];

const committee = {
  title: "Comité AI4Code (mensuel)",
  duration: "45–60 min",
  agenda: [
    "KPIs : adoption & impact (tendances, écarts, actions)",
    "Use cases : avancement, blocages, décisions",
    "Partage veille : 1 pratique / 1 outil / 1 retour d'expérience",
    "Prochaines priorités (backlog 4 semaines)",
  ],
  deliverables: [
    "CR + décisions + actions (owners, échéances)",
    "Tableau de bord KPIs (light → enrichi)",
  ],
};

const defaultKickoffAgenda = [
  "Objectifs du programme (2–3)",
  "Définir la méthode de mesure d'impact et KPI",
  "Valider les outils/technos",
  "Définir/planifier le 1er atelier use case (valider le périmètre d'équipe)",
  "Valider/scoper le groupe pour formation Agentic Coding 101",
];

const defaultCommitteeAgenda = [
  "KPIs : adoption & impact (tendances, écarts, actions)",
  "Use cases : avancement, blocages, décisions",
  "Partage veille : 1 pratique / 1 outil / 1 retour d'expérience",
  "Prochaines priorités (backlog 4 semaines)",
];

const prereqs = {
  owners: [
    "1 sponsor + 1 lead opérationnel",
    "1 référent par équipe",
    "Référent intégration/SRS",
  ],
  suggestedNames: [
    "Richard",
    "Alix",
    "Niko",
    "Maroua",
    "Damien",
    "Cyril ?",
    "(intégration/SRS)",
  ],
  channel: "Un canal unique (Teams/Slack) pour support & diffusion des ressources",
};

const statusPill = (status) => {
  if (status === "done") return <Badge tone="green">Terminé</Badge>;
  if (status === "in-progress") return <Badge tone="blue">En cours</Badge>;
  if (status === "now") return <Badge tone="amber">À lancer</Badge>;
  return <Badge tone="neutral">À venir</Badge>;
};

const StepCard = ({ step, isOpen, onToggle }) => {
  const Icon = step.icon;
  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-zinc-900/80 via-zinc-900/10 to-transparent" />

      <button
        onClick={onToggle}
        className="w-full text-left p-5 md:p-6 hover:bg-zinc-50/60 transition"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-sm">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-zinc-500">{step.label}</span>
                {statusPill(step.status)}
                {step.badges?.map((b) => (
                  <Badge key={b.text} tone={b.tone}>
                    {b.text}
                  </Badge>
                ))}
              </div>
              <h3 className="mt-1 text-base md:text-lg font-semibold text-zinc-900">
                {step.title}
              </h3>
              <p className="mt-1 text-sm text-zinc-600">{step.headline}</p>
            </div>
          </div>

          <div className="mt-1 shrink-0 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 shadow-sm">
            <span className="inline-flex items-center gap-1">
              {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              Détails
            </span>
          </div>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="border-t border-zinc-200"
          >
            <div className="p-5 md:p-6 grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Points clés
                </div>
                <div className="space-y-2">
                  {step.highlights.map((h) => (
                    <IconBullet key={h} icon={CheckCircle2}>
                      {h}
                    </IconBullet>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Sorties attendues
                </div>
                <div className="space-y-3">
                  {step.outputs.map((o) => (
                    <div
                      key={o.k}
                      className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
                    >
                      <div className="text-sm font-semibold text-zinc-900">{o.k}</div>
                      <div className="mt-1 text-sm text-zinc-700">{o.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Card>
  );
};

const Segmented = ({ value, onChange, options }) => (
  <div className="inline-flex rounded-2xl border border-zinc-200 bg-white p-1 shadow-sm">
    {options.map((opt) => {
      const active = value === opt.value;
      return (
        <button
          key={opt.value}
          onClick={() => onChange(opt.value)}
          className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
            active
              ? "bg-zinc-900 text-white"
              : "text-zinc-700 hover:bg-zinc-50"
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

const Milestone = ({ title, subtitle }) => (
  <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
    <div className="flex items-start gap-3">
      <div className="mt-0.5 rounded-xl border border-zinc-200 bg-white p-2 shadow-sm">
        <Calendar className="h-5 w-5" />
      </div>
      <div>
        <div className="text-sm font-semibold text-zinc-900">{title}</div>
        <div className="mt-1 text-sm text-zinc-600">{subtitle}</div>
      </div>
    </div>
  </div>
);

const months = [
  { id: "feb", label: "Févr.", year: 2025 },
  { id: "mar", label: "Mars", year: 2025 },
  { id: "apr", label: "Avr.", year: 2025 },
  { id: "may", label: "Mai", year: 2025 },
  { id: "jun", label: "Juin", year: 2025 },
  { id: "jul", label: "Juil.", year: 2025 },
];

const getMonthIdFromDate = (dateStr) => {
  if (!dateStr) return "feb";
  const date = new Date(dateStr);
  const month = date.getMonth();
  const monthMap = {
    0: "feb",
    1: "feb",
    2: "mar",
    3: "apr",
    4: "may",
    5: "jun",
    6: "jul",
    7: "jul",
    8: "jul",
    9: "jul",
    10: "feb",
    11: "feb",
  };
  return monthMap[month] || "feb";
};

const formatDateDisplay = (dateStr) => {
  if (!dateStr) return "Non définie";
  const date = new Date(dateStr);
  return date.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Initial events data with dates and agenda
const createInitialEvents = () => [
  {
    id: "kickoff",
    date: "2025-02-15",
    type: "committee",
    title: "Kickoff Comité AI4Code",
    subtitle: "Démarrage + cadre de pilotage",
    iconName: "Network",
    detailStep: "t0",
    tone: "amber",
    agenda: [...defaultKickoffAgenda],
    meta: {
      freq: "Mensuel ensuite",
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
    },
  },
  {
    id: "committee-feb",
    date: "2025-02-28",
    type: "committee",
    title: "Comité AI4Code",
    subtitle: "45–60 min (KPIs, décisions, backlog)",
    iconName: "LineChart",
    detailStep: "t3",
    tone: "neutral",
    agenda: [...defaultCommitteeAgenda],
    meta: {
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
      deliverables: "CR + actions + tableau de bord KPIs (light → enrichi)",
    },
  },
  {
    id: "committee-mar",
    date: "2025-03-15",
    type: "committee",
    title: "Comité AI4Code",
    subtitle: "45–60 min (KPIs, décisions, backlog)",
    iconName: "LineChart",
    detailStep: "t3",
    tone: "neutral",
    agenda: [...defaultCommitteeAgenda],
    meta: {
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
      deliverables: "CR + actions + tableau de bord KPIs (light → enrichi)",
    },
  },
  {
    id: "committee-apr",
    date: "2025-04-15",
    type: "committee",
    title: "Comité AI4Code",
    subtitle: "45–60 min (KPIs, décisions, backlog)",
    iconName: "LineChart",
    detailStep: "t3",
    tone: "neutral",
    agenda: [...defaultCommitteeAgenda],
    meta: {
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
      deliverables: "CR + actions + tableau de bord KPIs (light → enrichi)",
    },
  },
  {
    id: "committee-may",
    date: "2025-05-15",
    type: "committee",
    title: "Comité AI4Code",
    subtitle: "45–60 min (KPIs, décisions, backlog)",
    iconName: "LineChart",
    detailStep: "t3",
    tone: "neutral",
    agenda: [...defaultCommitteeAgenda],
    meta: {
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
      deliverables: "CR + actions + tableau de bord KPIs (light → enrichi)",
    },
  },
  {
    id: "committee-jun",
    date: "2025-06-15",
    type: "committee",
    title: "Comité AI4Code",
    subtitle: "45–60 min (KPIs, décisions, backlog)",
    iconName: "LineChart",
    detailStep: "t3",
    tone: "neutral",
    agenda: [...defaultCommitteeAgenda],
    meta: {
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
      deliverables: "CR + actions + tableau de bord KPIs (light → enrichi)",
    },
  },
  {
    id: "committee-jul",
    date: "2025-07-15",
    type: "committee",
    title: "Comité AI4Code",
    subtitle: "45–60 min (KPIs, décisions, backlog)",
    iconName: "LineChart",
    detailStep: "t3",
    tone: "neutral",
    agenda: [...defaultCommitteeAgenda],
    meta: {
      participants: "Richard, Alix, Niko, Maroua, Damien, Cyril ?, + référent intégration/SRS",
      deliverables: "CR + actions + tableau de bord KPIs (light → enrichi)",
    },
  },
  {
    id: "ws-1",
    date: "2025-02-20",
    type: "workshop",
    title: "Atelier Use Cases #1",
    subtitle: "1h30 — cadrage & priorisation",
    iconName: "Sparkles",
    detailStep: "t1",
    tone: "purple",
  },
  {
    id: "ws-2",
    date: "2025-03-10",
    type: "workshop",
    title: "Atelier Use Cases #2",
    subtitle: "1h30 — quick wins + risques",
    iconName: "Sparkles",
    detailStep: "t1",
    tone: "purple",
  },
  {
    id: "ws-3",
    date: "2025-04-08",
    type: "workshop",
    title: "Atelier Use Cases #3",
    subtitle: "1h30 — plan d'implémentation",
    iconName: "Sparkles",
    detailStep: "t1",
    tone: "purple",
  },
  {
    id: "ws-4",
    date: "2025-05-12",
    type: "workshop",
    title: "Atelier Use Cases #4",
    subtitle: "1h30 — sélection pilotes",
    iconName: "Sparkles",
    detailStep: "t1",
    tone: "purple",
  },
  {
    id: "tr-1",
    date: "2025-03-20",
    type: "training",
    title: "Formation sur-mesure #1",
    subtitle: "Par niveau — pratique sur sujets réels",
    iconName: "Users",
    detailStep: "t2",
    tone: "blue",
  },
  {
    id: "tr-2",
    date: "2025-04-22",
    type: "training",
    title: "Formation sur-mesure #2",
    subtitle: "Toolchain / patterns / conventions",
    iconName: "Users",
    detailStep: "t2",
    tone: "blue",
  },
  {
    id: "tr-3",
    date: "2025-05-20",
    type: "training",
    title: "Formation sur-mesure #3",
    subtitle: "Consolidation + diffusion",
    iconName: "Users",
    detailStep: "t2",
    tone: "blue",
  },
  {
    id: "kn-1",
    date: "2025-03-25",
    type: "keynote",
    title: "Keynote expert #1",
    subtitle: "Embarquer / aligner (ouvert freelances)",
    iconName: "Megaphone",
    detailStep: "t3",
    tone: "red",
  },
  {
    id: "kn-2",
    date: "2025-06-20",
    type: "keynote",
    title: "Keynote expert #2",
    subtitle: "Approfondir / partager retours",
    iconName: "Megaphone",
    detailStep: "t3",
    tone: "red",
  },
  {
    id: "ams-1",
    date: "2025-03-31",
    type: "maturity",
    title: "AI Maturity Score — itération #1",
    subtitle: "Mesure intermédiaire (mars)",
    iconName: "Gauge",
    detailStep: "t3",
    tone: "green",
  },
  {
    id: "ams-2",
    date: "2025-06-30",
    type: "maturity",
    title: "AI Maturity Score — itération #2",
    subtitle: "Mesure de consolidation (juin)",
    iconName: "Gauge",
    detailStep: "t3",
    tone: "green",
  },
];

// Add icon property to events
const addIconsToEvents = (events) => {
  return events.map((ev) => ({
    ...ev,
    icon: iconMap[ev.iconName] || Network,
  }));
};

const toneStyles = {
  neutral: {
    dot: "bg-zinc-900",
    ring: "ring-zinc-900/20",
    soft: "bg-zinc-100 text-zinc-800 border-zinc-200",
  },
  amber: {
    dot: "bg-amber-600",
    ring: "ring-amber-600/20",
    soft: "bg-amber-50 text-amber-900 border-amber-200",
  },
  purple: {
    dot: "bg-violet-600",
    ring: "ring-violet-600/20",
    soft: "bg-violet-50 text-violet-900 border-violet-200",
  },
  blue: {
    dot: "bg-sky-600",
    ring: "ring-sky-600/20",
    soft: "bg-sky-50 text-sky-800 border-sky-200",
  },
  red: {
    dot: "bg-rose-600",
    ring: "ring-rose-600/20",
    soft: "bg-rose-50 text-rose-900 border-rose-200",
  },
  green: {
    dot: "bg-emerald-600",
    ring: "ring-emerald-600/20",
    soft: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
};

const lanes = [
  {
    type: "committee",
    label: "Comités",
    tone: "neutral",
    icon: LineChart,
    hint: "1×/mois",
  },
  {
    type: "workshop",
    label: "Use Cases",
    tone: "purple",
    icon: Sparkles,
    hint: "Ateliers 1h30",
  },
  {
    type: "training",
    label: "Formations",
    tone: "blue",
    icon: Users,
    hint: "3 sessions",
  },
  {
    type: "keynote",
    label: "Keynotes",
    tone: "red",
    icon: Megaphone,
    hint: "2 sessions",
  },
  {
    type: "maturity",
    label: "AI Maturity",
    tone: "green",
    icon: Gauge,
    hint: "Mars & Juin",
  },
];

const LegendToggle = ({ label, active, tone, onClick }) => {
  const s = toneStyles[tone] || toneStyles.neutral;
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm font-semibold transition shadow-sm ${
        active ? s.soft : "bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50"
      }`}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${active ? s.dot : "bg-zinc-300"}`} />
      {label}
    </button>
  );
};

const Marker = ({ event, active, onClick }) => {
  const Icon = event.icon;
  const t = event.tone || "neutral";
  const s = toneStyles[t] || toneStyles.neutral;

  const isBig = event.id === "kickoff" || event.type === "maturity";

  if (isBig) {
    return (
      <button
        onClick={onClick}
        className={`group inline-flex max-w-full items-center gap-2 rounded-2xl border px-3 py-2 shadow-sm transition ${
          active
            ? "border-zinc-900 bg-white"
            : `border-zinc-200 bg-white/80 hover:bg-zinc-50/60`
        }`}
      >
        <span className={`inline-flex h-8 w-8 items-center justify-center rounded-2xl ring-4 ${s.ring} ${s.dot}`}>
          <Icon className="h-4 w-4 text-white" />
        </span>
        <span className="min-w-0">
          <div className="text-sm font-semibold text-zinc-900 truncate">{event.title}</div>
          <div className="text-xs text-zinc-600 truncate">{event.subtitle}</div>
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={onClick}
      className={`group inline-flex items-center gap-2 rounded-full border px-2.5 py-1.5 shadow-sm transition ${
        active ? "border-zinc-900 bg-white" : "border-zinc-200 bg-white/70 hover:bg-white"
      }`}
      title={`${event.title} — ${event.subtitle}`}
    >
      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full ring-4 ${s.ring} ${s.dot}`}>
        <Icon className="h-3 w-3 text-white" />
      </span>
      <span className="text-xs font-semibold text-zinc-800 truncate max-w-[200px]">
        {event.title}
      </span>
    </button>
  );
};

const EditableInput = ({ label, value, onChange, type = "text", placeholder }) => (
  <div className="space-y-1">
    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-100 transition"
    />
  </div>
);

const EditableTextarea = ({ label, value, onChange, placeholder, rows = 3 }) => (
  <div className="space-y-1">
    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{label}</label>
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-100 transition resize-none"
    />
  </div>
);

const EditableSelect = ({ label, value, onChange, options }) => (
  <div className="space-y-1">
    <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-100 transition"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);

const EditableAgendaList = ({ label, items, onChange }) => {
  const addItem = () => {
    onChange([...items, ""]);
  };

  const updateItem = (index, value) => {
    const newItems = [...items];
    newItems[index] = value;
    onChange(newItems);
  };

  const removeItem = (index) => {
    const newItems = items.filter((_, i) => i !== index);
    onChange(newItems);
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">{label}</label>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className="flex gap-2">
            <input
              type="text"
              value={item}
              onChange={(e) => updateItem(index, e.target.value)}
              placeholder={`Point ${index + 1}`}
              className="flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-100 transition"
            />
            <button
              onClick={() => removeItem(index)}
              className="shrink-0 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-500 hover:text-red-500 hover:border-red-200 transition"
              title="Supprimer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        onClick={addItem}
        className="inline-flex items-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:border-zinc-400 transition"
      >
        <Plus className="h-4 w-4" />
        Ajouter un point
      </button>
    </div>
  );
};

// Delete confirmation modal
const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, eventTitle }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative bg-white rounded-2xl shadow-xl p-6 max-w-md w-full"
      >
        <div className="flex items-start gap-4">
          <div className="rounded-full bg-red-100 p-3">
            <AlertTriangle className="h-6 w-6 text-red-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">Supprimer l'événement</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Êtes-vous sûr de vouloir supprimer "<span className="font-medium">{eventTitle}</span>" ? Cette action est irréversible.
            </p>
          </div>
        </div>
        <div className="mt-6 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-700 transition"
          >
            Supprimer
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// Create event modal
const CreateEventModal = ({ isOpen, onClose, onCreate }) => {
  const [form, setForm] = useState({
    type: "committee",
    title: "",
    subtitle: "",
    date: new Date().toISOString().split("T")[0],
    participants: "",
    deliverables: "",
  });

  const handleCreate = () => {
    if (!form.title.trim() || !form.date) return;

    const config = typeConfig[form.type];
    const newEvent = {
      id: `custom-${Date.now()}`,
      type: form.type,
      title: form.title,
      subtitle: form.subtitle,
      date: form.date,
      iconName: config.iconName,
      detailStep: config.detailStep,
      tone: config.tone,
      agenda: config.defaultAgenda ? [...config.defaultAgenda] : [],
      meta: {
        participants: form.participants,
        deliverables: form.deliverables,
      },
    };

    onCreate(newEvent);
    setForm({
      type: "committee",
      title: "",
      subtitle: "",
      date: new Date().toISOString().split("T")[0],
      participants: "",
      deliverables: "",
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative bg-white rounded-2xl shadow-xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-zinc-900">Nouvel événement</h3>
          <button
            onClick={onClose}
            className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-500 hover:bg-zinc-50 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <EditableSelect
            label="Type d'événement"
            value={form.type}
            onChange={(v) => setForm({ ...form, type: v })}
            options={lanes.map((l) => ({ value: l.type, label: l.label }))}
          />

          <EditableInput
            label="Titre"
            value={form.title}
            onChange={(v) => setForm({ ...form, title: v })}
            placeholder="Ex: Comité AI4Code - Mars"
          />

          <EditableTextarea
            label="Description"
            value={form.subtitle}
            onChange={(v) => setForm({ ...form, subtitle: v })}
            placeholder="Description courte de l'événement"
            rows={2}
          />

          <EditableInput
            label="Date"
            type="date"
            value={form.date}
            onChange={(v) => setForm({ ...form, date: v })}
          />

          <EditableTextarea
            label="Participants"
            value={form.participants}
            onChange={(v) => setForm({ ...form, participants: v })}
            placeholder="Liste des participants"
            rows={2}
          />

          <EditableTextarea
            label="Livrables"
            value={form.deliverables}
            onChange={(v) => setForm({ ...form, deliverables: v })}
            placeholder="Livrables attendus"
            rows={2}
          />
        </div>

        <div className="mt-6 flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-zinc-200 bg-white text-sm font-semibold text-zinc-700 hover:bg-zinc-50 transition"
          >
            Annuler
          </button>
          <button
            onClick={handleCreate}
            disabled={!form.title.trim() || !form.date}
            className="px-4 py-2 rounded-xl bg-zinc-900 text-sm font-semibold text-white hover:bg-zinc-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Créer l'événement
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const SyncStatusIndicator = ({ status, isConfigured }) => {
  if (!isConfigured) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700">
        <CloudOff className="h-3.5 w-3.5" />
        Mode local uniquement
      </div>
    );
  }

  if (status === "syncing") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Synchronisation...
      </div>
    );
  }

  if (status === "synced") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700">
        <Cloud className="h-3.5 w-3.5" />
        Synchronisé
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
        <CloudOff className="h-3.5 w-3.5" />
        Erreur de sync
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-600">
      <Cloud className="h-3.5 w-3.5" />
      En ligne
    </div>
  );
};

const VisualTimeline = ({ events, selectedEventId, onSelectEvent, onOpenDetails, onUpdateEvent, onDeleteEvent, onCreateEvent, syncStatus, isLoading, onRefresh }) => {
  const [filters, setFilters] = useState(() =>
    lanes.reduce((acc, l) => {
      acc[l.type] = true;
      return acc;
    }, {})
  );
  const [panelOpen, setPanelOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const selected = events.find((e) => e.id === selectedEventId) || events[0];

  const eventsWithMonth = useMemo(() => {
    return events.map((ev) => ({
      ...ev,
      month: getMonthIdFromDate(ev.date),
    }));
  }, [events]);

  const filteredEvents = useMemo(() => {
    return eventsWithMonth.filter((e) => filters[e.type]);
  }, [eventsWithMonth, filters]);

  const byLaneMonth = useMemo(() => {
    const map = {};
    for (const ev of filteredEvents) {
      const key = `${ev.type}-${ev.month}`;
      map[key] = map[key] || [];
      map[key].push(ev);
    }
    for (const key of Object.keys(map)) {
      map[key].sort((a, b) => new Date(a.date) - new Date(b.date));
    }
    return map;
  }, [filteredEvents]);

  const toggle = (type) =>
    setFilters((prev) => ({ ...prev, [type]: !prev[type] }));

  const handleSelect = (ev) => {
    onSelectEvent(ev.id);
    setPanelOpen(true);
    setIsEditing(false);
  };

  const startEditing = () => {
    setEditForm({
      title: selected.title,
      subtitle: selected.subtitle,
      date: selected.date,
      participants: selected.meta?.participants || "",
      deliverables: selected.meta?.deliverables || "",
      agenda: selected.agenda ? [...selected.agenda] : [],
    });
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setEditForm({});
  };

  const saveEditing = () => {
    const updatedEvent = {
      ...selected,
      title: editForm.title,
      subtitle: editForm.subtitle,
      date: editForm.date,
      agenda: editForm.agenda.filter((item) => item.trim() !== ""),
      meta: {
        ...selected.meta,
        participants: editForm.participants,
        deliverables: editForm.deliverables,
      },
    };
    onUpdateEvent(updatedEvent);
    setIsEditing(false);
  };

  const handleDelete = () => {
    onDeleteEvent(selected.id);
    setShowDeleteModal(false);
    setPanelOpen(false);
    // Select another event
    const remainingEvents = events.filter((e) => e.id !== selected.id);
    if (remainingEvents.length > 0) {
      onSelectEvent(remainingEvents[0].id);
    }
  };

  const handleCreate = (newEvent) => {
    onCreateEvent(newEvent);
    onSelectEvent(newEvent.id);
    setPanelOpen(true);
  };

  const TypeLabel = ({ type }) => {
    const lane = lanes.find((l) => l.type === type);
    if (!lane) return null;
    const s = toneStyles[lane.tone] || toneStyles.neutral;
    return (
      <span
        className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-semibold ${s.soft}`}
      >
        <span className={`h-2 w-2 rounded-full ${s.dot}`} />
        {lane.label}
      </span>
    );
  };

  const selectedWithMonth = eventsWithMonth.find((e) => e.id === selectedEventId) || eventsWithMonth[0];

  return (
    <div className="w-full">
      {/* Delete confirmation modal */}
      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        eventTitle={selected?.title}
      />

      {/* Create event modal */}
      <CreateEventModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreate}
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 shadow-sm">
              <span className="inline-flex h-2 w-2 rounded-full bg-zinc-900" />
              Timeline d'exécution
            </div>
            <SyncStatusIndicator status={syncStatus} isConfigured={!!JSONBIN_API_KEY && !!JSONBIN_BIN_ID} />
            {JSONBIN_API_KEY && JSONBIN_BIN_ID && (
              <button
                onClick={onRefresh}
                disabled={isLoading || syncStatus === "syncing"}
                className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                title="Recharger depuis le cloud"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              </button>
            )}
          </div>
          <h1 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">
            Programme AI4Code - Growth
          </h1>
          <p className="mt-2 max-w-3xl text-sm md:text-base text-zinc-600">
            Les checkpoints sont organisés par type (lignes), avec une lecture gauche→droite par
            mois. Cliquez un checkpoint : le panneau de détail s'ouvre à droite.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {lanes.map((l) => (
              <LegendToggle
                key={l.type}
                label={l.label}
                tone={l.tone}
                active={!!filters[l.type]}
                onClick={() => toggle(l.type)}
              />
            ))}
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="hidden md:inline-flex items-center gap-2 justify-center rounded-2xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
        >
          <Plus className="h-4 w-4" />
          Nouvel événement
        </button>
      </div>

      {/* Timeline + Side detail panel */}
      <div className="mt-8 flex items-start gap-4">
        <motion.div
          layout
          className="min-w-0 flex-1"
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        >
          <div className="rounded-3xl border border-zinc-200 bg-white/70 shadow-sm backdrop-blur overflow-hidden">
            <div className="flex">
              {/* Left lane labels */}
              <div className="w-44 shrink-0 border-r border-zinc-200 bg-white/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Types
                </div>
                <div className="mt-4 space-y-3">
                  {lanes.map((l) => {
                    const Icon = l.icon;
                    const s = toneStyles[l.tone] || toneStyles.neutral;
                    const muted = !filters[l.type];
                    return (
                      <div
                        key={l.type}
                        className={`rounded-2xl border px-3 py-3 ${
                          muted
                            ? "border-zinc-200 bg-white text-zinc-400"
                            : `border-zinc-200 ${s.soft}`
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-xl ${
                              muted ? "bg-zinc-100" : "bg-white/60"
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">{l.label}</div>
                            <div className="text-xs opacity-80 truncate">{l.hint}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right scrollable timeline grid */}
              <div className="flex-1 overflow-x-auto">
                <div className="min-w-[1200px]">
                  <div
                    className="grid"
                    style={{
                      gridTemplateColumns: `repeat(${months.length}, minmax(200px, 1fr))`,
                    }}
                  >
                    {months.map((m) => (
                      <div
                        key={m.id}
                        className="px-4 py-3 border-b border-zinc-200 bg-white/60"
                      >
                        <div className="text-sm font-semibold text-zinc-900">{m.label} {m.year}</div>
                        <div className="text-xs text-zinc-500">Checkpoint window</div>
                      </div>
                    ))}
                  </div>

                  <div className="relative">
                    <div className="absolute inset-0 pointer-events-none">
                      <div
                        className="grid h-full"
                        style={{
                          gridTemplateColumns: `repeat(${months.length}, minmax(200px, 1fr))`,
                        }}
                      >
                        {months.map((m) => (
                          <div key={m.id} className="border-r border-zinc-200/60" />
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-zinc-200">
                      {lanes.map((lane) => (
                        <div
                          key={lane.type}
                          className={`grid relative min-h-[86px] ${
                            filters[lane.type] ? "" : "opacity-40"
                          }`}
                          style={{
                            gridTemplateColumns: `repeat(${months.length}, minmax(200px, 1fr))`,
                          }}
                        >
                          {months.map((m) => {
                            const key = `${lane.type}-${m.id}`;
                            const items = byLaneMonth[key] || [];
                            const isCommittee = lane.type === "committee";
                            return (
                              <div key={m.id} className="px-4 py-4">
                                <div className="flex flex-col gap-2">
                                  {items
                                    .filter(
                                      (ev) =>
                                        !(
                                          isCommittee &&
                                          ev.id === "kickoff" &&
                                          m.id !== "feb"
                                        )
                                    )
                                    .map((ev) => (
                                      <Marker
                                        key={ev.id}
                                        event={ev}
                                        active={selectedEventId === ev.id}
                                        onClick={() => handleSelect(ev)}
                                      />
                                    ))}

                                  {isCommittee && items.length === 0 && filters[lane.type] ? (
                                    <div className="flex items-center gap-2 opacity-60">
                                      <span className="inline-flex h-2.5 w-2.5 rounded-full bg-zinc-300" />
                                      <span className="text-xs text-zinc-500">—</span>
                                    </div>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <div className="text-xs text-zinc-500">
              Astuce : utilisez les filtres pour zoomer sur un type (ex : Use Cases uniquement).
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="md:hidden inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 transition"
            >
              <Plus className="h-3 w-3" />
              Nouvel événement
            </button>
          </div>
        </motion.div>

        {/* Side panel */}
        <AnimatePresence>
          {panelOpen && selected ? (
            <motion.aside
              key="panel"
              initial={{ width: 0, opacity: 0, x: 8 }}
              animate={{ width: 420, opacity: 1, x: 0 }}
              exit={{ width: 0, opacity: 0, x: 8 }}
              transition={{ duration: 0.22 }}
              className="hidden lg:block shrink-0"
            >
              <div className="sticky top-6">
                <Card className="p-6 max-h-[calc(100vh-3rem)] overflow-y-auto">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        Détail du checkpoint
                      </div>

                      {isEditing ? (
                        <div className="mt-4 space-y-4">
                          <EditableInput
                            label="Titre"
                            value={editForm.title}
                            onChange={(v) => setEditForm({ ...editForm, title: v })}
                          />
                          <EditableTextarea
                            label="Description"
                            value={editForm.subtitle}
                            onChange={(v) => setEditForm({ ...editForm, subtitle: v })}
                            rows={2}
                          />
                          <EditableInput
                            label="Date"
                            type="date"
                            value={editForm.date}
                            onChange={(v) => setEditForm({ ...editForm, date: v })}
                          />

                          {selected.type === "committee" && (
                            <EditableAgendaList
                              label="Ordre du jour"
                              items={editForm.agenda}
                              onChange={(v) => setEditForm({ ...editForm, agenda: v })}
                            />
                          )}

                          {selected.meta && (
                            <>
                              <EditableTextarea
                                label="Participants"
                                value={editForm.participants}
                                onChange={(v) => setEditForm({ ...editForm, participants: v })}
                                rows={2}
                              />
                              <EditableTextarea
                                label="Livrables"
                                value={editForm.deliverables}
                                onChange={(v) => setEditForm({ ...editForm, deliverables: v })}
                                rows={2}
                              />
                            </>
                          )}
                          <div className="flex gap-2 pt-2">
                            <button
                              onClick={saveEditing}
                              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
                            >
                              <Save className="h-4 w-4" />
                              Enregistrer
                            </button>
                            <button
                              onClick={cancelEditing}
                              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 transition"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <TypeLabel type={selected.type} />
                            <Badge tone={selected.tone || "neutral"}>
                              {selectedWithMonth?.month?.toUpperCase()}
                            </Badge>
                          </div>
                          <div className="mt-3 text-lg font-semibold text-zinc-900">
                            {selected.title}
                          </div>
                          <p className="mt-2 text-sm text-zinc-700 leading-relaxed">{selected.subtitle}</p>

                          <div className="mt-4 rounded-2xl border border-zinc-200 bg-gradient-to-r from-zinc-50 to-white p-4">
                            <div className="flex items-center gap-3">
                              <div className="rounded-xl bg-white p-2 shadow-sm border border-zinc-100">
                                <Calendar className="h-5 w-5 text-zinc-700" />
                              </div>
                              <div>
                                <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">Date prévue</div>
                                <div className="text-sm font-semibold text-zinc-900">{formatDateDisplay(selected.date)}</div>
                              </div>
                            </div>
                          </div>

                          {selected.type === "committee" && selected.agenda && selected.agenda.length > 0 ? (
                            <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                              <div className="text-sm font-semibold text-zinc-900">Ordre du jour</div>
                              <div className="mt-3 space-y-2">
                                {selected.agenda.map((item, index) => (
                                  <IconBullet key={index} icon={CheckCircle2}>
                                    {item}
                                  </IconBullet>
                                ))}
                              </div>
                            </div>
                          ) : null}
                        </>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      {!isEditing && (
                        <>
                          <button
                            onClick={startEditing}
                            className="shrink-0 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-sm hover:bg-zinc-50 transition"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setShowDeleteModal(true)}
                            className="shrink-0 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-sm hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition"
                            title="Supprimer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          setPanelOpen(false);
                          setIsEditing(false);
                        }}
                        className="shrink-0 rounded-xl border border-zinc-200 bg-white p-2 text-zinc-700 shadow-sm hover:bg-zinc-50 transition"
                        title="Fermer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {!isEditing && (
                    <>
                      {selected.meta?.participants ? (
                        <div className="mt-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                          <div className="text-sm font-semibold text-zinc-900">Participants</div>
                          <div className="mt-1 text-sm text-zinc-700">
                            {selected.meta.participants}
                          </div>
                        </div>
                      ) : null}

                      {selected.meta?.deliverables ? (
                        <div className="mt-3 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                          <div className="text-sm font-semibold text-zinc-900">Livrables</div>
                          <div className="mt-1 text-sm text-zinc-700">
                            {selected.meta.deliverables}
                          </div>
                        </div>
                      ) : null}

                      <div className="mt-5 rounded-2xl border border-zinc-200 bg-white p-4">
                        <div className="text-sm font-semibold text-zinc-900">Actions</div>
                        <div className="mt-3 space-y-2">
                          <button
                            onClick={() => onOpenDetails(selected)}
                            className="inline-flex w-full items-center justify-center rounded-2xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
                          >
                            Voir les détails complets
                          </button>
                          <button
                            onClick={startEditing}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 shadow-sm hover:bg-zinc-50 transition"
                          >
                            <Pencil className="h-4 w-4" />
                            Modifier
                          </button>
                          <button
                            onClick={() => setShowDeleteModal(true)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 shadow-sm hover:bg-red-50 transition"
                          >
                            <Trash2 className="h-4 w-4" />
                            Supprimer
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 text-xs text-zinc-500">
                        Les modifications sont sauvegardées automatiquement.
                      </div>
                    </>
                  )}
                </Card>
              </div>
            </motion.aside>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Mobile fallback */}
      <AnimatePresence>
        {panelOpen && selected ? (
          <motion.div
            key="mobile-panel"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="lg:hidden mt-5"
          >
            <Card className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="space-y-4">
                      <EditableInput
                        label="Titre"
                        value={editForm.title}
                        onChange={(v) => setEditForm({ ...editForm, title: v })}
                      />
                      <EditableTextarea
                        label="Description"
                        value={editForm.subtitle}
                        onChange={(v) => setEditForm({ ...editForm, subtitle: v })}
                        rows={2}
                      />
                      <EditableInput
                        label="Date"
                        type="date"
                        value={editForm.date}
                        onChange={(v) => setEditForm({ ...editForm, date: v })}
                      />
                      {selected.type === "committee" && (
                        <EditableAgendaList
                          label="Ordre du jour"
                          items={editForm.agenda}
                          onChange={(v) => setEditForm({ ...editForm, agenda: v })}
                        />
                      )}
                      <div className="flex gap-2 pt-2">
                        <button
                          onClick={saveEditing}
                          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
                        >
                          <Save className="h-4 w-4" />
                          Enregistrer
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 transition"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <TypeLabel type={selected.type} />
                        <Badge tone={selected.tone || "neutral"}>{selectedWithMonth?.month?.toUpperCase()}</Badge>
                      </div>
                      <div className="mt-2 text-base font-semibold text-zinc-900">{selected.title}</div>
                      <div className="mt-1 text-sm text-zinc-600">{selected.subtitle}</div>

                      <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-zinc-600" />
                          <span className="text-sm font-medium text-zinc-900">{formatDateDisplay(selected.date)}</span>
                        </div>
                      </div>

                      {selected.type === "committee" && selected.agenda && selected.agenda.length > 0 ? (
                        <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3">
                          <div className="text-sm font-semibold text-zinc-900 mb-2">Ordre du jour</div>
                          <div className="space-y-1">
                            {selected.agenda.map((item, index) => (
                              <div key={index} className="flex items-start gap-2 text-sm text-zinc-700">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 text-zinc-500" />
                                {item}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>
                <button
                  onClick={() => {
                    setPanelOpen(false);
                    setIsEditing(false);
                  }}
                  className="shrink-0 rounded-xl border border-zinc-200 bg-white p-2 text-sm font-semibold text-zinc-800 shadow-sm hover:bg-zinc-50 transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {!isEditing && (
                <div className="mt-4 space-y-2">
                  <button
                    onClick={() => onOpenDetails(selected)}
                    className="inline-flex w-full items-center justify-center rounded-2xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 transition"
                  >
                    Détails
                  </button>
                  <button
                    onClick={startEditing}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 shadow-sm hover:bg-zinc-50 transition"
                  >
                    <Pencil className="h-4 w-4" />
                    Modifier
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 shadow-sm hover:bg-red-50 transition"
                  >
                    <Trash2 className="h-4 w-4" />
                    Supprimer
                  </button>
                </div>
              )}
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Export button */}
      <div className="mt-12 flex justify-center">
        <button
          onClick={() => {
            const eventsToExport = events.map(({ icon, ...rest }) => rest);
            const dataStr = JSON.stringify(eventsToExport, null, 2);
            const blob = new Blob([dataStr], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `calendrier-ai4code-${new Date().toISOString().split("T")[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
          }}
          className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 transition"
        >
          <Download className="h-4 w-4" />
          Exporter le calendrier en JSON
        </button>
      </div>
    </div>
  );
};

const ScheduleLanding = ({ events, selectedEventId, onSelectEvent, onOpenDetails, onUpdateEvent, onDeleteEvent, onCreateEvent, syncStatus, isLoading, onRefresh }) => {
  return (
    <VisualTimeline
      events={events}
      selectedEventId={selectedEventId}
      onSelectEvent={onSelectEvent}
      onOpenDetails={onOpenDetails}
      onUpdateEvent={onUpdateEvent}
      onDeleteEvent={onDeleteEvent}
      onCreateEvent={onCreateEvent}
      syncStatus={syncStatus}
      isLoading={isLoading}
      onRefresh={onRefresh}
    />
  );
};

export default function TimelineIA4CodeM6() {
  const [events, setEvents] = useState(() => {
    // Start with localStorage data while we load from JSONBin
    const saved = loadFromLocalStorage();
    if (saved) {
      return addIconsToEvents(saved);
    }
    return addIconsToEvents(createInitialEvents());
  });

  const [openId, setOpenId] = useState("t0");
  const [view, setView] = useState("timeline");
  const [mode, setMode] = useState("landing");
  const [selectedId, setSelectedId] = useState("kickoff");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [syncStatus, setSyncStatus] = useState("idle"); // idle, syncing, synced, error

  const progress = useMemo(() => {
    const weights = { done: 1, "in-progress": 0.5, now: 0, planned: 0 };
    const total = timelineSteps.length;
    const score = timelineSteps.reduce((acc, s) => acc + (weights[s.status] ?? 0), 0);
    return Math.round((score / total) * 100);
  }, []);

  // Load from JSONBin on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      const jsonBinData = await loadFromJsonBin();
      if (jsonBinData) {
        setEvents(addIconsToEvents(jsonBinData));
        saveToLocalStorage(jsonBinData); // Update local cache
      }
      setIsLoading(false);
    };
    loadData();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [mode, view]);

  // Save to both localStorage and JSONBin (debounced)
  useEffect(() => {
    saveToLocalStorage(events);

    // Debounce JSONBin saves to avoid rate limiting
    const timeoutId = setTimeout(async () => {
      if (!isLoading) {
        setIsSaving(true);
        setSyncStatus("syncing");
        const success = await saveToJsonBin(events);
        setSyncStatus(success ? "synced" : "error");
        setIsSaving(false);

        // Reset status after 3 seconds
        setTimeout(() => setSyncStatus("idle"), 3000);
      }
    }, 1500); // Wait 1.5s after last change before saving

    return () => clearTimeout(timeoutId);
  }, [events, isLoading]);

  const handleUpdateEvent = useCallback((updatedEvent) => {
    setEvents((prev) =>
      prev.map((ev) => (ev.id === updatedEvent.id ? { ...updatedEvent, icon: ev.icon } : ev))
    );
  }, []);

  const handleDeleteEvent = useCallback((eventId) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
  }, []);

  const handleCreateEvent = useCallback((newEvent) => {
    const eventWithIcon = {
      ...newEvent,
      icon: iconMap[newEvent.iconName] || Network,
    };
    setEvents((prev) => [...prev, eventWithIcon]);
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsLoading(true);
    setSyncStatus("syncing");
    const jsonBinData = await loadFromJsonBin();
    if (jsonBinData) {
      setEvents(addIconsToEvents(jsonBinData));
      saveToLocalStorage(jsonBinData);
      setSyncStatus("synced");
    } else {
      setSyncStatus("error");
    }
    setIsLoading(false);
    setTimeout(() => setSyncStatus("idle"), 3000);
  }, []);

  const backToLanding = () => setMode("landing");

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-50 via-white to-zinc-50 text-zinc-900">
      <div className="mx-auto max-w-6xl px-4 py-10 md:py-12">
        {mode === "landing" ? (
          <ScheduleLanding
            events={events}
            selectedEventId={selectedId}
            onSelectEvent={setSelectedId}
            onOpenDetails={(ev) => {
              setMode("detail");
              setOpenId(ev.detailStep || "t0");
              if (ev.type === "committee") setView("committee");
              else if (ev.type === "workshop" || ev.type === "training") setView("timeline");
              else if (ev.type === "keynote" || ev.type === "maturity") setView("timeline");
              else setView("timeline");
            }}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onCreateEvent={handleCreateEvent}
            syncStatus={syncStatus}
            isLoading={isLoading}
            onRefresh={handleRefresh}
          />
        ) : (
          <>
            {/* Header */}
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <button
                  onClick={backToLanding}
                  className="inline-flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-800 shadow-sm hover:bg-zinc-50 transition"
                >
                  ← Retour
                </button>

                <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-semibold text-zinc-700 shadow-sm">
                  <span className="inline-flex h-2 w-2 rounded-full bg-zinc-900" />
                  Programme AI4Code - Growth — cadre de déroulé
                </div>
                <h1 className="mt-3 text-3xl md:text-4xl font-semibold tracking-tight">
                  Cadre d'exécution — IA4Code @ M6
                </h1>
                <p className="mt-2 max-w-2xl text-sm md:text-base text-zinc-600">
                  Accélérer l'adoption de l'IA pour le développement logiciel : sécurisée,
                  mesurable et industrialisable (outillage, pratiques, use cases, pilotage KPIs,
                  diffusion).
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Badge tone="amber">Sans dates figées</Badge>
                  <Badge tone="purple">Kickoff via Comité AI4Code</Badge>
                  <Badge tone="green">2 Context Engineering réalisés</Badge>
                </div>
              </div>

              <div className="flex flex-col items-start gap-3">
                <Segmented
                  value={view}
                  onChange={setView}
                  options={[
                    { value: "timeline", label: "Déroulé" },
                    { value: "perimeter", label: "Périmètre" },
                    { value: "committee", label: "Comité" },
                    { value: "prereqs", label: "Pré-requis" },
                  ]}
                />

                <div className="w-full rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-zinc-900">Progression</div>
                    <div className="text-sm font-semibold text-zinc-700">{progress}%</div>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-zinc-100">
                    <div
                      className="h-2 rounded-full bg-zinc-900"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="mt-3 text-xs text-zinc-600">
                    Indication visuelle : l'état "en cours/terminé" reflète uniquement les
                    formations déjà réalisées.
                  </div>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="mt-10 grid gap-8 lg:grid-cols-12">
              {/* Main */}
              <div className="lg:col-span-8">
                <AnimatePresence mode="wait" initial={false}>
                  {view === "timeline" ? (
                    <motion.div
                      key="timeline"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <SectionTitle
                        icon={Network}
                        title="Déroulé"
                        subtitle="Clique sur une étape pour afficher les détails."
                      />

                      <div className="space-y-4">
                        {timelineSteps.map((step) => (
                          <StepCard
                            key={step.id}
                            step={step}
                            isOpen={openId === step.id}
                            onToggle={() =>
                              setOpenId((prev) => (prev === step.id ? "" : step.id))
                            }
                          />
                        ))}
                      </div>

                      <div className="mt-6 grid gap-3 md:grid-cols-2">
                        <Milestone
                          title="AI Maturity Score — itération #1"
                          subtitle="Mesure intermédiaire (mars) pour ajuster le plan et objectiver l'adoption."
                        />
                        <Milestone
                          title="AI Maturity Score — itération #2"
                          subtitle="Mesure de consolidation (juin) pour ancrer les pratiques et mesurer l'impact."
                        />
                      </div>
                    </motion.div>
                  ) : null}

                  {view === "perimeter" ? (
                    <motion.div
                      key="perimeter"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <SectionTitle
                        icon={Layers}
                        title="Périmètre"
                        subtitle="Ce qui est inclus dans l'accompagnement (vue d'ensemble)."
                      />
                      <div className="grid gap-4 md:grid-cols-2">
                        {perimeterItems.map((item) => (
                          <Card key={item.title} className="p-5">
                            <div className="flex items-start gap-3">
                              <div className="rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-sm">
                                <item.icon className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-zinc-900">
                                  {item.title}
                                </div>
                                <div className="mt-1 text-sm text-zinc-600">{item.desc}</div>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </motion.div>
                  ) : null}

                  {view === "committee" ? (
                    <motion.div
                      key="committee"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <SectionTitle
                        icon={LineChart}
                        title={committee.title}
                        subtitle={`Rythme : mensuel • Durée : ${committee.duration}`}
                      />
                      <Card className="p-6">
                        <div className="grid gap-6 md:grid-cols-2">
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                              Agenda
                            </div>
                            <div className="mt-3 space-y-2">
                              {committee.agenda.map((a) => (
                                <IconBullet key={a} icon={CheckCircle2}>
                                  {a}
                                </IconBullet>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                              Livrables
                            </div>
                            <div className="mt-3 space-y-2">
                              {committee.deliverables.map((d) => (
                                <IconBullet key={d} icon={CheckCircle2}>
                                  {d}
                                </IconBullet>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                          <div className="text-sm font-semibold text-zinc-900">Pourquoi ça marche</div>
                          <p className="mt-1 text-sm text-zinc-700 leading-relaxed">
                            Un rituel court, régulier, orienté décisions. On mesure, on débloque, on
                            capitalise. Le comité devient la "tour de contrôle" des pratiques IA4Code
                            et du playbook.
                          </p>
                        </div>
                      </Card>
                    </motion.div>
                  ) : null}

                  {view === "prereqs" ? (
                    <motion.div
                      key="prereqs"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <SectionTitle
                        icon={Wrench}
                        title="Pré-requis"
                        subtitle="Minimaliste — pour démarrer vite et garder un cadre clair."
                      />
                      <Card className="p-6">
                        <div className="grid gap-6 md:grid-cols-2">
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                              Ownership
                            </div>
                            <div className="mt-3 space-y-2">
                              {prereqs.owners.map((o) => (
                                <IconBullet key={o} icon={CheckCircle2}>
                                  {o}
                                </IconBullet>
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                              Référents (à confirmer)
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {prereqs.suggestedNames.map((n) => (
                                <Badge key={n}>{n}</Badge>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="mt-6 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                          <div className="text-sm font-semibold text-zinc-900">Canal unique</div>
                          <p className="mt-1 text-sm text-zinc-700">{prereqs.channel}</p>
                        </div>
                      </Card>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>

              {/* Side */}
              <div className="lg:col-span-4">
                <div className="sticky top-6 space-y-4">
                  <Card className="p-6">
                    <SectionTitle icon={Shield} title="Objectif" subtitle="Le cadre en une phrase." />
                    <p className="mt-4 text-sm text-zinc-700 leading-relaxed">
                      Accélérer l'adoption de l'IA pour le développement logiciel de manière
                      <span className="font-semibold"> sécurisée</span>,
                      <span className="font-semibold"> mesurable</span> et
                      <span className="font-semibold"> industrialisable</span> : outillage +
                      pratiques + cas d'usage concrets + pilotage (KPIs) + diffusion dans les
                      équipes.
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Badge tone="neutral">Sécurité</Badge>
                      <Badge tone="neutral">Mesure</Badge>
                      <Badge tone="neutral">Industrialisation</Badge>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <SectionTitle
                      icon={Gauge}
                      title="Ce que vous obtenez"
                      subtitle="Des livrables visibles et actionnables."
                    />
                    <div className="mt-4 space-y-2">
                      <IconBullet icon={CheckCircle2}>
                        Une roadmap priorisée, reliée à des KPIs et à des use cases pilotes.
                      </IconBullet>
                      <IconBullet icon={CheckCircle2}>
                        Un playbook IA4Code (source de vérité) : policies, conventions, templates.
                      </IconBullet>
                      <IconBullet icon={CheckCircle2}>
                        Un rituel de pilotage (Comité) qui rend le programme autonome.
                      </IconBullet>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <SectionTitle icon={Calendar} title="Sans dates figées" subtitle="Le point de départ est clair." />
                    <p className="mt-4 text-sm text-zinc-700 leading-relaxed">
                      On peut démarrer dès que le Comité AI4Code est en place :
                      <span className="font-semibold"> le kickoff est le premier temps</span>.
                      Les jalons "AI Maturity Score" servent de repères (mars / juin) pour mesurer
                      et ajuster.
                    </p>
                  </Card>
                </div>
              </div>
            </div>

            <div className="mt-10 text-xs text-zinc-500">
              Astuce : utilisez l'onglet "Déroulé" pendant la présentation, puis "Comité" pour
              ancrer le mode opératoire.
            </div>
          </>
        )}
      </div>
    </div>
  );
}
