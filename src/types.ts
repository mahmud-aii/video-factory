export type TextDirection = 'rtl' | 'ltr';

export type BrandTierBadges = {
  START: string;
  BUSINESS: string;
  ENTERPRISE: string;
};

export type BrandPaletteTokens = {
  canvasBg?: string;
  darkSurface?: string;
  reelCoverBg?: string;
  directOfferBg?: string;
  elevatedSurface?: string;
  border?: string;
  iceWhiteText?: string;
  mutedText?: string;
  signalDark?: string;
  signalLightText?: string;
  signalLightGraphic?: string;
  violetDark?: string;
  violetLight?: string;
  reelCampaignPurple?: string;
  ctaAuroraGradient?: string;
  ctaText?: string;
  whatsappActionGreen?: string;
  tierBadges?: BrandTierBadges;
  calmPurpleCampaign?: {
    base: string;
    accent: string;
  };
};

export type BrandConfig = {
  name: string;
  dir: TextDirection;
  fontFamily: string;
  bg: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  logoPath: string;
  mutedText?: string;
  handle?: string;
  arabicName?: string;
  copyName?: string;
  logoWordmark?: string;
  bilingualName?: string;
  domain?: string;
  phone?: string;
  whatsapp?: string;
  taglineAr?: string;
  descriptorAr?: string;
  fontArabic?: string;
  fontLatin?: string;
  fontMono?: string;
  letterSpacing?: string;
  border?: string;
  ctaGradient?: string;
  ctaTextColor?: string;
  whatsappGreen?: string;
  palette?: BrandPaletteTokens;
};

export type StylePacingConfig = {
  style?: 'snappy' | 'balanced' | 'editorial' | string;
  defaultFps?: number;
  minSceneSeconds?: number;
  breathingRoomSeconds?: number;
};

export type StyleSafeZonesConfig = {
  top?: number;
  bottom?: number;
  horizontal?: number;
  topPx?: number;
  bottomPx?: number;
  horizontalPx?: number;
};

export type StylePresetConfig = {
  description?: string;
  canvasBg: string;
  coverBg?: string;
  darkSurface?: string;
  elevatedSurface?: string;
  border?: string;
  primarySignal?: string;
  controlledViolet?: string;
  campaignPurple?: string;
  campaignPurpleHighlight?: string;
  accent?: string;
  signalText?: string;
  signalGraphic?: string;
  violetText?: string;
  text?: string;
  mutedText?: string;
};

export type StyleRules = {
  pacing?: string | StylePacingConfig;
  maxWordsPerHeadline?: number;
  safeZones?: StyleSafeZonesConfig;
  transitionStyle?: 'spring-cut' | 'slide-up' | 'fade-scale';
  rtlLetterSpacing?: '0px';
  rtlRules?: {
    letterSpacing?: string;
    noIconRotation?: boolean;
    arabicBrandSpelling?: string;
    requireTwoWordArabicName?: boolean;
    ltrIsolationTag?: string;
    canonicalPhoneLtr?: string;
    canonicalDomainLtr?: string;
  };
  typographyRules?: {
    arabicFont?: string;
    allowedTajawalWeights?: number[];
    forbidSyntheticWeights?: boolean;
    latinFont?: string;
    monoFont?: string;
    numericVariant?: string;
    rtlLetterSpacing?: '0px';
  };
  captionStyle?: {
    wordsPerChunk?: number;
    bottomOffset?: number;
    fontSize?: number;
    highlightActiveWord?: boolean;
    rtlLetterSpacing?: '0px';
  };
  auroraMaxAreaPct?: number;
  auroraAllowedTargets?: string[];
  forbidFullFrameAurora?: boolean;
  noWhiteBoxBehindLogo?: boolean;
  noTinySloganInSmallLockups?: boolean;
  noCircularLogoCrop?: boolean;
  noFuzzyLogoGlow?: boolean;
  accentMaxUsagePercent?: number;
  visualModestyRules?: {
    photographyStyle?: string;
    attire?: string;
    hijabStandard?: string;
    forbid3dCartoonPeople?: boolean;
    stockQueryLanguage?: string;
    preferFacelessWorkspace?: boolean;
  };
  visualPresets?: Record<string, StylePresetConfig>;
  visualNotes?: string[];
  visualCompliance?: string;
  brandSpecificNotes?: string;
};

export type CaptionWord = {
  word: string;
  start: number;
  end: number;
};

export type AudioConfig = {
  voicePath?: string;
  bgmPath?: string;
  bgmVolume?: number;
  transitionSfxPath?: string;
  fallbackSeconds: number;
};

export type CaptionsConfig = {
  enabled: boolean;
  language?: string;
  wordsPerChunk?: number;
};

export type StockOrientation = 'portrait' | 'landscape' | 'square';

export type BaseScene = {
  id?: string;
  weight: number;
};

export type HookScene = BaseScene & {
  type: 'hook';
  badge?: string;
  headline: string;
  subtext?: string;
  icon?: string;
};

export type StatScene = BaseScene & {
  type: 'stat';
  value?: number;
  number?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  label: string;
  sublabel?: string;
  icon?: string;
};

