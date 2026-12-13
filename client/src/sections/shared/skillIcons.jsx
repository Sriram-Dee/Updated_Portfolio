import {
  Atom,
  Bot,
  Box,
  Braces,
  BrainCircuit,
  Cloud,
  Code2,
  Container,
  Cpu,
  Database,
  FileCode2,
  Flame,
  GitBranch,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  Layout,
  Lock,
  Monitor,
  Network,
  Palette,
  Plug,
  Radio,
  Rocket,
  Server,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Webhook,
  Workflow,
  Wrench,
  Zap,
} from "lucide-react";

const SKILL_ICON_MAP = {
  // Frontend
  "react.js": Atom,
  react: Atom,
  reactjs: Atom,
  "react native": Smartphone,
  "next.js": Globe,
  nextjs: Globe,
  next: Globe,
  redux: Workflow,
  zustand: Box,
  "three.js": Box,
  threejs: Box,
  "react three fiber": Box,
  "ant design": Palette,
  "ant design (antd)": Palette,
  antd: Palette,
  "material ui": Layout,
  "material ui (mui)": Layout,
  mui: Layout,
  javascript: Braces,
  typescript: FileCode2,
  html: Code2,
  css: Palette,
  bootstrap: Layout,
  "tailwind css": Palette,
  tailwind: Palette,
  vue: Layers,
  angular: Layers,
  svelte: Flame,

  // Backend & Databases
  "node.js": Server,
  nodejs: Server,
  node: Server,
  "express.js": Server,
  express: Server,
  "restful apis": Webhook,
  rest: Webhook,
  graphql: Network,
  websockets: Radio,
  "websockets (socket.io)": Radio,
  "socket.io": Radio,
  jwt: KeyRound,
  multer: HardDrive,
  gridfs: HardDrive,
  mongodb: Database,
  postgresql: Database,
  postgres: Database,
  mysql: Database,
  redis: Zap,
  sqlite: Database,
  prisma: Database,
  firebase: Flame,
  supabase: Database,
  python: Code2,
  java: Cpu,
  "spring boot": Server,

  // DevOps & Cloud
  linux: Terminal,
  docker: Container,
  "docker compose": Container,
  kubernetes: Network,
  nginx: Server,
  pm2: Settings,
  ssh: Terminal,
  "https setup": ShieldCheck,
  https: Lock,
  aws: Cloud,
  gcp: Cloud,
  azure: Cloud,
  vercel: Rocket,
  netlify: Globe,
  "cloudflare workers": Cloud,
  "github actions": Workflow,

  // AI Engineering
  "ai agents": Bot,
  "model context protocol (mcp)": Plug,
  "model context protocol": Plug,
  mcp: Plug,
  stitch: Sparkles,
  antigravity: Rocket,
  "gemini cli": Terminal,
  "gemini api": Sparkles,
  "claude code": Terminal,
  "open code": Code2,
  "prompt engineering": BrainCircuit,
  "ai-assisted development": BrainCircuit,

  // Tools
  termius: Terminal,
  putty: Terminal,
  "git/github": GitBranch,
  git: GitBranch,
  github: GitBranch,
  "vs code": Code2,
  vscode: Code2,
  postman: Webhook,
  capacitor: Smartphone,
  vite: Zap,
  vitest: ShieldCheck,
  jest: ShieldCheck,
  figma: Palette,
};

const CATEGORY_ICON_MAP = {
  frontend: Monitor,
  backend: Server,
  devops: Container,
  "ai engineering": BrainCircuit,
  tools: Wrench,
};

const ALIAS_PATTERNS = [
  ["react", Atom],
  ["mongo", Database],
  ["sql", Database],
  ["docker", Container],
  ["socket", Radio],
  ["git", GitBranch],
  ["ai", BrainCircuit],
  ["mcp", Plug],
  ["cloud", Cloud],
  ["ssh", Terminal],
  ["cli", Terminal],
  ["https", ShieldCheck],
  ["jwt", KeyRound],
  ["api", Webhook],
];

/**
 * Resolve an explicit tree-shaken `lucide-react` icon component for a skill name.
 * Falls back to `Code2` when no specific mapping matches.
 *
 * @param {unknown} skillName
 * @returns {import("lucide-react").LucideIcon}
 */
export function resolveSkillIconComponent(skillName) {
  if (typeof skillName !== "string" || !skillName.trim()) {
    return Code2;
  }

  const normalized = skillName.toLowerCase().trim();
  if (SKILL_ICON_MAP[normalized]) {
    return SKILL_ICON_MAP[normalized];
  }

  for (const [pattern, IconComponent] of ALIAS_PATTERNS) {
    if (normalized.includes(pattern)) {
      return IconComponent;
    }
  }

  return Code2;
}

/**
 * Resolve an explicit tree-shaken `lucide-react` icon component for a skill category.
 *
 * @param {unknown} categoryName
 * @returns {import("lucide-react").LucideIcon}
 */
export function resolveCategoryIconComponent(categoryName) {
  if (typeof categoryName !== "string" || !categoryName.trim()) {
    return Layers;
  }

  const normalized = categoryName.toLowerCase().trim();
  if (CATEGORY_ICON_MAP[normalized]) {
    return CATEGORY_ICON_MAP[normalized];
  }
  if (normalized.includes("cloud")) return Cloud;
  if (normalized.includes("ai")) return BrainCircuit;
  if (normalized.includes("front")) return Monitor;
  if (normalized.includes("back") || normalized.includes("data")) return Server;
  if (normalized.includes("devops") || normalized.includes("infra")) {
    return Container;
  }
  if (normalized.includes("tool")) return Wrench;
  return Layers;
}

/**
 * Render a decorative (`aria-hidden="true"`) tree-shaken Lucide icon for a skill chip.
 *
 * @param {unknown} skillName
 * @param {string} [className="h-4 w-4 shrink-0"]
 */
export function getSkillIcon(skillName, className = "h-4 w-4 shrink-0") {
  const IconComponent = resolveSkillIconComponent(skillName);
  return <IconComponent className={className} aria-hidden="true" />;
}
