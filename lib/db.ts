import JSZip from 'jszip';
import {
  BUILT_IN_TEMPLATES,
  createId,
  validateProjectPackage,
  validateWorkspaceBackup,
} from './logic';
import { buildSampleDataset } from './sample-data';
import type {
  AssetRecord,
  CharacterProfile,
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
  WorkspaceSettings,
} from './types';

const DB_NAME = 'takelog_studio_db';
const DB_VERSION = 1;

export const STORE_NAMES = [
  'workspace_meta',
  'projects',
  'shots',
  'takes',
  'characters',
  'styles',
  'locations',
  'prompts',
  'assets_meta',
  'asset_blobs',
  'expenses',
  'templates',
] as const;

export type StoreName = (typeof STORE_NAMES)[number];

export interface FullWorkspaceData {
  settings: WorkspaceSettings;
  projects: Project[];
  shots: Shot[];
  takes: Take[];
  characters: CharacterProfile[];
  styles: StyleRecord[];
  locations: LocationRecord[];
  prompts: PromptRecord[];
  assetsMeta: AssetRecord[];
  expenses: ExpenseRecord[];
  templates: TemplateRecord[];
}

export const DEFAULT_SETTINGS: WorkspaceSettings = {
  id: 'default',
  workspaceName: 'My Studio',
  creatorName: 'Creator',
  preferredCurrency: 'USD',
  theme: 'dark',
  onboardingCompleted: false,
  sidebarCollapsed: false,
  adsense: {
    publisherId: '',
    landingUnitId: '',
    resourcesUnitId: '',
    articleUnitId: '',
  },
  consent: {
    consentConfigured: false,
    allowNecessaryStorage: true,
    allowAdPersonalization: false,
  },
  notifications: [],
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is unavailable in this environment.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    let settled = false;
    const timeoutId =
      typeof window !== 'undefined'
        ? window.setTimeout(() => {
            if (!settled) {
              settled = true;
              dbPromise = null;
              reject(new Error('Timed out opening local IndexedDB workspace.'));
            }
          }, 5000)
        : null;

    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      if (timeoutId !== null && typeof window !== 'undefined') {
        window.clearTimeout(timeoutId);
      }
      fn();
    };

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of STORE_NAMES) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: 'id' });
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      finish(() => resolve(db));
    };

    request.onerror = () => {
      dbPromise = null;
      finish(() => reject(request.error || new Error('Failed to open IndexedDB.')));
    };

    request.onblocked = () => {
      dbPromise = null;
      finish(() =>
        reject(new Error('Local workspace storage is blocked by another open tab.'))
      );
    };
  });

  return dbPromise;
}

async function runTx<T>(
  storeName: StoreName,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>,
  retried = false
): Promise<T> {
  const db = await openDB();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const req = executor(store);
      let result: T;
      req.onsuccess = () => {
        result = req.result;
        if (mode === 'readonly') {
          resolve(result);
        }
      };
      req.onerror = () =>
        reject(req.error || new Error(`IndexedDB error on ${storeName}`));
      if (mode === 'readwrite') {
        tx.oncomplete = () => resolve(result);
      }
      tx.onerror = () =>
        reject(tx.error || new Error(`Transaction error on ${storeName}`));
      tx.onabort = () =>
        reject(tx.error || new Error(`Transaction aborted on ${storeName}`));
    });
  } catch (err) {
    if (!retried && err instanceof DOMException && err.name === 'InvalidStateError') {
      dbPromise = null;
      return runTx(storeName, mode, executor, true);
    }
    throw err;
  }
}

export async function getAllFromStore<T>(storeName: StoreName): Promise<T[]> {
  return runTx<T[]>(storeName, 'readonly', (store) => store.getAll());
}

export async function getFromStore<T>(
  storeName: StoreName,
  id: string
): Promise<T | undefined> {
  return runTx<T | undefined>(storeName, 'readonly', (store) => store.get(id));
}