export type BrollTextScene = BaseScene & {
  type: 'broll_text';
  videoPath?: string;
  stockQuery?: string;
  stockOrientation?: StockOrientation;
  tag?: string;
  headline: string;
  subtext?: string;
  overlayOpacity?: number;
  icon?: string;
};

export type ImageTextScene = BaseScene & {
  type: 'image_text';
  imagePath?: string;
  stockQuery?: string;
  stockOrientation?: StockOrientation;
  zoom?: 'in' | 'out';
  tag?: string;
  headline: string;
  subtext?: string;
  overlayOpacity?: number;
  icon?: string;
};

export type ComparisonSide = {
  label?: string;
  title?: string;
  points?: string[];
  items?: string[];
};

export type ComparisonScene = BaseScene & {
  type: 'comparison';
  eyebrow?: string;
  headline?: string;
  before?: ComparisonSide;
  after?: ComparisonSide;
  left?: ComparisonSide;
  right?: ComparisonSide;
  leftLabel?: string;
  leftTitle?: string;
  leftPoints?: string[];
  leftItems?: string[];
  rightLabel?: string;
  rightTitle?: string;
  rightPoints?: string[];
  rightItems?: string[];
};

export type UiCardItem = {
  title: string;
  detail?: string;
  status?: string;
  icon?: string;
};

export type UiCardScene = BaseScene & {
  type: 'ui_card';
  variant?: 'saas' | 'whatsapp';
  appName?: string;
  title?: string;
  badge?: string;
  timestamp?: string;
  headerTitle?: string;
  icon?: string;
  items?: Array<string | UiCardItem>;
};

export type WhatsappChatMessage = {
  sender: 'client' | 'bot';
  text: string;
  time?: string;
};

export type WhatsappChatScene = BaseScene & {
  type: 'whatsapp_chat';
  contactName?: string;
  messages?: WhatsappChatMessage[];
};

export type BarChartDatum = {
  label: string;
  value: number;
  displayValue?: string;
  highlight?: boolean;
};

export type BarChartScene = BaseScene & {
  type: 'bar_chart';
  title?: string;
  bars?: BarChartDatum[];
};

export type TimelineStepItem = {
  number: string;
  title: string;
  subtitle?: string;
  icon?: string;
};

export type TimelineStepsScene = BaseScene & {
  type: 'timeline_steps';
  title?: string;
  icon?: string;
  steps?: TimelineStepItem[];
};

export type CtaScene = BaseScene & {
  type: 'cta';
  eyebrow?: string;
  headline: string;
  subtext?: string;
  ctaText: string;
  footerText?: string;
  icon?: string;
};

export type MetricGridItem = {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  label: string;
  icon?: string;
  highlight?: boolean;
};

export type MetricGridScene = BaseScene & {
  type: 'metric_grid';
  title: string;
  badge?: string;
  icon?: string;
  metrics: MetricGridItem[];
};

export type ProcessFlowNode = {
  label: string;
  detail?: string;
  icon?: string;
};

export type ProcessFlowScene = BaseScene & {
  type: 'process_flow';
  title: string;
  badge?: string;
  icon?: string;
  nodes: ProcessFlowNode[];
};

export type QuoteSpotlightScene = BaseScene & {
  type: 'quote_spotlight';
  quote: string;
  author: string;
  role?: string;
  rating?: number;
  icon?: string;
};

export type SplitRevealScene = BaseScene & {
  type: 'split_reveal';
  title?: string;
  beforeLabel: string;
  beforeText: string;
  afterLabel: string;
  afterText: string;
  icon?: string;
};

export type FeatureChecklistItem = {
  text: string;
  subtext?: string;
  icon?: string;
};

export type FeatureChecklistScene = BaseScene & {
  type: 'feature_checklist';
  title: string;
  badge?: string;
  icon?: string;
  items: FeatureChecklistItem[];
};

export type SceneItem =
  | HookScene
  | StatScene
  | BrollTextScene
  | ImageTextScene
  | ComparisonScene
  | UiCardScene
  | WhatsappChatScene
  | BarChartScene
  | TimelineStepsScene
  | CtaScene
  | MetricGridScene
  | ProcessFlowScene
  | QuoteSpotlightScene
  | SplitRevealScene
  | FeatureChecklistScene;

export type SceneConfig = SceneItem;

export type VideoJob = {
  id: string;
  enabled?: boolean;
  title?: string;
  caption?: string;
  brandOverride?: Partial<BrandConfig>;
  audio: AudioConfig;
  captions?: CaptionsConfig;
  scenes: SceneItem[];
};

export type BatchSettings = {
  fps?: number;
  width?: number;
  height?: number;
  skipExisting?: boolean;
  concurrency?: number;
  defaultLanguage?: string;
};

export type BatchConfig = {
  settings: BatchSettings;
  videos: VideoJob[];
};

export type ResolvedAssets = {
  hasLogo: boolean;
  hasVoice: boolean;
  hasBgm: boolean;
  hasTransitionSfx: boolean;
  validVideos: string[];
  validImages: string[];
};

export type AssetAvailability = ResolvedAssets;

export type FactoryVideoProps = {
  brandSlug: string;
  brand: BrandConfig;
  styleRules?: StyleRules;
  job: VideoJob;
  resolvedAssets: ResolvedAssets;
  captionWords: CaptionWord[];
};
