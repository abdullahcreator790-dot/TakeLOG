import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendPromptVersion,
  applyTakeDecision,
  calculateTotalPlannedDuration,
  computeCostAnalytics,
  computeDashboardStats,
  formatDuration,
  performGlobalSearch,
  reorderShots,
  sanitizeText,
  validateProjectPackage,
  validateWorkspaceBackup,
} from './logic';
import type {
  ExpenseRecord,
  Project,
  PromptRecord,
  Shot,
  Take,
} from './types';

const now = '2026-11-30T00:00:00.000Z';

const sampleProject: Project = {
  id: 'proj_1',
  title: 'Meridian Spot',
  description: 'A 15-second commercial',
  category: 'Advertisement',
  targetPlatform: 'YouTube',
  aspectRatio: '16:9',
  plannedDurationSec: 15,
  status: 'In Production',
  tags: ['commercial'],
  notes: '',
  createdAt: now,
  updatedAt: now,
};

const sampleShots: Shot[] = [
  {
    id: 'shot_1',
    projectId: 'proj_1',
    orderIndex: 0,
    shotNumber: '01',
    title: 'Opening Cliff',
    description: 'Aerial approach',
    startTimeSec: 0,
    endTimeSec: 5,
    plannedDurationSec: 5,
    mainPrompt: 'Wide aerial over dark coastal cliffs',
    negativePrompt: 'blur',
    provider: 'Runway Gen-4',
    modelVersion: '4.0',
    settings: '24fps',
    aspectRatio: '16:9',
    resolution: '1920x1080',
    frameRate: '24',
    seed: '101',
    generationDate: '2026-11-29',
    cost: 2.5,
    currency: 'USD',
    notes: '',
    characterIds: [],
    styleIds: [],
    locationIds: [],
    status: 'Approved',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'shot_2',
    projectId: 'proj_1',
    orderIndex: 1,
    shotNumber: '02',
    title: 'Driver Close-Up',
    description: 'Inside cabin',
    startTimeSec: 5,
    endTimeSec: 9,
    plannedDurationSec: 4,
    mainPrompt: 'Medium close-up of Elena inside coupe',
    negativePrompt: 'extra fingers',
    provider: 'Kling',
    modelVersion: '1.6',
    settings: '24fps',
    aspectRatio: '16:9',
    resolution: '1920x1080',
    frameRate: '24',
    seed: '202',
    generationDate: '2026-11-29',
    cost: 1.5,
    currency: 'USD',
    notes: '',
    characterIds: ['char_1'],
    styleIds: ['style_1'],
    locationIds: [],
    status: 'In Review',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'shot_3',
    projectId: 'proj_1',
    orderIndex: 2,
    shotNumber: '03',
    title: 'Tail Light Fade',
    description: 'Exit beat',
    startTimeSec: 9,
    endTimeSec: 15,
    plannedDurationSec: 6,
    mainPrompt: 'Car disappearing into coastal fog',
    negativePrompt: 'jitter',
    provider: 'Runway Gen-4',
    modelVersion: '4.0',
    settings: '24fps',
    aspectRatio: '16:9',
    resolution: '1920x1080',
    frameRate: '24',
    seed: '303',
    generationDate: '2026-11-29',
    cost: 0,
    currency: 'USD',
    notes: '',
    characterIds: [],
    styleIds: [],
    locationIds: [],
    status: 'Planned',
    createdAt: now,
    updatedAt: now,
  },
];

test('formatDuration and calculateTotalPlannedDuration compute accurate timecodes', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(65), '01:05');
  assert.equal(calculateTotalPlannedDuration(sampleShots), 15);
});

test('reorderShots moves shots and recomputes chronological timestamps', () => {
  const reordered = reorderShots(sampleShots, 2, 0);
  assert.deepEqual(
    reordered.map((s) => s.id),
    ['shot_3', 'shot_1', 'shot_2']
  );
  assert.equal(reordered[0].startTimeSec, 0);
  assert.equal(reordered[0].endTimeSec, 6);
  assert.equal(reordered[1].startTimeSec, 6);
  assert.equal(reordered[1].endTimeSec, 11);
  assert.equal(reordered[2].startTimeSec, 11);
  assert.equal(reordered[2].endTimeSec, 15);
});