export async function putInStore<T extends { id: string }>(
  storeName: StoreName,
  value: T
): Promise<void> {
  try {
    await runTx(storeName, 'readwrite', (store) => store.put(value));
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error(
        'Browser storage quota exceeded. Export a backup and remove unused media assets before adding more.'
      );
    }
    throw err;
  }
}

export async function putManyInStore<T extends { id: string }>(
  storeName: StoreName,
  values: T[]
): Promise<void> {
  if (values.length === 0) return;
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const v of values) {
      store.put(v);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => {
      const err = tx.error;
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        reject(
          new Error(
            'Browser storage quota exceeded while saving files. Delete unused assets or export a backup.'
          )
        );
        return;
      }
      reject(err || new Error(`Failed batch write to ${storeName}`));
    };
  });
}

export async function deleteFromStore(storeName: StoreName, id: string): Promise<void> {
  await runTx(storeName, 'readwrite', (store) => store.delete(id));
}

export async function clearStore(storeName: StoreName): Promise<void> {
  await runTx(storeName, 'readwrite', (store) => store.clear());
}

export async function saveAssetBlob(id: string, blob: Blob): Promise<void> {
  await putInStore('asset_blobs', { id, blob } as unknown as { id: string });
}

export async function getAssetBlob(id: string): Promise<Blob | null> {
  const row = await getFromStore<{ id: string; blob: Blob }>('asset_blobs', id);
  return row?.blob ?? null;
}

export async function deleteAssetBlob(id: string): Promise<void> {
  await deleteFromStore('asset_blobs', id);
}

const WORKSPACE_META_STORES: StoreName[] = [
  'workspace_meta',
  'projects',
  'shots',
  'takes',
  'characters',
  'styles',
  'locations',
  'prompts',
  'assets_meta',
  'expenses',
  'templates',
];

export async function loadFullWorkspace(): Promise<FullWorkspaceData> {
  const db = await openDB();
  const raw = await new Promise<{
    savedSettings: WorkspaceSettings | undefined;
    projects: Project[];
    shots: Shot[];
    takes: Take[];
    characters: CharacterProfile[];
    styles: StyleRecord[];
    locations: LocationRecord[];
    prompts: PromptRecord[];
    assetsMeta: AssetRecord[];
    expenses: ExpenseRecord[];
    savedTemplates: TemplateRecord[];
  }>((resolve, reject) => {
    const tx = db.transaction(WORKSPACE_META_STORES, 'readonly');
    const reqSettings = tx.objectStore('workspace_meta').get('default');
    const reqProjects = tx.objectStore('projects').getAll();
    const reqShots = tx.objectStore('shots').getAll();
    const reqTakes = tx.objectStore('takes').getAll();
    const reqCharacters = tx.objectStore('characters').getAll();
    const reqStyles = tx.objectStore('styles').getAll();
    const reqLocations = tx.objectStore('locations').getAll();
    const reqPrompts = tx.objectStore('prompts').getAll();
    const reqAssetsMeta = tx.objectStore('assets_meta').getAll();
    const reqExpenses = tx.objectStore('expenses').getAll();
    const reqTemplates = tx.objectStore('templates').getAll();

    tx.oncomplete = () => {
      resolve({
        savedSettings: reqSettings.result as WorkspaceSettings | undefined,
        projects: (reqProjects.result as Project[]) || [],
        shots: (reqShots.result as Shot[]) || [],
        takes: (reqTakes.result as Take[]) || [],
        characters: (reqCharacters.result as CharacterProfile[]) || [],
        styles: (reqStyles.result as StyleRecord[]) || [],
        locations: (reqLocations.result as LocationRecord[]) || [],
        prompts: (reqPrompts.result as PromptRecord[]) || [],
        assetsMeta: (reqAssetsMeta.result as AssetRecord[]) || [],
        expenses: (reqExpenses.result as ExpenseRecord[]) || [],
        savedTemplates: (reqTemplates.result as TemplateRecord[]) || [],
      });
    };
    tx.onerror = () => reject(tx.error || new Error('Failed loading workspace stores.'));
    tx.onabort = () => reject(tx.error || new Error('Workspace read transaction aborted.'));
  });

  const {
    savedSettings,
    projects,
    shots,
    takes,
    characters,
    styles,
    locations,
    prompts,
    assetsMeta,
    expenses,
    savedTemplates,
  } = raw;

  // Seed built-in templates once if missing
  let templates = savedTemplates;
  if (templates.length === 0) {
    await putManyInStore('templates', BUILT_IN_TEMPLATES);
    templates = BUILT_IN_TEMPLATES;
  }

  const settings: WorkspaceSettings = {
    ...DEFAULT_SETTINGS,
    ...(savedSettings || {}),
    adsense: {
      ...DEFAULT_SETTINGS.adsense,
      ...(savedSettings?.adsense || {}),
    },
    consent: {
      ...DEFAULT_SETTINGS.consent,
      ...(savedSettings?.consent || {}),
    },
    notifications: savedSettings?.notifications || [],
  };

  if (!savedSettings) {
    await putInStore('workspace_meta', settings);
  }

  return {
    settings,
    projects,
    shots,
    takes,
    characters,
    styles,
    locations,
    prompts,
    assetsMeta,
    expenses,
    templates,
  };
}

