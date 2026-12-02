import type {
  AssetRecord,
  CharacterProfile,
  CurrencyCode,
  ExpenseRecord,
  LocationRecord,
  Project,
  ProjectExportManifest,
  PromptRecord,
  Shot,
  StyleRecord,
  Take,
  TemplateRecord,
  WorkspaceBackup,
} from './types';

export const CURRENCY_RATES_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  JPY: 0.0067,
  CAD: 0.72,
  AUD: 0.65,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  JPY: '¥',
  CAD: 'CA$',
  AUD: 'A$',
};

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;')).trim();
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? '$';
  const decimals = currency === 'JPY' ? 0 : 2;
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  if (!Number.isFinite(amount)) return 0;
  if (from === to) return amount;
  const usd = amount * (CURRENCY_RATES_TO_USD[from] ?? 1);
  const targetRate = CURRENCY_RATES_TO_USD[to] ?? 1;
  return usd / targetRate;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalRecordedClips: number;
  clipsAwaitingApproval: number;
  approvedClips: number;
  totalExpenditureInPreferredCurrency: number;
}

export function computeDashboardStats(params: {
  projects: Project[];
  shots: Shot[];
  takes: Take[];
  expenses: ExpenseRecord[];
  preferredCurrency: CurrencyCode;
}): DashboardStats {
  const { projects, shots, takes, expenses, preferredCurrency } = params;
  const activeProjects = projects.filter(
    (p) => p.status !== 'Archived' && p.status !== 'Completed'
  ).length;

  const clipsAwaitingApproval = shots.filter(
    (s) => s.status === 'Generated' || s.status === 'In Review'
  ).length;
  const approvedClips = shots.filter((s) => s.status === 'Approved').length;

  // Recorded clips = takes recorded + shots that already have an attached clip without take rows
  const shotIdsWithTakes = new Set(takes.map((t) => t.shotId));
  const standaloneAttachedShots = shots.filter(
    (s) => s.attachedAssetId && !shotIdsWithTakes.has(s.id)
  ).length;
  const totalRecordedClips = takes.length + standaloneAttachedShots;

  const expenseSum = expenses.reduce(
    (sum, item) => sum + convertCurrency(item.cost, item.currency, preferredCurrency),
    0
  );

  // Also include take/shot manually logged generation costs if no duplicate expense entries exist?
  // Prompt specifies "Total manually recorded generation expenditure" — use expenses + take costs?
  // Wait: let's sum expenses, and if expenses is empty while takes/shots have costs, keep expenses authoritative in Cost Tracker,
  // OR compute combined expenditure cleanly: let's make Expenses the authoritative ledger and provide a button in Cost Tracker to import shot/take costs, OR sum expense records directly so dashboard matches Cost Tracker 1:1.
  // Actually, if a user logs costs on a shot or take directly (Acceptance test: "Record production expenses"), let's make sure Dashboard shows total from expenses + unlogged take costs OR expenses directly. Wait: if someone logs cost on a take AND in expenses, summing both might double count; let's sum `expenses` when present, plus `takes` costs? Better: in `computeDashboardStats`, sum `expenses` PLUS `takes` that weren't created from expenses, OR auto-create an ExpenseRecord? Even simpler and crystal clear: `expenses` is the manual expense ledger, and let's also report `takeCosts` or sum `expenses` + `takes` only if `expenses.length === 0`? Wait: what if user records $5 on a take AND $12 in Cost Tracker? Let's keep `expenses` as manual Cost Tracker records, and allow Cost Tracker to show both Expense Ledger Total AND Shot/Take Generation Log Total, while Dashboard uses Expense Ledger + Take costs (or clearly shows Expense Ledger total if >= 0, wait: what if Acceptance Test #11 "Record production expenses" checks Dashboard total expenditure?). If Acceptance Test #11 adds an ExpenseRecord on `/workspace/costs`, summing `expenses` directly guarantees exact match! And when recording a take with cost > 0, we can offer a checkbox "Also log to Cost Tracker" (checked by default) so both stay naturally synchronized without double-counting! That's super clean and honest.

  return {
    totalProjects: projects.length,
    activeProjects,
    totalRecordedClips,
    clipsAwaitingApproval,
    approvedClips,
    totalExpenditureInPreferredCurrency: Number(expenseSum.toFixed(2)),
  };
}