test('applyTakeDecision approves selected take without overwriting prior takes', () => {
  const takes: Take[] = [
    {
      id: 'take_1',
      shotId: 'shot_2',
      projectId: 'proj_1',
      takeNumber: 1,
      label: 'First pass',
      prompt: 'Prompt A',
      negativePrompt: '',
      provider: 'Kling',
      modelVersion: '1.6',
      settings: '',
      seed: '11',
      cost: 1.5,
      currency: 'USD',
      notes: '',
      status: 'Approved',
      isSelected: true,
      createdAt: now,
    },
    {
      id: 'take_2',
      shotId: 'shot_2',
      projectId: 'proj_1',
      takeNumber: 2,
      label: 'Second pass',
      prompt: 'Prompt B',
      negativePrompt: '',
      provider: 'Kling',
      modelVersion: '1.6',
      settings: '',
      seed: '22',
      cost: 1.5,
      currency: 'USD',
      notes: '',
      status: 'Generated',
      isSelected: false,
      createdAt: now,
    },
  ];

  const result = applyTakeDecision({
    takes,
    targetTakeId: 'take_2',
    decision: 'Approved',
  });

  assert.equal(result.updatedTakes.length, 2);
  assert.equal(result.updatedTakes[0].prompt, 'Prompt A');
  assert.equal(result.updatedTakes[0].status, 'In Review');
  assert.equal(result.updatedTakes[0].isSelected, false);
  assert.equal(result.updatedTakes[1].status, 'Approved');
  assert.equal(result.updatedTakes[1].isSelected, true);
  assert.equal(result.approvedTakeId, 'take_2');
});

test('appendPromptVersion preserves previous prompt versions when editing', () => {
  const prompt: PromptRecord = {
    id: 'pr_1',
    title: 'Coastal Tracking',
    category: 'Camera Movement',
    fullPrompt: 'Version 1 prompt text',
    negativePrompt: 'blur',
    provider: 'Runway',
    tags: ['coastal'],
    notes: 'Initial',
    isFavorite: false,
    versions: [
      {
        version: 1,
        prompt: 'Version 1 prompt text',
        negativePrompt: 'blur',
        provider: 'Runway',
        notes: 'Initial',
        savedAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const updated = appendPromptVersion(prompt, {
    fullPrompt: 'Version 2 refined lighting',
    negativePrompt: 'blur, flicker',
    provider: 'Runway',
    notes: 'Added flicker negative',
  });

  assert.equal(updated.versions.length, 2);
  assert.equal(updated.versions[0].prompt, 'Version 1 prompt text');
  assert.equal(updated.versions[1].version, 2);
  assert.equal(updated.versions[1].prompt, 'Version 2 refined lighting');
});

test('computeDashboardStats and computeCostAnalytics calculate exact metrics from saved data', () => {
  const expenses: ExpenseRecord[] = [
    {
      id: 'exp_1',
      projectId: 'proj_1',
      provider: 'Runway',
      category: 'Video Generation',
      cost: 12.5,
      currency: 'USD',
      date: '2026-11-15',
      creditsUsed: 250,
      notes: '',
      createdAt: now,
    },
    {
      id: 'exp_2',
      projectId: 'proj_1',
      provider: 'Kling',
      category: 'Video Generation',
      cost: 7.5,
      currency: 'USD',
      date: '2026-10-12',
      creditsUsed: 100,
      notes: '',
      createdAt: now,
    },
  ];

  const stats = computeDashboardStats({
    projects: [sampleProject],
    shots: sampleShots,
    takes: [],
    expenses,
    preferredCurrency: 'USD',
  });

  assert.equal(stats.totalProjects, 1);
  assert.equal(stats.activeProjects, 1);
  assert.equal(stats.clipsAwaitingApproval, 1);
  assert.equal(stats.approvedClips, 1);
  assert.equal(stats.totalExpenditureInPreferredCurrency, 20);

  const costs = computeCostAnalytics({
    expenses,
    projects: [sampleProject],
    shots: sampleShots,
    preferredCurrency: 'USD',
    referenceMonth: '2026-11',
  });

  assert.equal(costs.totalSpend, 20);
  assert.equal(costs.monthlySpend, 12.5);
  assert.equal(costs.costPerApprovedShot, 20);
  assert.equal(costs.byProvider[0].provider, 'Runway');
});

test('performGlobalSearch finds across entities and respects filter', () => {
  const hits = performGlobalSearch({
    query: 'Elena',
    filter: 'all',
    projects: [sampleProject],
    shots: sampleShots,
    prompts: [],
    characters: [
      {
        id: 'char_1',
        name: 'Elena Vance',
        referenceAssetIds: [],
        referenceUrls: [],
        physicalAppearance: 'Director',
        ageRange: '30s',
        clothingAndAccessories: 'Coat',
        hairAndDetails: 'Bob',
        personality: 'Calm',
        voiceDescription: 'Measured',
        bodyLanguage: 'Steady',
        consistencyInstructions: 'Keep pin',
        neverChangeRules: 'No hat',
        notes: '',
        tags: [],
        createdAt: now,
        updatedAt: now,
      },
    ],
    locations: [],
    styles: [],
    assets: [],
    takes: [],
  });

  assert.equal(hits.length, 2); // shot_2 + char_1
});

test('validateWorkspaceBackup and validateProjectPackage reject malformed files and sanitizeText escapes angle brackets', () => {
  assert.equal(validateWorkspaceBackup({ app: 'OTHER' }).valid, false);
  assert.equal(validateProjectPackage({ app: 'TAKELOG' }).valid, false);
  assert.equal(sanitizeText('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
});