export async function getStorageQuotaInfo(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  supported: boolean;
}> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      const usage = est.usage ?? 0;
      const quota = est.quota ?? 0;
      const percent = quota > 0 ? Math.min(100, Math.round((usage / quota) * 1000) / 10) : 0;
      return {
        usageBytes: usage,
        quotaBytes: quota,
        percentUsed: percent,
        supported: true,
      };
    } catch {
      return { usageBytes: 0, quotaBytes: 0, percentUsed: 0, supported: false };
    }
  }
  return { usageBytes: 0, quotaBytes: 0, percentUsed: 0, supported: false };
}

export async function seedSampleDatasetInDB(): Promise<void> {
  const sample = buildSampleDataset();
  await Promise.all([
    putManyInStore('projects', sample.projects),
    putManyInStore('shots', sample.shots),
    putManyInStore('takes', sample.takes),
    putManyInStore('characters', sample.characters),
    putManyInStore('styles', sample.styles),
    putManyInStore('locations', sample.locations),
    putManyInStore('prompts', sample.prompts),
    putManyInStore('assets_meta', sample.assetsMeta),
    putManyInStore('expenses', sample.expenses),
  ]);
}

export async function removeSampleDatasetFromDB(): Promise<void> {
  const data = await loadFullWorkspace();
  const deleteSamples = async <T extends { id: string; isSample?: boolean }>(
    store: StoreName,
    rows: T[]
  ) => {
    for (const row of rows) {
      if (row.isSample || row.id.startsWith('sample_')) {
        await deleteFromStore(store, row.id);
        if (store === 'assets_meta') {
          await deleteAssetBlob(row.id);
        }
      }
    }
  };

  await Promise.all([
    deleteSamples('projects', data.projects),
    deleteSamples('shots', data.shots),
    deleteSamples('takes', data.takes),
    deleteSamples('characters', data.characters),
    deleteSamples('styles', data.styles),
    deleteSamples('locations', data.locations),
    deleteSamples('prompts', data.prompts),
    deleteSamples('assets_meta', data.assetsMeta),
    deleteSamples('expenses', data.expenses),
  ]);
}

export async function clearAllLocalDataInDB(): Promise<void> {
  await Promise.all(STORE_NAMES.map((name) => clearStore(name)));
  await putInStore('workspace_meta', DEFAULT_SETTINGS);
  await putManyInStore('templates', BUILT_IN_TEMPLATES);
}

