'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  clearAllLocalDataInDB,
  DEFAULT_SETTINGS,
  deleteAssetBlob,
  deleteFromStore,
  exportProjectZIP,
  exportWorkspaceJSON,
  getAssetBlob,
  getStorageQuotaInfo,
  importProjectZIP,
  importWorkspaceJSON,
  loadFullWorkspace,
  putInStore,
  putManyInStore,
  removeSampleDatasetFromDB,
  saveAssetBlob,
  seedSampleDatasetInDB,
  type ImportReport,
} from '@/lib/db';
import {
  appendPromptVersion,
  applyTakeDecision,
  createId,
  isValidMediaFile,
  recomputeShotTimestamps,
  reorderShots as reorderShotsPure,
} from '@/lib/logic';
import type {
  AppNotification,
  AssetCategory,
  AssetRecord,
  CharacterProfile,
  CurrencyCode,
  ExpenseRecord,
  LocationRecord,
  Project,
  PromptRecord,
  Shot,
  StyleRecord,
  Take,
  TemplateRecord,
  ThemeMode,
  WorkspaceSettings,
} from '@/lib/types';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

interface StorageQuotaState {
  usageBytes: number;
  quotaBytes: number;
  percentUsed: number;
  supported: boolean;
}

interface WorkspaceContextValue {
  isLoading: boolean;
  loadError: string | null;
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
  storageQuota: StorageQuotaState;
  hasSampleData: boolean;
  assetUrlMap: Record<string, string>;

  // Actions
  refreshWorkspace: () => Promise<void>;
  refreshQuota: () => Promise<void>;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  addAppNotification: (
    title: string,
    message: string,
    type?: AppNotification['type'],
    href?: string
  ) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  clearNotifications: () => Promise<void>;

  updateSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setPreferredCurrency: (currency: CurrencyCode) => Promise<void>;
  completeOnboarding: (action: 'empty' | 'sample') => Promise<void>;
  loadSampleData: () => Promise<void>;
  removeSampleData: () => Promise<void>;
  clearAllData: () => Promise<void>;

  // Projects
  saveProject: (project: Partial<Project> & { title: string }) => Promise<Project>;
  duplicateProject: (projectId: string) => Promise<Project | null>;
  deleteProject: (projectId: string) => Promise<void>;

  // Shots
  saveShot: (
    shot: Partial<Shot> & { projectId: string; title: string }
  ) => Promise<Shot>;
  duplicateShot: (shotId: string) => Promise<Shot | null>;
  deleteShot: (shotId: string) => Promise<void>;
  reorderProjectShots: (
    projectId: string,
    fromIndex: number,
    toIndex: number
  ) => Promise<void>;

  // Takes
  saveTake: (
    take: Partial<Take> & { shotId: string; projectId: string; prompt: string },
    alsoLogExpense?: boolean
  ) => Promise<Take>;
  decideTake: (
    takeId: string,
    decision: 'Approved' | 'Rejected' | 'Selected'
  ) => Promise<void>;
  deleteTake: (takeId: string) => Promise<void>;

  // Characters
  saveCharacter: (
    character: Partial<CharacterProfile> & { name: string }
  ) => Promise<CharacterProfile>;
  deleteCharacter: (id: string) => Promise<void>;

  // Styles & Locations
  saveStyle: (style: Partial<StyleRecord> & { name: string }) => Promise<StyleRecord>;
  deleteStyle: (id: string) => Promise<void>;
  saveLocation: (
    location: Partial<LocationRecord> & { name: string }
  ) => Promise<LocationRecord>;
  deleteLocation: (id: string) => Promise<void>;

  // Prompts
  savePrompt: (
    prompt: Partial<PromptRecord> & { title: string; fullPrompt: string }
  ) => Promise<PromptRecord>;
  duplicatePrompt: (id: string) => Promise<PromptRecord | null>;
  togglePromptFavorite: (id: string) => Promise<void>;
  deletePrompt: (id: string) => Promise<void>;

  // Assets
  uploadAssetFile: (
    file: File,
    options?: {
      category?: AssetCategory;
      projectId?: string;
      tags?: string[];
      notes?: string;
    }
  ) => Promise<AssetRecord>;
  updateAssetMeta: (asset: AssetRecord) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;
  resolveAssetUrl: (assetId?: string, fallbackUrl?: string) => string | undefined;
  downloadAsset: (asset: AssetRecord) => Promise<void>;

  // Expenses
  saveExpense: (
    expense: Partial<ExpenseRecord> & { provider: string; cost: number }
  ) => Promise<ExpenseRecord>;
  deleteExpense: (id: string) => Promise<void>;

  // Templates
  saveTemplate: (
    template: Partial<TemplateRecord> & { title: string }
  ) => Promise<TemplateRecord>;
  duplicateTemplate: (id: string) => Promise<TemplateRecord | null>;
  deleteTemplate: (id: string) => Promise<void>;
  applyTemplateToProject: (templateId: string, customTitle?: string) => Promise<Project>;

