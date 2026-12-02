export type ThemeMode = 'dark' | 'light';

export type ProjectCategory =
  | 'Advertisement'
  | 'YouTube Video'
  | 'Documentary'
  | 'Short Film'
  | 'Social Media Video'
  | 'Music Video'
  | 'Custom';

export type TargetPlatform = 'YouTube' | 'TikTok' | 'Instagram' | 'Facebook' | 'Other';

export type AspectRatioOption = '16:9' | '9:16' | '1:1' | '4:5' | 'Custom';

export type ProjectStatus =
  | 'Planning'
  | 'In Production'
  | 'Review'
  | 'Completed'
  | 'Archived';

export type ShotStatus =
  | 'Planned'
  | 'Ready to Generate'
  | 'Generated'
  | 'In Review'
  | 'Approved'
  | 'Rejected';

export type TakeStatus = 'Generated' | 'In Review' | 'Approved' | 'Rejected';

export type PromptCategory =
  | 'Video Generation'
  | 'Image References'
  | 'Character Consistency'
  | 'Camera Movement'
  | 'Cinematography'
  | 'Lighting'
  | 'Environment'
  | 'Animation'
  | 'Transitions'
  | 'General';

export type AssetCategory =
  | 'Character references'
  | 'Location references'
  | 'Style references'
  | 'Generated videos'
  | 'Thumbnails'
  | 'Audio'
  | 'Miscellaneous';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD';

export interface Project {
  id: string;
  title: string;
  thumbnailAssetId?: string;
  thumbnailUrl?: string;
  description: string;
  category: ProjectCategory;
  targetPlatform: TargetPlatform;
  aspectRatio: AspectRatioOption;
  customAspectRatio?: string;
  plannedDurationSec: number;
  status: ProjectStatus;
  tags: string[];
  notes: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Shot {
  id: string;
  projectId: string;
  orderIndex: number;
  shotNumber: string;
  title: string;
  description: string;
  startTimeSec: number;
  endTimeSec: number;
  plannedDurationSec: number;
  mainPrompt: string;
  negativePrompt: string;
  provider: string;
  modelVersion: string;
  settings: string;
  aspectRatio: AspectRatioOption;
  resolution: string;
  frameRate: string;
  seed: string;
  generationDate: string;
  cost: number;
  currency: CurrencyCode;
  notes: string;
  characterIds: string[];
  styleIds: string[];
  locationIds: string[];
  attachedAssetId?: string;
  thumbnailAssetId?: string;
  thumbnailUrl?: string;
  status: ShotStatus;
  approvedTakeId?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Take {
  id: string;
  shotId: string;
  projectId: string;
  takeNumber: number;
  label: string;
  prompt: string;
  negativePrompt: string;
  provider: string;
  modelVersion: string;
  settings: string;
  seed: string;
  cost: number;
  currency: CurrencyCode;
  notes: string;
  attachedAssetId?: string;
  thumbnailAssetId?: string;
  thumbnailUrl?: string;
  status: TakeStatus;
  isSelected: boolean;
  isSample?: boolean;
  createdAt: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  referenceAssetIds: string[];
  referenceUrls: string[];
  physicalAppearance: string;
  ageRange: string;
  clothingAndAccessories: string;
  hairAndDetails: string;
  personality: string;
  voiceDescription: string;
  bodyLanguage: string;
  consistencyInstructions: string;
  neverChangeRules: string;
  notes: string;
  tags: string[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StyleRecord {
  id: string;
  name: string;
  visualDescription: string;
  colorPalette: string;
  lighting: string;
  cameraPreferences: string;
  renderingStyle: string;
  texture: string;
  consistencyInstructions: string;
  referenceAssetIds: string[];
  referenceUrls: string[];
  linkedProjectIds: string[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LocationRecord {
  id: string;
  name: string;
  environmentDescription: string;
  settingType: 'Interior' | 'Exterior' | 'Interior/Exterior';
  lightingConditions: string;
  backgroundDetails: string;
  weather: string;
  cameraPerspective: string;
  continuityRules: string;
  referenceAssetIds: string[];
  referenceUrls: string[];
  linkedProjectIds: string[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersion {
  version: number;
  prompt: string;
  negativePrompt: string;
  provider: string;
  notes: string;
  savedAt: string;
}

export interface PromptRecord {
  id: string;
  title: string;
  category: PromptCategory;
  fullPrompt: string;
  negativePrompt: string;
  provider: string;
  projectId?: string;
  tags: string[];
  notes: string;
  isFavorite: boolean;
  versions: PromptVersion[];
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AssetRecord {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  category: AssetCategory;
  projectId?: string;
  tags: string[];
  notes: string;
  uploadDate: string;
  sampleUrl?: string;
  isSample?: boolean;
}

export interface ExpenseRecord {
  id: string;
  projectId?: string;
  provider: string;
  category: string;
  cost: number;
  currency: CurrencyCode;
  date: string;
  creditsUsed: number;
  notes: string;
  isSample?: boolean;
  createdAt: string;
}

export interface TemplateShotScaffold {
  title: string;
  description: string;
  plannedDurationSec: number;
  mainPrompt: string;
  negativePrompt: string;
}

export interface TemplateRecord {
  id: string;
  title: string;
  type: 'project' | 'character' | 'prompt';
  category: string;
  description: string;
  aspectRatio: AspectRatioOption;
  plannedDurationSec: number;
  defaultShots?: TemplateShotScaffold[];
  defaultPrompt?: {
    title: string;
    category: PromptCategory;
    fullPrompt: string;
    negativePrompt: string;
    provider: string;
  };
  characterScaffold?: {
    ageRange: string;
    physicalAppearance: string;
    clothingAndAccessories: string;
    hairAndDetails: string;
    consistencyInstructions: string;
    neverChangeRules: string;
  };
  isBuiltIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
  createdAt: string;
  href?: string;
}

export interface AdSenseConfig {
  publisherId: string;
  landingUnitId: string;
  resourcesUnitId: string;
  articleUnitId: string;
}

export interface ConsentSettings {
  consentConfigured: boolean;
  allowNecessaryStorage: boolean;
  allowAdPersonalization: boolean;
  updatedAt?: string;
}

export interface WorkspaceSettings {
  id: 'default';
  workspaceName: string;
  creatorName: string;
  preferredCurrency: CurrencyCode;
  theme: ThemeMode;
  onboardingCompleted: boolean;
  sidebarCollapsed: boolean;
  adsense: AdSenseConfig;
  consent: ConsentSettings;
  notifications: AppNotification[];
}

export interface WorkspaceBackup {
  schemaVersion: number;
  app: 'TAKELOG';
  exportedAt: string;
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
  settings?: Partial<WorkspaceSettings>;
}

export interface ProjectExportManifest {
  schemaVersion: number;
  app: 'TAKELOG';
  type: 'project-package';
  exportedAt: string;
  project: Project;
  shots: Shot[];
  takes: Take[];
  characters: CharacterProfile[];
  styles: StyleRecord[];
  locations: LocationRecord[];
  prompts: PromptRecord[];
  expenses: ExpenseRecord[];
  assetsMeta: AssetRecord[];
}