export async function exportWorkspaceJSON(): Promise<WorkspaceBackup> {
  const data = await loadFullWorkspace();
  return {
    schemaVersion: 1,
    app: 'TAKELOG',
    exportedAt: new Date().toISOString(),
    projects: data.projects,
    shots: data.shots,
    takes: data.takes,
    characters: data.characters,
    styles: data.styles,
    locations: data.locations,
    prompts: data.prompts,
    assetsMeta: data.assetsMeta,
    expenses: data.expenses,
    templates: data.templates,
    settings: {
      workspaceName: data.settings.workspaceName,
      creatorName: data.settings.creatorName,
      preferredCurrency: data.settings.preferredCurrency,
      theme: data.settings.theme,
    },
  };
}

export interface ImportReport {
  importedProjects: number;
  importedShots: number;
  importedTakes: number;
  importedCharacters: number;
  importedStyles: number;
  importedLocations: number;
  importedPrompts: number;
  importedExpenses: number;
  importedAssets: number;
  skippedDuplicates: number;
}

export async function importWorkspaceJSON(
  rawJson: string,
  mode: 'merge' | 'replace'
): Promise<ImportReport> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  const check = validateWorkspaceBackup(parsed);
  if (!check.valid) {
    throw new Error(check.error);
  }
  const backup = check.data;

  if (mode === 'replace') {
    await clearAllLocalDataInDB();
  }

  const existing = await loadFullWorkspace();
  const existingIds = {
    projects: new Set(existing.projects.map((x) => x.id)),
    shots: new Set(existing.shots.map((x) => x.id)),
    takes: new Set(existing.takes.map((x) => x.id)),
    characters: new Set(existing.characters.map((x) => x.id)),
    styles: new Set(existing.styles.map((x) => x.id)),
    locations: new Set(existing.locations.map((x) => x.id)),
    prompts: new Set(existing.prompts.map((x) => x.id)),
    expenses: new Set(existing.expenses.map((x) => x.id)),
    templates: new Set(existing.templates.map((x) => x.id)),
    assetsMeta: new Set(existing.assetsMeta.map((x) => x.id)),
  };

  let skippedDuplicates = 0;

  const filterNew = <T extends { id: string }>(items: T[], seen: Set<string>): T[] => {
    if (mode === 'replace') return items;
    const result: T[] = [];
    for (const item of items) {
      if (seen.has(item.id)) {
        skippedDuplicates++;
      } else {
        result.push(item);
      }
    }
    return result;
  };

  const projects = filterNew(backup.projects, existingIds.projects);
  const shots = filterNew(backup.shots, existingIds.shots);
  const takes = filterNew(backup.takes, existingIds.takes);
  const characters = filterNew(backup.characters, existingIds.characters);
  const styles = filterNew(backup.styles, existingIds.styles);
  const locations = filterNew(backup.locations, existingIds.locations);
  const prompts = filterNew(backup.prompts, existingIds.prompts);
  const expenses = filterNew(backup.expenses, existingIds.expenses);
  const templates = filterNew(backup.templates || [], existingIds.templates);
  const assetsMeta = filterNew(backup.assetsMeta || [], existingIds.assetsMeta);

  await Promise.all([
    putManyInStore('projects', projects),
    putManyInStore('shots', shots),
    putManyInStore('takes', takes),
    putManyInStore('characters', characters),
    putManyInStore('styles', styles),
    putManyInStore('locations', locations),
    putManyInStore('prompts', prompts),
    putManyInStore('expenses', expenses),
    putManyInStore('templates', templates),
    putManyInStore('assets_meta', assetsMeta),
  ]);

  if (backup.settings) {
    await putInStore('workspace_meta', {
      ...existing.settings,
      ...backup.settings,
      id: 'default',
      onboardingCompleted: true,
    });
  }

  return {
    importedProjects: projects.length,
    importedShots: shots.length,
    importedTakes: takes.length,
    importedCharacters: characters.length,
    importedStyles: styles.length,
    importedLocations: locations.length,
    importedPrompts: prompts.length,
    importedExpenses: expenses.length,
    importedAssets: assetsMeta.length,
    skippedDuplicates,
  };
}