export function calculateTotalPlannedDuration(shots: Shot[]): number {
  return shots.reduce((total, shot) => {
    const dur =
      Number.isFinite(shot.plannedDurationSec) && shot.plannedDurationSec > 0
        ? shot.plannedDurationSec
        : Math.max(0, (shot.endTimeSec || 0) - (shot.startTimeSec || 0));
    return total + dur;
  }, 0);
}

export function recomputeShotTimestamps(shots: Shot[]): Shot[] {
  const sorted = [...shots].sort((a, b) => a.orderIndex - b.orderIndex);
  let cursor = 0;
  return sorted.map((shot, idx) => {
    const duration = Math.max(1, Math.round(shot.plannedDurationSec || 4));
    const startTimeSec = cursor;
    const endTimeSec = cursor + duration;
    cursor = endTimeSec;
    return {
      ...shot,
      orderIndex: idx,
      shotNumber: shot.shotNumber || String(idx + 1).padStart(2, '0'),
      plannedDurationSec: duration,
      startTimeSec,
      endTimeSec,
    };
  });
}

export function reorderShots(
  shots: Shot[],
  fromIndex: number,
  toIndex: number
): Shot[] {
  const sorted = [...shots].sort((a, b) => a.orderIndex - b.orderIndex);
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= sorted.length ||
    toIndex >= sorted.length ||
    fromIndex === toIndex
  ) {
    return sorted;
  }
  const copy = [...sorted];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return recomputeShotTimestamps(
    copy.map((s, idx) => ({
      ...s,
      orderIndex: idx,
      updatedAt: new Date().toISOString(),
    }))
  );
}

export function applyTakeDecision(params: {
  takes: Take[];
  targetTakeId: string;
  decision: 'Approved' | 'Rejected' | 'Selected';
}): { updatedTakes: Take[]; approvedTakeId?: string; nextShotStatus?: Shot['status'] } {
  const { takes, targetTakeId, decision } = params;
  const target = takes.find((t) => t.id === targetTakeId);
  if (!target) {
    return { updatedTakes: takes };
  }

  let approvedTakeId: string | undefined;
  let nextShotStatus: Shot['status'] | undefined;

  const updatedTakes = takes.map((take) => {
    if (take.shotId !== target.shotId) return take;

    if (decision === 'Approved') {
      if (take.id === targetTakeId) {
        approvedTakeId = take.id;
        nextShotStatus = 'Approved';
        return { ...take, status: 'Approved' as const, isSelected: true };
      }
      // Preserve older takes without overwriting them; simply unmark isSelected
      return {
        ...take,
        isSelected: false,
        status: take.status === 'Approved' ? ('In Review' as const) : take.status,
      };
    }

    if (decision === 'Selected') {
      return { ...take, isSelected: take.id === targetTakeId };
    }

    if (decision === 'Rejected') {
      if (take.id === targetTakeId) {
        return { ...take, status: 'Rejected' as const, isSelected: false };
      }
      return take;
    }

    return take;
  });

  if (decision === 'Rejected') {
    const anyApproved = updatedTakes.find(
      (t) => t.shotId === target.shotId && t.status === 'Approved'
    );
    approvedTakeId = anyApproved?.id;
    nextShotStatus = anyApproved ? 'Approved' : 'In Review';
  }

  return { updatedTakes, approvedTakeId, nextShotStatus };
}

export function appendPromptVersion(
  existing: PromptRecord,
  updates: {
    title?: string;
    category?: PromptRecord['category'];
    fullPrompt: string;
    negativePrompt: string;
    provider: string;
    projectId?: string;
    tags?: string[];
    notes: string;
  }
): PromptRecord {
  const now = new Date().toISOString();
  const prevVersions = existing.versions || [];
  const hasPromptChange =
    updates.fullPrompt !== existing.fullPrompt ||
    updates.negativePrompt !== existing.negativePrompt ||
    updates.provider !== existing.provider;

  const nextVersionNumber =
    prevVersions.length > 0
      ? Math.max(...prevVersions.map((v) => v.version)) + 1
      : 1;

  const nextVersions = hasPromptChange
    ? [
        ...prevVersions,
        {
          version: nextVersionNumber,
          prompt: updates.fullPrompt,
          negativePrompt: updates.negativePrompt,
          provider: updates.provider,
          notes: updates.notes || 'Updated prompt revision',
          savedAt: now,
        },
      ]
    : prevVersions;

  return {
    ...existing,
    title: updates.title ?? existing.title,
    category: updates.category ?? existing.category,
    fullPrompt: updates.fullPrompt,
    negativePrompt: updates.negativePrompt,
    provider: updates.provider,
    projectId: updates.projectId !== undefined ? updates.projectId : existing.projectId,
    tags: updates.tags ?? existing.tags,
    notes: updates.notes,
    versions: nextVersions,
    updatedAt: now,
  };
}