  // Backups & Packages
  downloadWorkspaceBackup: () => Promise<void>;
  restoreWorkspaceBackup: (
    file: File,
    mode: 'merge' | 'replace'
  ) => Promise<ImportReport>;
  downloadProjectZip: (projectId: string) => Promise<void>;
  importProjectArchive: (file: File) => Promise<{
    project: Project;
    report: ImportReport;
  }>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const [projects, setProjects] = useState<Project[]>([]);
  const [shots, setShots] = useState<Shot[]>([]);
  const [takes, setTakes] = useState<Take[]>([]);
  const [characters, setCharacters] = useState<CharacterProfile[]>([]);
  const [styles, setStyles] = useState<StyleRecord[]>([]);
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [prompts, setPrompts] = useState<PromptRecord[]>([]);
  const [assetsMeta, setAssetsMeta] = useState<AssetRecord[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [storageQuota, setStorageQuota] = useState<StorageQuotaState>({
    usageBytes: 0,
    quotaBytes: 0,
    percentUsed: 0,
    supported: false,
  });
  const [assetUrlMap, setAssetUrlMap] = useState<Record<string, string>>({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const objectUrlsRef = useRef<Map<string, string>>(new Map());

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-1), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2600);
    },
    []
  );

  const applyThemeClass = useCallback((theme: ThemeMode) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const refreshQuota = useCallback(async () => {
    const q = await getStorageQuotaInfo();
    setStorageQuota(q);
  }, []);

  const hydrateAssetUrls = useCallback(async (assets: AssetRecord[]) => {
    const nextMap: Record<string, string> = {};
    for (const asset of assets) {
      if (asset.sampleUrl) {
        nextMap[asset.id] = asset.sampleUrl;
        continue;
      }
      const existing = objectUrlsRef.current.get(asset.id);
      if (existing) {
        nextMap[asset.id] = existing;
        continue;
      }
      try {
        const blob = await getAssetBlob(asset.id);
        if (blob) {
          const url = URL.createObjectURL(blob);
          objectUrlsRef.current.set(asset.id, url);
          nextMap[asset.id] = url;
        }
      } catch {
        // Ignore single corrupt blob
      }
    }
    setAssetUrlMap(nextMap);
  }, []);

  const settingsRef = useRef<WorkspaceSettings>(DEFAULT_SETTINGS);

  const refreshWorkspace = useCallback(async () => {
    try {
      const data = await loadFullWorkspace();
      settingsRef.current = data.settings;
      setSettings(data.settings);
      applyThemeClass(data.settings.theme);
      setProjects(
        [...data.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setShots(data.shots);
      setTakes(
        [...data.takes].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      );
      setCharacters(
        [...data.characters].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setStyles(
        [...data.styles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setLocations(
        [...data.locations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setPrompts(
        [...data.prompts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      );
      setAssetsMeta(
        [...data.assetsMeta].sort((a, b) => b.uploadDate.localeCompare(a.uploadDate))
      );
      setExpenses([...data.expenses].sort((a, b) => b.date.localeCompare(a.date)));
      setTemplates(data.templates);
      setLoadError(null);
      setIsLoading(false);
      void hydrateAssetUrls(data.assetsMeta);
      void refreshQuota();
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load local workspace storage.'
      );
      setIsLoading(false);
    }
  }, [applyThemeClass, hydrateAssetUrls, refreshQuota]);

  useEffect(() => {
    void Promise.resolve().then(() => refreshWorkspace());
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, [refreshWorkspace]);

  const updateSettings = useCallback(
    async (patch: Partial<WorkspaceSettings>) => {
      const prev = settingsRef.current;
      const next: WorkspaceSettings = {
        ...prev,
        ...patch,
        id: 'default',
        adsense: { ...prev.adsense, ...(patch.adsense || {}) },
        consent: { ...prev.consent, ...(patch.consent || {}) },
        notifications: patch.notifications ?? prev.notifications,
      };
      settingsRef.current = next;
      setSettings(next);
      if (patch.theme) {
        applyThemeClass(patch.theme);
      }
      try {
        await putInStore('workspace_meta', next);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Failed saving settings', 'error');
      }
    },
    [applyThemeClass, notify]
  );

  const addAppNotification = useCallback(
    async (
      title: string,
      message: string,
      type: AppNotification['type'] = 'info',
      href?: string
    ) => {
      const item: AppNotification = {
        id: createId('notif'),
        title,
        message,
        type,
        read: false,
        createdAt: new Date().toISOString(),
        href,
      };
      const prev = settingsRef.current;
      const next: WorkspaceSettings = {
        ...prev,
        notifications: [item, ...(prev.notifications || [])].slice(0, 30),
      };
      settingsRef.current = next;
      setSettings(next);
      await putInStore('workspace_meta', next).catch(() => {});
    },
    []
  );

  const markAllNotificationsRead = useCallback(async () => {
    await updateSettings({
      notifications: settings.notifications.map((n) => ({ ...n, read: true })),
    });
  }, [settings.notifications, updateSettings]);

  const clearNotifications = useCallback(async () => {
    await updateSettings({ notifications: [] });
  }, [updateSettings]);

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      await updateSettings({ theme });
    },
    [updateSettings]
  );

  const setPreferredCurrency = useCallback(
    async (preferredCurrency: CurrencyCode) => {
      await updateSettings({ preferredCurrency });
      notify(`Preferred currency updated to ${preferredCurrency}`, 'success');
    },
    [notify, updateSettings]
  );

  const completeOnboarding = useCallback(
    async (action: 'empty' | 'sample') => {
      if (action === 'sample') {
        await seedSampleDatasetInDB();
        await updateSettings({ onboardingCompleted: true });
        await refreshWorkspace();
        await addAppNotification(
          'Sample project loaded',
          'Loaded "After the Tide" demonstration project. You can remove sample records anytime in Settings.',
          'info',
          '/workspace/projects/view?id=sample_proj_after_tide'
        );
        notify('Sample project loaded into workspace', 'success');
      } else {
        await updateSettings({ onboardingCompleted: true });
        notify('Empty workspace ready', 'success');
      }
    },
    [addAppNotification, notify, refreshWorkspace, updateSettings]
  );

  const loadSampleData = useCallback(async () => {
    await seedSampleDatasetInDB();
    await updateSettings({ onboardingCompleted: true });
    await refreshWorkspace();
    notify('Sample demonstration data loaded', 'success');
  }, [notify, refreshWorkspace, updateSettings]);

  const removeSampleData = useCallback(async () => {
    await removeSampleDatasetFromDB();
    await refreshWorkspace();
    notify('Sample data removed cleanly', 'info');
  }, [notify, refreshWorkspace]);

  const clearAllData = useCallback(async () => {
    objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    objectUrlsRef.current.clear();
    await clearAllLocalDataInDB();
    await refreshWorkspace();
    notify('All local workspace data deleted', 'info');
  }, [notify, refreshWorkspace]);

  // Projects CRUD
  const saveProject = useCallback(
    async (input: Partial<Project> & { title: string }): Promise<Project> => {
      const now = new Date().toISOString();
      const existing = input.id ? projects.find((p) => p.id === input.id) : undefined;
      const record: Project = {
        id: existing?.id || input.id || createId('proj'),
        title: input.title.trim(),
        thumbnailAssetId: input.thumbnailAssetId ?? existing?.thumbnailAssetId,
        thumbnailUrl: input.thumbnailUrl ?? existing?.thumbnailUrl,
        description: input.description ?? existing?.description ?? '',
        category: input.category ?? existing?.category ?? 'Short Film',
        targetPlatform: input.targetPlatform ?? existing?.targetPlatform ?? 'YouTube',
        aspectRatio: input.aspectRatio ?? existing?.aspectRatio ?? '16:9',
        customAspectRatio: input.customAspectRatio ?? existing?.customAspectRatio,
        plannedDurationSec:
          input.plannedDurationSec ?? existing?.plannedDurationSec ?? 15,
        status: input.status ?? existing?.status ?? 'Planning',
        tags: input.tags ?? existing?.tags ?? [],
        notes: input.notes ?? existing?.notes ?? '',
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await putInStore('projects', record);
      setProjects((prev) => [record, ...prev.filter((p) => p.id !== record.id)]);
      if (!existing) {
        await addAppNotification(
          'Project created',
          `Created "${record.title}" (${record.category}).`,
          'success',
          `/workspace/projects/view?id=${record.id}`
        );
      }
      return record;
    },
    [addAppNotification, projects]
  );

  const duplicateProject = useCallback(
    async (projectId: string): Promise<Project | null> => {
      const source = projects.find((p) => p.id === projectId);
      if (!source) return null;
      const now = new Date().toISOString();
      const newProjId = createId('proj');
      const copyProj: Project = {
        ...source,
        id: newProjId,
        title: `${source.title} (Copy)`,
        isSample: false,
        createdAt: now,
        updatedAt: now,
      };

      const sourceShots = shots.filter((s) => s.projectId === projectId);
      const shotIdMap = new Map<string, string>();
      const copyShots: Shot[] = sourceShots.map((s) => {
        const nid = createId('shot');
        shotIdMap.set(s.id, nid);
        return {
          ...s,
          id: nid,
          projectId: newProjId,
          isSample: false,
          createdAt: now,
          updatedAt: now,
        };
      });

      const copyTakes: Take[] = takes
        .filter((t) => t.projectId === projectId)
        .map((t) => ({
          ...t,
          id: createId('take'),
          projectId: newProjId,
          shotId: shotIdMap.get(t.shotId) || t.shotId,
          isSample: false,
          createdAt: now,
        }));

      await putInStore('projects', copyProj);
      await putManyInStore('shots', copyShots);
      await putManyInStore('takes', copyTakes);
      await refreshWorkspace();
      notify(`Duplicated "${source.title}"`, 'success');
      return copyProj;
    },
    [notify, projects, refreshWorkspace, shots, takes]
  );

  const deleteProject = useCallback(
    async (projectId: string) => {
      const proj = projects.find((p) => p.id === projectId);
      await deleteFromStore('projects', projectId);
      const projShots = shots.filter((s) => s.projectId === projectId);
      const projTakes = takes.filter((t) => t.projectId === projectId);
      await Promise.all([
        ...projShots.map((s) => deleteFromStore('shots', s.id)),
        ...projTakes.map((t) => deleteFromStore('takes', t.id)),
      ]);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setShots((prev) => prev.filter((s) => s.projectId !== projectId));
      setTakes((prev) => prev.filter((t) => t.projectId !== projectId));
      notify(`Deleted "${proj?.title || 'project'}"`, 'info');
    },
    [notify, projects, shots, takes]
  );

  // Shots CRUD
  const saveShot = useCallback(
    async (
      input: Partial<Shot> & { projectId: string; title: string }
    ): Promise<Shot> => {
      const now = new Date().toISOString();
      const existing = input.id ? shots.find((s) => s.id === input.id) : undefined;
      const projectShots = shots.filter((s) => s.projectId === input.projectId);
      const nextOrder = existing ? existing.orderIndex : projectShots.length;
      const defaultShotNum = String(nextOrder + 1).padStart(2, '0');

      const draft: Shot = {
        id: existing?.id || input.id || createId('shot'),
        projectId: input.projectId,
        orderIndex: input.orderIndex ?? nextOrder,
        shotNumber: input.shotNumber ?? existing?.shotNumber ?? defaultShotNum,
        title: input.title.trim(),
        description: input.description ?? existing?.description ?? '',
        startTimeSec: input.startTimeSec ?? existing?.startTimeSec ?? 0,
        endTimeSec: input.endTimeSec ?? existing?.endTimeSec ?? 5,
        plannedDurationSec:
          input.plannedDurationSec ?? existing?.plannedDurationSec ?? 5,
        mainPrompt: input.mainPrompt ?? existing?.mainPrompt ?? '',
        negativePrompt: input.negativePrompt ?? existing?.negativePrompt ?? '',
        provider: input.provider ?? existing?.provider ?? '',
        modelVersion: input.modelVersion ?? existing?.modelVersion ?? '',
        settings: input.settings ?? existing?.settings ?? '',
        aspectRatio: input.aspectRatio ?? existing?.aspectRatio ?? '16:9',
        resolution: input.resolution ?? existing?.resolution ?? '1920x1080',
        frameRate: input.frameRate ?? existing?.frameRate ?? '24',
        seed: input.seed ?? existing?.seed ?? '',
        generationDate:
          input.generationDate ??
          existing?.generationDate ??
          now.slice(0, 10),
        cost: Number(input.cost ?? existing?.cost ?? 0),
        currency: input.currency ?? existing?.currency ?? settings.preferredCurrency,
        notes: input.notes ?? existing?.notes ?? '',
        characterIds: input.characterIds ?? existing?.characterIds ?? [],
        styleIds: input.styleIds ?? existing?.styleIds ?? [],
        locationIds: input.locationIds ?? existing?.locationIds ?? [],
        attachedAssetId: input.attachedAssetId ?? existing?.attachedAssetId,
        thumbnailAssetId: input.thumbnailAssetId ?? existing?.thumbnailAssetId,
        thumbnailUrl: input.thumbnailUrl ?? existing?.thumbnailUrl,
        status: input.status ?? existing?.status ?? 'Planned',
        approvedTakeId: input.approvedTakeId ?? existing?.approvedTakeId,
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };

      const mergedProjShots = recomputeShotTimestamps([
        ...projectShots.filter((s) => s.id !== draft.id),
        draft,
      ]);
      const finalShot = mergedProjShots.find((s) => s.id === draft.id) || draft;
      await putManyInStore('shots', mergedProjShots);
      setShots((prev) => [
        ...prev.filter((s) => s.projectId !== input.projectId),
        ...mergedProjShots,
      ]);

      // Update parent project timestamp
      const parent = projects.find((p) => p.id === input.projectId);
      if (parent) {
        const updatedProj = { ...parent, updatedAt: now };
        await putInStore('projects', updatedProj);
        setProjects((prev) => [
          updatedProj,
          ...prev.filter((p) => p.id !== updatedProj.id),
        ]);
      }

      return finalShot;
    },
    [projects, settings.preferredCurrency, shots]
  );

  const duplicateShot = useCallback(
    async (shotId: string): Promise<Shot | null> => {
      const source = shots.find((s) => s.id === shotId);
      if (!source) return null;
      const projectShots = shots.filter((s) => s.projectId === source.projectId);
      const created = await saveShot({
        ...source,
        id: undefined,
        orderIndex: projectShots.length,
        shotNumber: String(projectShots.length + 1).padStart(2, '0'),
        title: `${source.title} (Copy)`,
        status: 'Planned',
        approvedTakeId: undefined,
        isSample: false,
      });
      notify(`Duplicated Shot ${source.shotNumber}`, 'success');
      return created;
    },
    [notify, saveShot, shots]
  );

  const deleteShot = useCallback(
    async (shotId: string) => {
      const target = shots.find((s) => s.id === shotId);
      if (!target) return;
      await deleteFromStore('shots', shotId);
      const shotTakes = takes.filter((t) => t.shotId === shotId);
      await Promise.all(shotTakes.map((t) => deleteFromStore('takes', t.id)));

      const remainingProjShots = recomputeShotTimestamps(
        shots.filter((s) => s.projectId === target.projectId && s.id !== shotId)
      );
      await putManyInStore('shots', remainingProjShots);
      setShots((prev) => [
        ...prev.filter((s) => s.projectId !== target.projectId),
        ...remainingProjShots,
      ]);
      setTakes((prev) => prev.filter((t) => t.shotId !== shotId));
      notify(`Deleted Shot ${target.shotNumber}`, 'info');
    },
    [notify, shots, takes]
  );

  const reorderProjectShots = useCallback(
    async (projectId: string, fromIndex: number, toIndex: number) => {
      const projShots = shots.filter((s) => s.projectId === projectId);
      const reordered = reorderShotsPure(projShots, fromIndex, toIndex);
      await putManyInStore('shots', reordered);
      setShots((prev) => [
        ...prev.filter((s) => s.projectId !== projectId),
        ...reordered,
      ]);
    },
    [shots]
  );

  // Takes CRUD (never overwrites prior takes)
  const saveTake = useCallback(
    async (
      input: Partial<Take> & { shotId: string; projectId: string; prompt: string },
      alsoLogExpense = false
    ): Promise<Take> => {
      const now = new Date().toISOString();
      const existing = input.id ? takes.find((t) => t.id === input.id) : undefined;
      const shotTakes = takes.filter((t) => t.shotId === input.shotId);
      const nextNum =
        existing?.takeNumber ||
        (shotTakes.length > 0
          ? Math.max(...shotTakes.map((t) => t.takeNumber)) + 1
          : 1);

      const record: Take = {
        id: existing?.id || input.id || createId('take'),
        shotId: input.shotId,
        projectId: input.projectId,
        takeNumber: nextNum,
        label: input.label?.trim() || `Take ${nextNum}`,
        prompt: input.prompt,
        negativePrompt: input.negativePrompt ?? existing?.negativePrompt ?? '',
        provider: input.provider ?? existing?.provider ?? '',
        modelVersion: input.modelVersion ?? existing?.modelVersion ?? '',
        settings: input.settings ?? existing?.settings ?? '',
        seed: input.seed ?? existing?.seed ?? '',
        cost: Number(input.cost ?? existing?.cost ?? 0),
        currency: input.currency ?? existing?.currency ?? settings.preferredCurrency,
        notes: input.notes ?? existing?.notes ?? '',
        attachedAssetId: input.attachedAssetId ?? existing?.attachedAssetId,
        thumbnailAssetId: input.thumbnailAssetId ?? existing?.thumbnailAssetId,
        thumbnailUrl: input.thumbnailUrl ?? existing?.thumbnailUrl,
        status: input.status ?? existing?.status ?? 'Generated',
        isSelected: input.isSelected ?? existing?.isSelected ?? shotTakes.length === 0,
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
      };

      await putInStore('takes', record);
      setTakes((prev) => [record, ...prev.filter((t) => t.id !== record.id)]);

      // Update parent shot status if still Planned or Ready to Generate
      const parentShot = shots.find((s) => s.id === input.shotId);
      if (
        parentShot &&
        (parentShot.status === 'Planned' || parentShot.status === 'Ready to Generate')
      ) {
        const updatedShot: Shot = {
          ...parentShot,
          status: 'Generated',
          attachedAssetId: record.attachedAssetId || parentShot.attachedAssetId,
          thumbnailAssetId: record.thumbnailAssetId || parentShot.thumbnailAssetId,
          updatedAt: now,
        };
        await putInStore('shots', updatedShot);
        setShots((prev) =>
          prev.map((s) => (s.id === updatedShot.id ? updatedShot : s))
        );
      }

      if (alsoLogExpense && record.cost > 0 && !existing) {
        const exp: ExpenseRecord = {
          id: createId('exp'),
          projectId: record.projectId,
          provider: record.provider || 'Video Generator',
          category: 'Shot Generation Take',
          cost: record.cost,
          currency: record.currency,
          date: now.slice(0, 10),
          creditsUsed: 0,
          notes: `${record.label} (${parentShot?.title || 'Shot'})`,
          createdAt: now,
        };
        await putInStore('expenses', exp);
        setExpenses((prev) => [exp, ...prev]);
      }

      notify(`Saved ${record.label}`, 'success');
      return record;
    },
    [notify, settings.preferredCurrency, shots, takes]
  );

  const decideTake = useCallback(
    async (takeId: string, decision: 'Approved' | 'Rejected' | 'Selected') => {
      const target = takes.find((t) => t.id === takeId);
      if (!target) return;
      const result = applyTakeDecision({
        takes,
        targetTakeId: takeId,
        decision,
      });

      const changedShotTakes = result.updatedTakes.filter(
        (t) => t.shotId === target.shotId
      );
      await putManyInStore('takes', changedShotTakes);
      setTakes(result.updatedTakes);

      const parentShot = shots.find((s) => s.id === target.shotId);
      if (parentShot) {
        const updatedShot: Shot = {
          ...parentShot,
          approvedTakeId:
            decision === 'Selected'
              ? parentShot.approvedTakeId
              : result.approvedTakeId,
          status:
            decision === 'Selected'
              ? parentShot.status
              : result.nextShotStatus || parentShot.status,
          attachedAssetId:
            decision === 'Approved' && target.attachedAssetId
              ? target.attachedAssetId
              : parentShot.attachedAssetId,
          thumbnailAssetId:
            decision === 'Approved' && target.thumbnailAssetId
              ? target.thumbnailAssetId
              : parentShot.thumbnailAssetId,
          updatedAt: new Date().toISOString(),
        };
        await putInStore('shots', updatedShot);
        setShots((prev) =>
          prev.map((s) => (s.id === updatedShot.id ? updatedShot : s))
        );
      }

      if (decision === 'Approved') {
        await addAppNotification(
          'Take approved',
          `Approved Take #${target.takeNumber} (${target.label}).`,
          'success',
          `/workspace/projects/view?id=${target.projectId}&shot=${target.shotId}`
        );
        notify(`Approved Take #${target.takeNumber}`, 'success');
      } else if (decision === 'Rejected') {
        notify(`Marked Take #${target.takeNumber} rejected`, 'info');
      } else {
        notify(`Selected Take #${target.takeNumber}`, 'info');
      }
    },
    [addAppNotification, notify, shots, takes]
  );

  const deleteTake = useCallback(
    async (takeId: string) => {
      await deleteFromStore('takes', takeId);
      setTakes((prev) => prev.filter((t) => t.id !== takeId));
      notify('Take removed from history', 'info');
    },
    [notify]
  );

  // Characters CRUD
  const saveCharacter = useCallback(
    async (
      input: Partial<CharacterProfile> & { name: string }
    ): Promise<CharacterProfile> => {
      const now = new Date().toISOString();
      const existing = input.id ? characters.find((c) => c.id === input.id) : undefined;
      const record: CharacterProfile = {
        id: existing?.id || input.id || createId('char'),
        name: input.name.trim(),
        referenceAssetIds:
          input.referenceAssetIds ?? existing?.referenceAssetIds ?? [],
        referenceUrls: input.referenceUrls ?? existing?.referenceUrls ?? [],
        physicalAppearance:
          input.physicalAppearance ?? existing?.physicalAppearance ?? '',
        ageRange: input.ageRange ?? existing?.ageRange ?? '',
        clothingAndAccessories:
          input.clothingAndAccessories ?? existing?.clothingAndAccessories ?? '',
        hairAndDetails: input.hairAndDetails ?? existing?.hairAndDetails ?? '',
        personality: input.personality ?? existing?.personality ?? '',
        voiceDescription: input.voiceDescription ?? existing?.voiceDescription ?? '',
        bodyLanguage: input.bodyLanguage ?? existing?.bodyLanguage ?? '',
        consistencyInstructions:
          input.consistencyInstructions ?? existing?.consistencyInstructions ?? '',
        neverChangeRules: input.neverChangeRules ?? existing?.neverChangeRules ?? '',
        notes: input.notes ?? existing?.notes ?? '',
        tags: input.tags ?? existing?.tags ?? [],
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await putInStore('characters', record);
      setCharacters((prev) => [
        record,
        ...prev.filter((c) => c.id !== record.id),
      ]);
      notify(`Saved character "${record.name}"`, 'success');
      return record;
    },
    [characters, notify]
  );

  const deleteCharacter = useCallback(
    async (id: string) => {
      await deleteFromStore('characters', id);
      setCharacters((prev) => prev.filter((c) => c.id !== id));
      notify('Character removed', 'info');
    },
    [notify]
  );

  // Styles CRUD
  const saveStyle = useCallback(
    async (input: Partial<StyleRecord> & { name: string }): Promise<StyleRecord> => {
      const now = new Date().toISOString();
      const existing = input.id ? styles.find((s) => s.id === input.id) : undefined;
      const record: StyleRecord = {
        id: existing?.id || input.id || createId('style'),
        name: input.name.trim(),
        visualDescription: input.visualDescription ?? existing?.visualDescription ?? '',
        colorPalette: input.colorPalette ?? existing?.colorPalette ?? '',
        lighting: input.lighting ?? existing?.lighting ?? '',
        cameraPreferences: input.cameraPreferences ?? existing?.cameraPreferences ?? '',
        renderingStyle: input.renderingStyle ?? existing?.renderingStyle ?? '',
        texture: input.texture ?? existing?.texture ?? '',
        consistencyInstructions:
          input.consistencyInstructions ?? existing?.consistencyInstructions ?? '',
        referenceAssetIds:
          input.referenceAssetIds ?? existing?.referenceAssetIds ?? [],
        referenceUrls: input.referenceUrls ?? existing?.referenceUrls ?? [],
        linkedProjectIds: input.linkedProjectIds ?? existing?.linkedProjectIds ?? [],
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await putInStore('styles', record);
      setStyles((prev) => [record, ...prev.filter((s) => s.id !== record.id)]);
      notify(`Saved style "${record.name}"`, 'success');
      return record;
    },
    [notify, styles]
  );

  const deleteStyle = useCallback(
    async (id: string) => {
      await deleteFromStore('styles', id);
      setStyles((prev) => prev.filter((s) => s.id !== id));
      notify('Style deleted', 'info');
    },
    [notify]
  );

  // Locations CRUD
  const saveLocation = useCallback(
    async (
      input: Partial<LocationRecord> & { name: string }
    ): Promise<LocationRecord> => {
      const now = new Date().toISOString();
      const existing = input.id ? locations.find((l) => l.id === input.id) : undefined;
      const record: LocationRecord = {
        id: existing?.id || input.id || createId('loc'),
        name: input.name.trim(),
        environmentDescription:
          input.environmentDescription ?? existing?.environmentDescription ?? '',
        settingType: input.settingType ?? existing?.settingType ?? 'Exterior',
        lightingConditions:
          input.lightingConditions ?? existing?.lightingConditions ?? '',
        backgroundDetails: input.backgroundDetails ?? existing?.backgroundDetails ?? '',
        weather: input.weather ?? existing?.weather ?? '',
        cameraPerspective: input.cameraPerspective ?? existing?.cameraPerspective ?? '',
        continuityRules: input.continuityRules ?? existing?.continuityRules ?? '',
        referenceAssetIds:
          input.referenceAssetIds ?? existing?.referenceAssetIds ?? [],
        referenceUrls: input.referenceUrls ?? existing?.referenceUrls ?? [],
        linkedProjectIds: input.linkedProjectIds ?? existing?.linkedProjectIds ?? [],
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await putInStore('locations', record);
      setLocations((prev) => [record, ...prev.filter((l) => l.id !== record.id)]);
      notify(`Saved location "${record.name}"`, 'success');
      return record;
    },
    [locations, notify]
  );

  const deleteLocation = useCallback(
    async (id: string) => {
      await deleteFromStore('locations', id);
      setLocations((prev) => prev.filter((l) => l.id !== id));
      notify('Location deleted', 'info');
    },
    [notify]
  );

  // Prompts CRUD with version history
  const savePrompt = useCallback(
    async (
      input: Partial<PromptRecord> & { title: string; fullPrompt: string }
    ): Promise<PromptRecord> => {
      const now = new Date().toISOString();
      const existing = input.id ? prompts.find((p) => p.id === input.id) : undefined;
      let record: PromptRecord;

      if (existing) {
        record = appendPromptVersion(existing, {
          title: input.title.trim(),
          category: input.category ?? existing.category,
          fullPrompt: input.fullPrompt,
          negativePrompt: input.negativePrompt ?? existing.negativePrompt,
          provider: input.provider ?? existing.provider,
          projectId: input.projectId ?? existing.projectId,
          tags: input.tags ?? existing.tags,
          notes: input.notes ?? existing.notes,
        });
      } else {
        record = {
          id: input.id || createId('prompt'),
          title: input.title.trim(),
          category: input.category ?? 'Video Generation',
          fullPrompt: input.fullPrompt,
          negativePrompt: input.negativePrompt ?? '',
          provider: input.provider ?? '',
          projectId: input.projectId,
          tags: input.tags ?? [],
          notes: input.notes ?? '',
          isFavorite: input.isFavorite ?? false,
          versions: [
            {
              version: 1,
              prompt: input.fullPrompt,
              negativePrompt: input.negativePrompt ?? '',
              provider: input.provider ?? '',
              notes: input.notes || 'Initial prompt',
              savedAt: now,
            },
          ],
          isSample: input.isSample,
          createdAt: now,
          updatedAt: now,
        };
      }

      await putInStore('prompts', record);
      setPrompts((prev) => [record, ...prev.filter((p) => p.id !== record.id)]);
      notify(`Saved prompt "${record.title}"`, 'success');
      return record;
    },
    [notify, prompts]
  );

  const duplicatePrompt = useCallback(
    async (id: string): Promise<PromptRecord | null> => {
      const source = prompts.find((p) => p.id === id);
      if (!source) return null;
      return savePrompt({
        title: `${source.title} (Copy)`,
        category: source.category,
        fullPrompt: source.fullPrompt,
        negativePrompt: source.negativePrompt,
        provider: source.provider,
        projectId: source.projectId,
        tags: [...source.tags],
        notes: source.notes,
        isFavorite: false,
      });
    },
    [prompts, savePrompt]
  );

  const togglePromptFavorite = useCallback(
    async (id: string) => {
      const existing = prompts.find((p) => p.id === id);
      if (!existing) return;
      const updated = { ...existing, isFavorite: !existing.isFavorite };
      await putInStore('prompts', updated);
      setPrompts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    },
    [prompts]
  );

  const deletePrompt = useCallback(
    async (id: string) => {
      await deleteFromStore('prompts', id);
      setPrompts((prev) => prev.filter((p) => p.id !== id));
      notify('Prompt deleted', 'info');
    },
    [notify]
  );

  // Assets CRUD (IndexedDB blobs + quota checks)
  const uploadAssetFile = useCallback(
    async (
      file: File,
      options?: {
        category?: AssetCategory;
        projectId?: string;
        tags?: string[];
        notes?: string;
      }
    ): Promise<AssetRecord> => {
      if (!isValidMediaFile(file.name, file.type)) {
        throw new Error(
          `Unsupported file format (${file.name}). Supported: JPG, JPEG, PNG, WEBP, MP4, MOV, MP3, WAV, PDF, TXT, MD, JSON.`
        );
      }

      const id = createId('asset');
      const inferredCategory: AssetCategory =
        options?.category ||
        (file.type.startsWith('video/')
          ? 'Generated videos'
          : file.type.startsWith('audio/')
          ? 'Audio'
          : 'Miscellaneous');

      const record: AssetRecord = {
        id,
        filename: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        category: inferredCategory,
        projectId: options?.projectId,
        tags: options?.tags || [],
        notes: options?.notes || '',
        uploadDate: new Date().toISOString(),
      };

      await saveAssetBlob(id, file);
      await putInStore('assets_meta', record);

      const url = URL.createObjectURL(file);
      objectUrlsRef.current.set(id, url);
      setAssetUrlMap((prev) => ({ ...prev, [id]: url }));
      setAssetsMeta((prev) => [record, ...prev]);

      const quota = await getStorageQuotaInfo();
      setStorageQuota(quota);
      if (quota.supported && quota.percentUsed >= 80) {
        await addAppNotification(
          'Browser storage approaching limit',
          `Local browser storage is at ${quota.percentUsed}%. Export a workspace backup and archive older files.`,
          'warning',
          '/workspace/assets'
        );
      }

      notify(`Uploaded ${file.name}`, 'success');
      return record;
    },
    [addAppNotification, notify]
  );

  const updateAssetMeta = useCallback(
    async (asset: AssetRecord) => {
      await putInStore('assets_meta', asset);
      setAssetsMeta((prev) => prev.map((a) => (a.id === asset.id ? asset : a)));
      notify(`Updated ${asset.filename}`, 'success');
    },
    [notify]
  );

  const deleteAsset = useCallback(
    async (id: string) => {
      await deleteFromStore('assets_meta', id);
      await deleteAssetBlob(id);
      const url = objectUrlsRef.current.get(id);
      if (url && !url.startsWith('/')) {
        URL.revokeObjectURL(url);
      }
      objectUrlsRef.current.delete(id);
      setAssetUrlMap((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      setAssetsMeta((prev) => prev.filter((a) => a.id !== id));
      await refreshQuota();
      notify('Asset deleted from local vault', 'info');
    },
    [notify, refreshQuota]
  );

  const resolveAssetUrl = useCallback(
    (assetId?: string, fallbackUrl?: string) => {
      if (assetId && assetUrlMap[assetId]) return assetUrlMap[assetId];
      return fallbackUrl;
    },
    [assetUrlMap]
  );

  const downloadAsset = useCallback(
    async (asset: AssetRecord) => {
      let href = asset.sampleUrl || assetUrlMap[asset.id];
      let tempUrl: string | null = null;
      if (!href) {
        const blob = await getAssetBlob(asset.id);
        if (!blob) {
          notify('Media file data not found in browser storage.', 'error');
          return;
        }
        tempUrl = URL.createObjectURL(blob);
        href = tempUrl;
      }
      const a = document.createElement('a');
      a.href = href;
      a.download = asset.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (tempUrl) URL.revokeObjectURL(tempUrl);
    },
    [assetUrlMap, notify]
  );

  // Expenses CRUD
  const saveExpense = useCallback(
    async (
      input: Partial<ExpenseRecord> & { provider: string; cost: number }
    ): Promise<ExpenseRecord> => {
      const now = new Date().toISOString();
      const existing = input.id ? expenses.find((e) => e.id === input.id) : undefined;
      const record: ExpenseRecord = {
        id: existing?.id || input.id || createId('exp'),
        projectId: input.projectId ?? existing?.projectId,
        provider: input.provider.trim(),
        category: input.category ?? existing?.category ?? 'Video Generation',
        cost: Number(input.cost) || 0,
        currency: input.currency ?? existing?.currency ?? settings.preferredCurrency,
        date: input.date ?? existing?.date ?? now.slice(0, 10),
        creditsUsed: Number(input.creditsUsed ?? existing?.creditsUsed ?? 0),
        notes: input.notes ?? existing?.notes ?? '',
        isSample: input.isSample ?? existing?.isSample,
        createdAt: existing?.createdAt || now,
      };
      await putInStore('expenses', record);
      setExpenses((prev) =>
        [record, ...prev.filter((e) => e.id !== record.id)].sort((a, b) =>
          b.date.localeCompare(a.date)
        )
      );
      notify(`Logged ${record.provider} expense`, 'success');
      return record;
    },
    [expenses, notify, settings.preferredCurrency]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      await deleteFromStore('expenses', id);
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      notify('Expense entry deleted', 'info');
    },
    [notify]
  );

  // Templates CRUD
  const saveTemplate = useCallback(
    async (
      input: Partial<TemplateRecord> & { title: string }
    ): Promise<TemplateRecord> => {
      const now = new Date().toISOString();
      const existing = input.id ? templates.find((t) => t.id === input.id) : undefined;
      const record: TemplateRecord = {
        id: existing?.id || input.id || createId('tpl'),
        title: input.title.trim(),
        type: input.type ?? existing?.type ?? 'project',
        category: input.category ?? existing?.category ?? 'Custom',
        description: input.description ?? existing?.description ?? '',
        aspectRatio: input.aspectRatio ?? existing?.aspectRatio ?? '16:9',
        plannedDurationSec:
          input.plannedDurationSec ?? existing?.plannedDurationSec ?? 15,
        defaultShots: input.defaultShots ?? existing?.defaultShots,
        defaultPrompt: input.defaultPrompt ?? existing?.defaultPrompt,
        characterScaffold:
          input.characterScaffold ?? existing?.characterScaffold,
        isBuiltIn: existing?.isBuiltIn ?? false,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
      };
      await putInStore('templates', record);
      setTemplates((prev) => [record, ...prev.filter((t) => t.id !== record.id)]);
      notify(`Saved template "${record.title}"`, 'success');
      return record;
    },
    [notify, templates]
  );

  const duplicateTemplate = useCallback(
    async (id: string): Promise<TemplateRecord | null> => {
      const source = templates.find((t) => t.id === id);
      if (!source) return null;
      return saveTemplate({
        ...source,
        id: undefined,
        title: `${source.title} (Copy)`,
        isBuiltIn: false,
      });
    },
    [saveTemplate, templates]
  );

  const deleteTemplate = useCallback(
    async (id: string) => {
      await deleteFromStore('templates', id);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
      notify('Template deleted', 'info');
    },
    [notify]
  );

  const applyTemplateToProject = useCallback(
    async (templateId: string, customTitle?: string): Promise<Project> => {
      const tpl = templates.find((t) => t.id === templateId);
      if (!tpl) {
        throw new Error('Template not found.');
      }
      const now = new Date().toISOString();
      const proj = await saveProject({
        title: customTitle?.trim() || `${tpl.title} Project`,
        description: tpl.description,
        category:
          tpl.category === 'Advertisement' ||
          tpl.category === 'Documentary' ||
          tpl.category === 'Short Film' ||
          tpl.category === 'Social Media Video'
            ? tpl.category
            : 'Custom',
        aspectRatio: tpl.aspectRatio,
        plannedDurationSec: tpl.plannedDurationSec || 15,
        status: 'Planning',
      });

      if (tpl.defaultShots && tpl.defaultShots.length > 0) {
        let cursor = 0;
        const seededShots: Shot[] = tpl.defaultShots.map((s, idx) => {
          const start = cursor;
          const end = cursor + s.plannedDurationSec;
          cursor = end;
          return {
            id: createId('shot'),
            projectId: proj.id,
            orderIndex: idx,
            shotNumber: String(idx + 1).padStart(2, '0'),
            title: s.title,
            description: s.description,
            startTimeSec: start,
            endTimeSec: end,
            plannedDurationSec: s.plannedDurationSec,
            mainPrompt: s.mainPrompt,
            negativePrompt: s.negativePrompt,
            provider: '',
            modelVersion: '',
            settings: '',
            aspectRatio: tpl.aspectRatio,
            resolution: tpl.aspectRatio === '9:16' ? '1080x1920' : '1920x1080',
            frameRate: '24',
            seed: '',
            generationDate: now.slice(0, 10),
            cost: 0,
            currency: settings.preferredCurrency,
            notes: '',
            characterIds: [],
            styleIds: [],
            locationIds: [],
            status: 'Planned',
            createdAt: now,
            updatedAt: now,
          };
        });
        await putManyInStore('shots', seededShots);
        setShots((prev) => [...prev, ...seededShots]);
      }

      notify(`Created "${proj.title}" from template`, 'success');
      return proj;
    },
    [notify, saveProject, settings.preferredCurrency, templates]
  );

  // Backup & ZIP Export/Import
  const downloadWorkspaceBackup = useCallback(async () => {
    const backup = await exportWorkspaceJSON();
    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `takelog-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    await addAppNotification(
      'Workspace backup exported',
      `Exported ${backup.projects.length} projects and ${backup.prompts.length} prompts to JSON.`,
      'success'
    );
    notify('Workspace JSON backup downloaded', 'success');
  }, [addAppNotification, notify]);

  const restoreWorkspaceBackup = useCallback(
    async (file: File, mode: 'merge' | 'replace'): Promise<ImportReport> => {
      const text = await file.text();
      const report = await importWorkspaceJSON(text, mode);
      await refreshWorkspace();
      await addAppNotification(
        'Workspace backup restored',
        `Imported ${report.importedProjects} projects, ${report.importedShots} shots, ${report.importedPrompts} prompts (${report.skippedDuplicates} duplicates skipped).`,
        'success'
      );
      notify('Workspace backup restored', 'success');
      return report;
    },
    [addAppNotification, notify, refreshWorkspace]
  );

  const downloadProjectZip = useCallback(
    async (projectId: string) => {
      const { blob, filename } = await exportProjectZIP(projectId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await addAppNotification(
        'Project package exported',
        `Downloaded ${filename} with metadata and associated local media.`,
        'success'
      );
      notify(`Exported ${filename}`, 'success');
    },
    [addAppNotification, notify]
  );

  const importProjectArchive = useCallback(
    async (file: File) => {
      const result = await importProjectZIP(file);
      await refreshWorkspace();
      await addAppNotification(
        'Project imported',
        `Imported "${result.project.title}" with ${result.report.importedShots} shots and ${result.report.importedAssets} media files.`,
        'success',
        `/workspace/projects/view?id=${result.project.id}`
      );
      notify(`Imported "${result.project.title}"`, 'success');
      return result;
    },
    [addAppNotification, notify, refreshWorkspace]
  );

  const hasSampleData = useMemo(
    () =>
      projects.some((p) => p.isSample || p.id.startsWith('sample_')) ||
      characters.some((c) => c.isSample || c.id.startsWith('sample_')) ||
      prompts.some((p) => p.isSample || p.id.startsWith('sample_')),
    [characters, projects, prompts]
  );

  const value: WorkspaceContextValue = {
    isLoading,
    loadError,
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
    storageQuota,
    hasSampleData,
    assetUrlMap,
    refreshWorkspace,
    refreshQuota,
    notify,
    addAppNotification,
    markAllNotificationsRead,
    clearNotifications,
    updateSettings,
    setTheme,
    setPreferredCurrency,
    completeOnboarding,
    loadSampleData,
    removeSampleData,
    clearAllData,
    saveProject,
    duplicateProject,
    deleteProject,
    saveShot,
    duplicateShot,
    deleteShot,
    reorderProjectShots,
    saveTake,
    decideTake,
    deleteTake,
    saveCharacter,
    deleteCharacter,
    saveStyle,
    deleteStyle,
    saveLocation,
    deleteLocation,
    savePrompt,
    duplicatePrompt,
    togglePromptFavorite,
    deletePrompt,
    uploadAssetFile,
    updateAssetMeta,
    deleteAsset,
    resolveAssetUrl,
    downloadAsset,
    saveExpense,
    deleteExpense,
    saveTemplate,
    duplicateTemplate,
    deleteTemplate,
    applyTemplateToProject,
    downloadWorkspaceBackup,
    restoreWorkspaceBackup,
    downloadProjectZip,
    importProjectArchive,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-none rounded-xl border px-4 py-2 text-xs font-medium shadow-lg backdrop-blur-md transition-all ${
              toast.tone === 'error'
                ? 'border-red-500/30 bg-red-950/90 text-red-100'
                : toast.tone === 'success'
                ? 'border-violet-500/30 bg-[#191B21]/95 text-[#F3F4F6]'
                : 'border-black/10 dark:border-white/10 bg-white/95 dark:bg-[#191B21]/95 text-[#101114] dark:text-[#F3F4F6]'
            }`}
          >
            {toast.text}
          </div>
        ))}
      </div>
    </WorkspaceContext.Provider>
  );
}