export async function exportProjectZIP(projectId: string): Promise<{
  blob: Blob;
  filename: string;
}> {
  const data = await loadFullWorkspace();
  const project = data.projects.find((p) => p.id === projectId);
  if (!project) {
    throw new Error('Project could not be found.');
  }

  const shots = data.shots.filter((s) => s.projectId === projectId);
  const takes = data.takes.filter((t) => t.projectId === projectId);
  const prompts = data.prompts.filter((p) => p.projectId === projectId);
  const expenses = data.expenses.filter((e) => e.projectId === projectId);

  const charIds = new Set<string>();
  const styleIds = new Set<string>();
  const locationIds = new Set<string>();
  const assetIds = new Set<string>();

  if (project.thumbnailAssetId) assetIds.add(project.thumbnailAssetId);

  for (const s of shots) {
    s.characterIds.forEach((id) => charIds.add(id));
    s.styleIds.forEach((id) => styleIds.add(id));
    s.locationIds.forEach((id) => locationIds.add(id));
    if (s.attachedAssetId) assetIds.add(s.attachedAssetId);
    if (s.thumbnailAssetId) assetIds.add(s.thumbnailAssetId);
  }

  for (const t of takes) {
    if (t.attachedAssetId) assetIds.add(t.attachedAssetId);
    if (t.thumbnailAssetId) assetIds.add(t.thumbnailAssetId);
  }

  const characters = data.characters.filter((c) => charIds.has(c.id));
  for (const c of characters) {
    c.referenceAssetIds.forEach((id) => assetIds.add(id));
  }

  const styles = data.styles.filter(
    (st) => styleIds.has(st.id) || st.linkedProjectIds.includes(projectId)
  );
  for (const st of styles) {
    st.referenceAssetIds.forEach((id) => assetIds.add(id));
  }

  const locations = data.locations.filter(
    (loc) => locationIds.has(loc.id) || loc.linkedProjectIds.includes(projectId)
  );
  for (const loc of locations) {
    loc.referenceAssetIds.forEach((id) => assetIds.add(id));
  }

  const projectAssets = data.assetsMeta.filter(
    (a) => a.projectId === projectId || assetIds.has(a.id)
  );

  const manifest: ProjectExportManifest = {
    schemaVersion: 1,
    app: 'TAKELOG',
    type: 'project-package',
    exportedAt: new Date().toISOString(),
    project,
    shots,
    takes,
    characters,
    styles,
    locations,
    prompts,
    expenses,
    assetsMeta: projectAssets,
  };

  const zip = new JSZip();
  zip.file('project.json', JSON.stringify(manifest, null, 2));

  const mediaFolder = zip.folder('media');
  if (mediaFolder) {
    for (const asset of projectAssets) {
      const blob = await getAssetBlob(asset.id);
      if (blob) {
        mediaFolder.file(`${asset.id}__${asset.filename}`, blob);
      }
    }
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const slug = project.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'project';
  return {
    blob: zipBlob,
    filename: `takelog-${slug}.zip`,
  };
}

export async function importProjectZIP(file: File): Promise<{
  project: Project;
  report: ImportReport;
}> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error('Could not read archive. Please upload a valid TAKELOG .zip project file.');
  }

  const manifestFile = zip.file('project.json');
  if (!manifestFile) {
    throw new Error('Archive is missing project.json manifest.');
  }

  let parsed: unknown;
  try {
    const text = await manifestFile.async('string');
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Corrupted project.json inside archive.');
  }

  const check = validateProjectPackage(parsed);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const pkg = check.data;
  const existing = await loadFullWorkspace();

  const existingProject = existing.projects.find((p) => p.id === pkg.project.id);
  const projectIdMap = new Map<string, string>();
  const targetProjectId = existingProject ? createId('proj') : pkg.project.id;
  projectIdMap.set(pkg.project.id, targetProjectId);

  const importedProject: Project = {
    ...pkg.project,
    id: targetProjectId,
    title: existingProject ? `${pkg.project.title} (Imported)` : pkg.project.title,
    updatedAt: new Date().toISOString(),
  };

  // Remap shot IDs if project was duplicated on import
  const shotIdMap = new Map<string, string>();
  const shotsToSave: Shot[] = pkg.shots.map((s) => {
    const nextShotId = existingProject ? createId('shot') : s.id;
    shotIdMap.set(s.id, nextShotId);
    return {
      ...s,
      id: nextShotId,
      projectId: targetProjectId,
    };
  });

  const takesToSave: Take[] = pkg.takes.map((t) => ({
    ...t,
    id: existingProject ? createId('take') : t.id,
    projectId: targetProjectId,
    shotId: shotIdMap.get(t.shotId) || t.shotId,
  }));

  // Merge reusable characters, styles, locations avoiding duplicate overwrite
  const charSeen = new Set(existing.characters.map((c) => c.id));
  const styleSeen = new Set(existing.styles.map((s) => s.id));
  const locSeen = new Set(existing.locations.map((l) => l.id));
  const promptSeen = new Set(existing.prompts.map((p) => p.id));
  const expSeen = new Set(existing.expenses.map((e) => e.id));
  const assetSeen = new Set(existing.assetsMeta.map((a) => a.id));

  let skippedDuplicates = 0;

  const charsToSave = pkg.characters.filter((c) => {
    if (charSeen.has(c.id)) {
      skippedDuplicates++;
      return false;
    }
    return true;
  });

  const stylesToSave = pkg.styles.filter((s) => {
    if (styleSeen.has(s.id)) {
      skippedDuplicates++;
      return false;
    }
    return true;
  });

  const locsToSave = pkg.locations.filter((l) => {
    if (locSeen.has(l.id)) {
      skippedDuplicates++;
      return false;
    }
    return true;
  });

  const promptsToSave = pkg.prompts
    .filter((p) => {
      if (!existingProject && promptSeen.has(p.id)) {
        skippedDuplicates++;
        return false;
      }
      return true;
    })
    .map((p) => ({
      ...p,
      id: existingProject ? createId('prompt') : p.id,
      projectId: targetProjectId,
    }));

  const expensesToSave = pkg.expenses
    .filter((e) => {
      if (!existingProject && expSeen.has(e.id)) {
        skippedDuplicates++;
        return false;
      }
      return true;
    })
    .map((e) => ({
      ...e,
      id: existingProject ? createId('exp') : e.id,
      projectId: targetProjectId,
    }));

  const assetsToSave: AssetRecord[] = [];
  for (const asset of pkg.assetsMeta || []) {
    if (assetSeen.has(asset.id)) {
      skippedDuplicates++;
      continue;
    }
    const zipEntry = zip.file(`media/${asset.id}__${asset.filename}`);
    if (zipEntry) {
      const rawBlob = await zipEntry.async('blob');
      const typedBlob = new Blob([rawBlob], { type: asset.mimeType || 'application/octet-stream' });
      await saveAssetBlob(asset.id, typedBlob);
    }
    assetsToSave.push({
      ...asset,
      projectId: targetProjectId,
    });
  }

  await Promise.all([
    putInStore('projects', importedProject),
    putManyInStore('shots', shotsToSave),
    putManyInStore('takes', takesToSave),
    putManyInStore('characters', charsToSave),
    putManyInStore('styles', stylesToSave),
    putManyInStore('locations', locsToSave),
    putManyInStore('prompts', promptsToSave),
    putManyInStore('expenses', expensesToSave),
    putManyInStore('assets_meta', assetsToSave),
  ]);

  return {
    project: importedProject,
    report: {
      importedProjects: 1,
      importedShots: shotsToSave.length,
      importedTakes: takesToSave.length,
      importedCharacters: charsToSave.length,
      importedStyles: stylesToSave.length,
      importedLocations: locsToSave.length,
      importedPrompts: promptsToSave.length,
      importedExpenses: expensesToSave.length,
      importedAssets: assetsToSave.length,
      skippedDuplicates,
    },
  };
}