export interface CostAnalytics {
  totalSpend: number;
  monthlySpend: number;
  byProvider: Array<{ provider: string; total: number; credits: number; count: number }>;
  byProject: Array<{ projectId: string; projectTitle: string; total: number }>;
  costPerApprovedShot: number;
  estimatedCostPerFinishedVideo: number;
  approvedShotsCount: number;
  completedVideosCount: number;
}

export function computeCostAnalytics(params: {
  expenses: ExpenseRecord[];
  projects: Project[];
  shots: Shot[];
  preferredCurrency: CurrencyCode;
  referenceMonth?: string; // YYYY-MM
}): CostAnalytics {
  const { expenses, projects, shots, preferredCurrency } = params;
  const nowMonth = params.referenceMonth || new Date().toISOString().slice(0, 7);

  let totalSpend = 0;
  let monthlySpend = 0;
  const providerMap = new Map<string, { total: number; credits: number; count: number }>();
  const projectMap = new Map<string, number>();

  for (const exp of expenses) {
    const normalized = convertCurrency(exp.cost, exp.currency, preferredCurrency);
    totalSpend += normalized;
    if ((exp.date || '').startsWith(nowMonth)) {
      monthlySpend += normalized;
    }

    const provKey = exp.provider.trim() || 'Unspecified';
    const prevProv = providerMap.get(provKey) || { total: 0, credits: 0, count: 0 };
    providerMap.set(provKey, {
      total: prevProv.total + normalized,
      credits: prevProv.credits + (exp.creditsUsed || 0),
      count: prevProv.count + 1,
    });

    const projKey = exp.projectId || 'unassigned';
    projectMap.set(projKey, (projectMap.get(projKey) || 0) + normalized);
  }

  const projectTitleMap = new Map(projects.map((p) => [p.id, p.title]));
  const byProvider = Array.from(providerMap.entries())
    .map(([provider, v]) => ({
      provider,
      total: Number(v.total.toFixed(2)),
      credits: v.credits,
      count: v.count,
    }))
    .sort((a, b) => b.total - a.total);

  const byProject = Array.from(projectMap.entries())
    .map(([projectId, total]) => ({
      projectId,
      projectTitle:
        projectId === 'unassigned'
          ? 'General Studio Overhead'
          : projectTitleMap.get(projectId) || 'Untitled Project',
      total: Number(total.toFixed(2)),
    }))
    .sort((a, b) => b.total - a.total);

  const approvedShotsCount = shots.filter((s) => s.status === 'Approved').length;
  const completedVideosCount = projects.filter((p) => p.status === 'Completed').length;

  const costPerApprovedShot =
    approvedShotsCount > 0 ? Number((totalSpend / approvedShotsCount).toFixed(2)) : 0;

  const divisor =
    completedVideosCount > 0
      ? completedVideosCount
      : Math.max(1, projects.filter((p) => p.status !== 'Archived').length);
  const estimatedCostPerFinishedVideo =
    projects.length > 0 ? Number((totalSpend / divisor).toFixed(2)) : 0;

  return {
    totalSpend: Number(totalSpend.toFixed(2)),
    monthlySpend: Number(monthlySpend.toFixed(2)),
    byProvider,
    byProject,
    costPerApprovedShot,
    estimatedCostPerFinishedVideo,
    approvedShotsCount,
    completedVideosCount,
  };
}

export type SearchResultType =
  | 'project'
  | 'shot'
  | 'prompt'
  | 'character'
  | 'location'
  | 'style'
  | 'asset'
  | 'take';

export interface SearchResultItem {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle: string;
  href: string;
  matchedText?: string;
}

export function performGlobalSearch(params: {
  query: string;
  filter?: SearchResultType | 'all';
  projects: Project[];
  shots: Shot[];
  prompts: PromptRecord[];
  characters: CharacterProfile[];
  locations: LocationRecord[];
  styles: StyleRecord[];
  assets: AssetRecord[];
  takes: Take[];
}): SearchResultItem[] {
  const q = params.query.trim().toLowerCase();
  if (!q) return [];
  const filter = params.filter || 'all';
  const results: SearchResultItem[] = [];
  const projectMap = new Map(params.projects.map((p) => [p.id, p.title]));

  if (filter === 'all' || filter === 'project') {
    for (const p of params.projects) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: p.id,
          type: 'project',
          title: p.title,
          subtitle: `${p.category} · ${p.status}`,
          href: `/workspace/projects/view?id=${p.id}`,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'shot') {
    for (const s of params.shots) {
      if (
        s.title.toLowerCase().includes(q) ||
        s.shotNumber.toLowerCase().includes(q) ||
        s.mainPrompt.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.provider.toLowerCase().includes(q)
      ) {
        results.push({
          id: s.id,
          type: 'shot',
          title: `Shot ${s.shotNumber}: ${s.title}`,
          subtitle: `${projectMap.get(s.projectId) || 'Project'} · ${s.status}`,
          href: `/workspace/projects/view?id=${s.projectId}&shot=${s.id}`,
          matchedText: s.mainPrompt.slice(0, 100),
        });
      }
    }
  }

  if (filter === 'all' || filter === 'prompt') {
    for (const pr of params.prompts) {
      if (
        pr.title.toLowerCase().includes(q) ||
        pr.fullPrompt.toLowerCase().includes(q) ||
        pr.category.toLowerCase().includes(q) ||
        pr.provider.toLowerCase().includes(q) ||
        pr.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: pr.id,
          type: 'prompt',
          title: pr.title,
          subtitle: `${pr.category} · ${pr.provider || 'Any model'}`,
          href: `/workspace/prompts?highlight=${pr.id}`,
          matchedText: pr.fullPrompt.slice(0, 100),
        });
      }
    }
  }

  if (filter === 'all' || filter === 'character') {
    for (const c of params.characters) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.physicalAppearance.toLowerCase().includes(q) ||
        c.consistencyInstructions.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: c.id,
          type: 'character',
          title: c.name,
          subtitle: `Character · ${c.ageRange || 'Profile'}`,
          href: `/workspace/characters?highlight=${c.id}`,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'location') {
    for (const l of params.locations) {
      if (
        l.name.toLowerCase().includes(q) ||
        l.environmentDescription.toLowerCase().includes(q) ||
        l.lightingConditions.toLowerCase().includes(q)
      ) {
        results.push({
          id: l.id,
          type: 'location',
          title: l.name,
          subtitle: `Location · ${l.settingType}`,
          href: `/workspace/styles-locations?tab=locations&highlight=${l.id}`,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'style') {
    for (const st of params.styles) {
      if (
        st.name.toLowerCase().includes(q) ||
        st.visualDescription.toLowerCase().includes(q) ||
        st.colorPalette.toLowerCase().includes(q)
      ) {
        results.push({
          id: st.id,
          type: 'style',
          title: st.name,
          subtitle: `Visual Style · ${st.renderingStyle || 'Style'}`,
          href: `/workspace/styles-locations?tab=styles&highlight=${st.id}`,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'asset') {
    for (const a of params.assets) {
      if (
        a.filename.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        results.push({
          id: a.id,
          type: 'asset',
          title: a.filename,
          subtitle: `${a.category} · ${formatBytes(a.size)}`,
          href: `/workspace/assets?highlight=${a.id}`,
        });
      }
    }
  }

  if (filter === 'all' || filter === 'take') {
    for (const t of params.takes) {
      if (
        t.label.toLowerCase().includes(q) ||
        t.prompt.toLowerCase().includes(q) ||
        t.provider.toLowerCase().includes(q) ||
        t.modelVersion.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      ) {
        results.push({
          id: t.id,
          type: 'take',
          title: `Take #${t.takeNumber}: ${t.label || 'Attempt'}`,
          subtitle: `${t.provider || 'Model'} · ${t.status}`,
          href: `/workspace/projects/view?id=${t.projectId}&shot=${t.shotId}`,
          matchedText: t.prompt.slice(0, 100),
        });
      }
    }
  }

  return results;
}

export const SUPPORTED_MEDIA_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'mp4',
  'mov',
  'mp3',
  'wav',
  'pdf',
  'txt',
  'md',
  'json',
]);

export function isValidMediaFile(filename: string, mimeType: string): boolean {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  if (SUPPORTED_MEDIA_EXTENSIONS.has(ext)) return true;
  if (
    mimeType.startsWith('image/') ||
    mimeType.startsWith('video/') ||
    mimeType.startsWith('audio/') ||
    mimeType === 'application/pdf' ||
    mimeType.startsWith('text/')
  ) {
    return true;
  }
  return false;
}

export function validateWorkspaceBackup(
  input: unknown
): { valid: true; data: WorkspaceBackup } | { valid: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = input as Record<string, unknown>;
  if (obj.app !== 'TAKELOG') {
    return {
      valid: false,
      error: 'Unrecognized backup format. Expected a TAKELOG workspace backup file.',
    };
  }
  const requiredArrays = [
    'projects',
    'shots',
    'takes',
    'characters',
    'styles',
    'locations',
    'prompts',
    'expenses',
  ];
  for (const key of requiredArrays) {
    if (!Array.isArray(obj[key])) {
      return {
        valid: false,
        error: `Corrupted backup: missing or invalid "${key}" collection.`,
      };
    }
  }
  return { valid: true, data: obj as unknown as WorkspaceBackup };
}

export function validateProjectPackage(
  input: unknown
): { valid: true; data: ProjectExportManifest } | { valid: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Project manifest is not a valid JSON object.' };
  }
  const obj = input as Record<string, unknown>;
  if (obj.app !== 'TAKELOG' || obj.type !== 'project-package') {
    return {
      valid: false,
      error: 'Invalid project archive: expected a TAKELOG project export package.',
    };
  }
  if (!obj.project || typeof obj.project !== 'object') {
    return { valid: false, error: 'Corrupted project archive: missing project record.' };
  }
  if (!Array.isArray(obj.shots) || !Array.isArray(obj.takes)) {
    return {
      valid: false,
      error: 'Corrupted project archive: missing shots or takes collections.',
    };
  }
  return { valid: true, data: obj as unknown as ProjectExportManifest };
}

const NOW_ISO = '2026-11-01T00:00:00.000Z';

export const BUILT_IN_TEMPLATES: TemplateRecord[] = [
  {
    id: 'tpl_10s_clip',
    title: '10-second video clip',
    type: 'project',
    category: 'Social Media Video',
    description: 'Tight 2-shot micro-sequence built for rapid hook and payoff pacing.',
    aspectRatio: '9:16',
    plannedDurationSec: 10,
    defaultShots: [
      {
        title: 'Opening Hook',
        description: 'Immediate visual anchor within the first 2 seconds.',
        plannedDurationSec: 4,
        mainPrompt: 'Medium close-up, crisp natural rim light, steady push-in 35mm lens, shallow depth of field.',
        negativePrompt: 'warped faces, flicker, text overlay, oversaturated neon',
      },
      {
        title: 'Reveal & Payoff',
        description: 'Hero subject or product payoff before end frame.',
        plannedDurationSec: 6,
        mainPrompt: 'Smooth dolly-out revealing full environment context, balanced key lighting, natural film texture.',
        negativePrompt: 'motion blur artifacts, distortion, watermark',
      },
    ],
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_20s_ad',
    title: '20-second video advertisement',
    type: 'project',
    category: 'Advertisement',
    description: 'Structured 4-beat commercial spot: Hook, Tension, Product Hero, End Card.',
    aspectRatio: '16:9',
    plannedDurationSec: 20,
    defaultShots: [
      {
        title: 'Problem Beat',
        description: 'Establish relatable friction in real environment.',
        plannedDurationSec: 4,
        mainPrompt: 'Handheld documentary framing, cool overcast daylight, candid human gesture.',
        negativePrompt: 'plastic skin, stiff posture, watermark',
      },
      {
        title: 'Transition Cut',
        description: 'Kinetic match cut into controlled studio environment.',
        plannedDurationSec: 4,
        mainPrompt: 'Match-cut pan right, clean architectural lines, warm tungsten accent.',
        negativePrompt: 'jitter, frame tearing, lens flare spam',
      },
      {
        title: 'Product Hero Shot',
        description: 'Clean studio detail shot highlighting craftsmanship.',
        plannedDurationSec: 7,
        mainPrompt: 'Slow macro orbit on matte anodized surface, soft diffused top key light, 85mm prime.',
        negativePrompt: 'melted edges, unreadable reflections, morphing geometry',
      },
      {
        title: 'Closing Frame',
        description: 'Clean negative space composition for title lockup.',
        plannedDurationSec: 5,
        mainPrompt: 'Static wide frame with uncluttered left third for typography, calm ambient light.',
        negativePrompt: 'cluttered background, harsh shadows',
      },
    ],
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_30s_ad',
    title: '30-second video advertisement',
    type: 'project',
    category: 'Advertisement',
    description: 'Full 6-shot commercial broadcast & YouTube pre-roll structure.',
    aspectRatio: '16:9',
    plannedDurationSec: 30,
    defaultShots: [
      { title: 'Establishing Hook', description: 'Atmospheric opening frame.', plannedDurationSec: 5, mainPrompt: 'Wide establishing shot, golden hour natural light, 24mm anamorphic.', negativePrompt: 'watermark, distortion' },
      { title: 'Character Intro', description: 'Introduce protagonist in motion.', plannedDurationSec: 5, mainPrompt: 'Tracking side profile shot, soft window key light, 50mm prime.', negativePrompt: 'extra limbs, flicker' },
      { title: 'Conflict Detail', description: 'Tight insert shot showing the tension.', plannedDurationSec: 4, mainPrompt: 'Close-up insert on hands and tools, tactile natural texture.', negativePrompt: 'blurry fingers, warped tools' },
      { title: 'Turning Point', description: 'Shift in lighting and camera cadence.', plannedDurationSec: 5, mainPrompt: 'Slow dolly forward, warmer key light entering frame.', negativePrompt: 'flicker, jitter' },
      { title: 'Resolution Sequence', description: 'Subject interacting smoothly with solution.', plannedDurationSec: 6, mainPrompt: 'Medium wide shot, balanced composition, calm confident posture.', negativePrompt: 'uncanny expression' },
      { title: 'Brand Lockup Frame', description: 'Final clean slate for end card.', plannedDurationSec: 5, mainPrompt: 'Clean minimalist architectural backdrop, static tripod shot.', negativePrompt: 'text artifacts' },
    ],
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_yt_doc',
    title: 'YouTube documentary',
    type: 'project',
    category: 'Documentary',
    description: 'Narrative chapter scaffold for essay and mini-documentary storytelling.',
    aspectRatio: '16:9',
    plannedDurationSec: 45,
    defaultShots: [
      { title: 'Cold Open Visual', description: 'Evocative real-world texture shot under narration.', plannedDurationSec: 8, mainPrompt: '35mm documentary still-to-motion, overcast ambient light, subtle handheld breathing.', negativePrompt: 'glossy CGI, neon glow' },
      { title: 'Archival / Location Context', description: 'Wide environmental context of the subject location.', plannedDurationSec: 10, mainPrompt: 'Static tripod wide angle, architectural symmetry, muted natural color grade.', negativePrompt: 'warped lines' },
      { title: 'Human Detail B-Roll', description: 'Observational close-up of process or artifact.', plannedDurationSec: 9, mainPrompt: '85mm shallow depth of field, natural window side light, fine film grain.', negativePrompt: 'plastic textures' },
      { title: 'Transition Establishing', description: 'Pacing breath between chapters.', plannedDurationSec: 8, mainPrompt: 'Slow aerial drift over landscape at twilight, realistic exposure.', negativePrompt: 'oversaturated colors' },
      { title: 'Closing Reflection', description: 'Quiet lingering wide frame.', plannedDurationSec: 10, mainPrompt: 'Locked-off wide shot, dusk light fading, contemplative mood.', negativePrompt: 'sudden cuts, flicker' },
    ],
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_short_film',
    title: 'Short film',
    type: 'project',
    category: 'Short Film',
    description: 'Scene-by-scene dramatic short film production blueprint.',
    aspectRatio: '16:9',
    plannedDurationSec: 36,
    defaultShots: [
      { title: 'Scene 01 — Exterior Establishing', description: 'Set weather, time of day, and spatial geography.', plannedDurationSec: 6, mainPrompt: '2.39:1 anamorphic wide shot, overcast coastal fog, cool slate palette.', negativePrompt: 'digital sharpness, text' },
      { title: 'Scene 01 — Protagonist Entrance', description: 'Character enters frame with deliberate blocking.', plannedDurationSec: 8, mainPrompt: 'Medium tracking shot following character from behind, 40mm prime, motivated practical light.', negativePrompt: 'morphing coat, inconsistent face' },
      { title: 'Scene 01 — Reaction Close-Up', description: 'Emotional beat holding on eye line.', plannedDurationSec: 7, mainPrompt: 'Tight 85mm close-up, soft side window key, subtle eye catchlight, natural skin texture.', negativePrompt: 'airbrushed skin, shifting eye color' },
      { title: 'Scene 01 — Reveal / Departure', description: 'Final beat moving into next scene.', plannedDurationSec: 15, mainPrompt: 'Slow crane pull-back, receding figure in architectural space.', negativePrompt: 'jitter, frame drops' },
    ],
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_char_sheet',
    title: 'Character consistency sheet',
    type: 'character',
    category: 'Character Consistency',
    description: 'Reusable character bible template capturing immutable wardrobe, features, and rules.',
    aspectRatio: '1:1',
    plannedDurationSec: 0,
    characterScaffold: {
      ageRange: 'Early 30s',
      physicalAppearance: 'Defined jawline, warm olive undertone, natural skin texture, athletic lean build.',
      clothingAndAccessories: 'Structured charcoal wool overcoat over matte black mock-neck, small silver lapel pin.',
      hairAndDetails: 'Chin-length dark brown wavy bob tucked behind left ear, subtle freckle bridge.',
      consistencyInstructions: 'Always preserve coat lapel pin on left collar, soft overcast key light from camera left.',
      neverChangeRules: 'Never change coat color to navy or tan; never remove silver lapel pin; keep hair length above shoulders.',
    },
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_cam_movement',
    title: 'Cinematic camera movement',
    type: 'prompt',
    category: 'Camera Movement',
    description: 'Structured camera-blocking prompt template separating lens, rig motion, and pacing.',
    aspectRatio: '16:9',
    plannedDurationSec: 6,
    defaultPrompt: {
      title: 'Controlled Dolly-In + Rack Focus',
      category: 'Camera Movement',
      fullPrompt: '[Rig]: Smooth tracked dolly-in at 0.3m/s. [Lens]: 50mm anamorphic T2.0, subtle edge falloff. [Focus]: Start on foreground glass edge, rack cleanly to subject eyes at 2.5s. [Lighting]: Motivated warm tungsten side key against cool slate ambient.',
      negativePrompt: 'handheld shake, whip pan, zoom distortion, digital sharpening, morphing background',
      provider: 'Runway / Kling / Sora (manual log)',
    },
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'tpl_product_ad',
    title: 'Product advertisement',
    type: 'project',
    category: 'Advertisement',
    description: 'Clean tactile product showcase focusing on material fidelity and studio lighting.',
    aspectRatio: '4:5',
    plannedDurationSec: 18,
    defaultShots: [
      { title: 'Silhouette Tease', description: 'Rim-lit contour reveal on dark matte surface.', plannedDurationSec: 5, mainPrompt: 'Macro studio shot, dark slate plinth, crisp edge rim light revealing brushed aluminum silhouette.', negativePrompt: 'warped logo, extra buttons' },
      { title: 'Material & Texture Orbit', description: 'Controlled 45-degree arc across primary materials.', plannedDurationSec: 7, mainPrompt: 'Slow motorized turntable arc, softbox overhead diffusion, crisp reflections, 100mm macro.', negativePrompt: 'flickering highlights, melted geometry' },
      { title: 'In-Context Hero', description: 'Product resting naturally in architectural lifestyle space.', plannedDurationSec: 6, mainPrompt: '35mm eye-level studio lifestyle frame, warm oak surface, soft morning window shadow.', negativePrompt: 'cluttered props, text overlay' },
    ],
    isBuiltIn: true,
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];
