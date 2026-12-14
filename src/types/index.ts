export type UserRole =
  | 'superadmin' | 'analyzer' | 'school_student' | 'university_student' | 'user'
  | 'investor';

export type ProblemStatus =
  | 'pending' | 'open' | 'under_review' | 'resolved' | 'rejected';

export type ProblemSort = 'newest' | 'popular' | 'most_viewed';

export type SolutionStatus = 'pending' | 'accepted' | 'rejected';

export type StartupStatus = 'draft' | 'published' | 'archived';

export type StartupVisibility = 'public' | 'private';

export type PlatformType =
  | 'android' | 'ios' | 'website' | 'telegram_bot' | 'other';

export type StartupSort =
  | 'newest' | 'popular' | 'featured' | 'alphabetical' | 'top_rated';

export type LeaderboardPeriod = 'all' | 'year' | 'month' | 'week';

export type ReportTargetType = 'startup' | 'message' | 'problem' | 'solution' | 'user';
export type ReportReason =
  | 'spam' | 'inappropriate' | 'harassment' | 'hate_speech' | 'sexual_content'
  | 'violence' | 'misinformation' | 'scam' | 'copyright' | 'duplicate'
  | 'not_working' | 'low_quality' | 'offensive' | 'other';

/* ── API envelopes ────────────────────────────────────────────── */
export interface ApiEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: unknown };
  path: string;
  timestamp: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/* ── Entities ─────────────────────────────────────────────────── */
export type PublicAuthor = Pick<User, 'id' | 'fullName' | 'role'> & {
  username?: string | null;
  avatarUrl?: string | null;
  /** Tasdiqlangan hisob — ism yonida galochka (faqat superadmin qo'yadi) */
  isVerified?: boolean;
};

export interface User {
  id: string;
  username: string | null;
  fullName: string;
  /**
   * `null` — hisob Telegram orqali ochilgan (emailsiz, parolsiz).
   * Invariant (backend): email bor ⇔ parol bilan kirish mumkin.
   */
  email: string | null;
  role: UserRole;
  isEmailVerified: boolean;
  isActive: boolean;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  links: string[];
  followerCount: number;
  followingCount: number;
  /** Asoschi (Founder) tamg'asi — kamida bitta startap joylagan, doimiy */
  isFounder?: boolean;
  founderSince?: string | null;
  founderVoteCount?: number;
  /** Tasdiqlangan hisob — galochka (faqat superadmin qo'yadi/oladi) */
  isVerified?: boolean;
  verifiedAt?: string | null;
  age: number | null;
  region: string | null;
  district: string | null;
  school: string | null;
  grade: number | null;
  university: string | null;
  course: number | null;
  /** Ulangan Telegram (Sozlamalar → Telegram). `telegramId` ATAYLAB yo'q. */
  telegramUsername?: string | null;
  telegramLinkedAt?: string | null;
  /** Ulangan Google (Sozlamalar → Google). `googleId` ATAYLAB yo'q. */
  googleEmail?: string | null;
  googleLinkedAt?: string | null;
  /**
   * Parol bilan kirish imkoni bormi (`/users/me` da keladi). `false` —
   * hisob Google/Telegram orqali ochilgan: Sozlamalarda «Parolni
   * o'zgartirish» emas, «Parol o'rnatish» ko'rsatiladi.
   */
  hasPassword?: boolean;
  createdAt: string;
}

/* ── Social: profil, qidiruv, follow ──────────────────────────── */
export interface PublicUserCard {
  id: string;
  username: string | null;
  fullName: string;
  headline: string | null;
  avatarUrl: string | null;
  role: UserRole;
  followerCount: number;
  isFollowedByMe: boolean;
  /** Asoschi (Founder) tamg'asi */
  isFounder?: boolean;
  /** Tasdiqlangan hisob — galochka */
  isVerified?: boolean;
}

export interface PublicProfile {
  id: string;
  username: string | null;
  fullName: string;
  role: UserRole;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  links: string[];
  region: string | null;
  followerCount: number;
  followingCount: number;
  /** Asoschi (Founder) tamg'asi — doimiy */
  isFounder: boolean;
  founderSince: string | null;
  founderVoteCount: number;
  /** Joriy foydalanuvchi bu asoschiga ovoz berganmi */
  founderVotedByMe: boolean;
  /** Tasdiqlangan hisob — galochka */
  isVerified?: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  isMe: boolean;
  isFollowing: boolean;
  isFollowedBy: boolean;
}

/** Asoschilar liderbordi elementi */
export interface FounderEntry extends PublicUserCard {
  rank: number;
  isFounder: true;
  founderVoteCount: number;
  founderSince: string | null;
  startupCount: number;
  votedByMe: boolean;
}

/* ── Chat ─────────────────────────────────────────────────────── */
export type ConversationType = 'direct' | 'group';
export type MessageType =
  | 'text' | 'image' | 'video' | 'voice' | 'round_video' | 'file' | 'system';

export interface ChatUserMini {
  id: string;
  username: string | null;
  fullName: string;
  avatarUrl: string | null;
  /** Tasdiqlangan hisob — galochka */
  isVerified?: boolean;
  lastSeenAt?: string | null;
}

export interface MessageAttachment {
  url: string;
  type: MessageType;
  mimeType: string;
  size: number;
  name?: string | null;
  durationSec?: number | null;
  width?: number | null;
  height?: number | null;
  waveform?: number[] | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  type: MessageType;
  content: string | null;
  attachments: MessageAttachment[];
  createdAt: string;
  editedAt: string | null;
  isDeleted: boolean;
  sender: ChatUserMini | null;
  replyTo: {
    id: string;
    type: MessageType;
    content: string | null;
    senderName: string | null;
  } | null;
  clientId?: string;
  /** Optimistik UI uchun mahalliy holat */
  pending?: boolean;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  title: string | null;
  avatarUrl: string | null;
  slug: string | null;
  username?: string | null;
  isPublic: boolean;
  description: string | null;
  participantCount: number;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  unreadCount: number;
  myRole: string | null;
  /** Oddiy a'zolar uchun taqiqlangan xabar turlari (default []) */
  blockedMessageTypes: MessageType[];
  otherUser: ChatUserMini | null;
}

export interface PublicGroup {
  id: string;
  title: string | null;
  slug: string | null;
  username?: string | null;
  avatarUrl: string | null;
  description: string | null;
  participantCount: number;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  /** Joriy foydalanuvchi a'zomi (autentifikatsiya bo'lsa) */
  isMember?: boolean;
  /** Guruh yaratuvchisi (admin ro'yxatida keladi) */
  createdById?: string | null;
  createdBy?: ChatUserMini | null;
}

export interface Comment {
  id: string;
  content: string;
  links: string[];
  authorId: string | null;
  author: PublicAuthor | null;
  problemId: string;
  createdAt: string;
}

export interface Solution {
  id: string;
  fullName: string;
  content: string;
  presentationUrl: string | null;
  videoUrl: string | null;
  /** LEGACY: moderatsiya bekor qilingan — UI'da ko'rsatilmaydi */
  status: SolutionStatus;
  /** LEGACY: moderatsiya davridan qolgan — UI'da ko'rsatilmaydi */
  analyzerNote: string | null;
  /** "Foydali" deb belgilaganlar soni */
  helpfulCount: number;
  /** Joriy foydalanuvchi foydali deganmi (auth bo'lsa) */
  helpfulByMe?: boolean;
  problemId: string;
  submittedById: string | null;
  submittedBy: PublicAuthor | null;
  problem?: Pick<Problem, 'id' | 'title' | 'status'>;
  /** Yechim sifatida biriktirilgan startap (published+public bo'lsa keladi) */
  startupId?: string | null;
  startup?: Pick<
    Startup,
    | 'id' | 'title' | 'slug' | 'tagline' | 'logoUrl' | 'coverUrl'
    | 'category' | 'ratingAvg' | 'ratingCount' | 'likeCount' | 'viewCount'
  > | null;
  createdAt: string;
  updatedAt: string;
}

export interface Problem {
  id: string;
  title: string;
  description: string;
  category: string | null;
  imageUrls: string[];
  videoUrls: string[];
  status: ProblemStatus;
  submittedById: string | null;
  analyzerId: string | null;
  analyzerNote: string | null;
  viewCount: number;
  likeCount: number;
  likedByMe?: boolean;
  submittedBy: PublicAuthor | null;
  analyzer?: PublicAuthor | null;
  comments?: Comment[];
  solutions?: Solution[];
  createdAt: string;
  updatedAt: string;
}

/* ── Polls (startaplar ovoz berish) ───────────────────────────── */
export type PollStatus = 'active' | 'closed';

export interface PollStartup {
  id: string;
  slug: string;
  title: string;
  tagline: string | null;
  description: string;
  logoUrl: string | null;
  coverUrl: string | null;
  videoUrl: string | null;
  category: string | null;
  tags: string[];
  platforms: StartupPlatform[];
  ratingAvg: number;
  ratingCount: number;
  viewCount: number;
}

export interface PollOption {
  id: string;
  voteCount: number;
  percent: number;
  startup: PollStartup | null;
}

export interface Poll {
  id: string;
  question: string;
  description: string | null;
  status: PollStatus;
  isClosed: boolean;
  endsAt: string | null;
  totalVotes: number;
  createdAt: string;
  myVotedOptionId: string | null;
  options: PollOption[];
}

/* ── Startups ─────────────────────────────────────────────────── */
export interface StartupPlatform {
  type: PlatformType;
  url: string;
  label?: string | null;
  iconUrl?: string | null;
}

export interface Startup {
  id: string;
  title: string;
  slug: string;
  tagline: string | null;
  description: string;
  coverUrl: string | null;
  logoUrl: string | null;
  videoUrl: string | null;
  category: string | null;
  region: string | null;
  district: string | null;
  tags: string[];
  platforms: StartupPlatform[];
  status: StartupStatus;
  visibility: StartupVisibility;
  isFeatured: boolean;
  sortOrder: number;
  viewCount: number;
  clickCount: number;
  likeCount: number;
  bookmarkCount: number;
  ratingAvg: number;
  ratingCount: number;
  /** Joriy foydalanuvchi yoqtirganmi (auth bo'lsa) */
  likedByMe?: boolean;
  /** Joriy foydalanuvchi saqlaganmi (auth bo'lsa) */
  bookmarkedByMe?: boolean;
  foundedYear: number | null;
  teamName: string | null;

  /* ── Investorlar uchun (barchasi IXTIYORIY) ──────────────── */
  stage: StartupStage | null;
  businessModel: BusinessModel | null;
  needs: VentureNeed[];
  isSeekingInvestment: boolean;
  askAmountMin: number | null;
  askAmountMax: number | null;
  teamSize: number | null;
  monthlyRevenue: number | null;
  monthlyActiveUsers: number | null;
  payingCustomers: number | null;
  problemStatement: string | null;
  targetAudience: string | null;
  traction: string | null;
  /** 0–100: profil qanchalik to'ldirilgan (faqat rag'bat uchun) */
  profileCompleteness: number;

  createdById: string | null;
  createdBy?: PublicAuthor | null;
  createdAt: string;
  updatedAt: string;
}

export interface StartupReview {
  id: string;
  rating: number;
  comment: string | null;
  userId: string;
  startupId: string;
  user?: PublicAuthor | null;
  startup?: Pick<Startup, 'id' | 'title' | 'slug' | 'logoUrl'> | null;
  createdAt: string;
  updatedAt: string;
}

/* ── Reyting taxtasi (IMDB uslubidagi Bayes vaznli reyting) ───── */
export interface LeaderboardEntry extends Startup {
  /** 1-dan boshlanadigan reyting o'rni */
  rank: number;
  /** Bayes (vaznli) reyting bali — 0–5 */
  score: number;
  /** Ushbu taxtada hisobga olingan o'rtacha reyting (davrga bog'liq) */
  leaderboardRating: number;
  /** Ushbu taxtada hisobga olingan ovozlar (sharhlar) soni */
  leaderboardVotes: number;
  /** O'rin o'zgarishi (oldingi − joriy). + ko'tarildi, − tushdi, null yangi */
  rankDelta: number | null;
}

export interface LeaderboardFormula {
  /** Global o'rtacha reyting (C) */
  c: number;
  /** Bayes silliqlash konstantasi (m) */
  m: number;
  period: LeaderboardPeriod;
  minVotes: number;
}

export interface LeaderboardMeta extends PaginationMeta {
  formula: LeaderboardFormula;
}

export interface LeaderboardResponse {
  data: LeaderboardEntry[];
  meta: LeaderboardMeta;
}

/** Havoladan avtomatik olingan rasm (bizning storage'ga ko'chirilgan). */
export interface ImportedImage {
  url: string;
  /** `false` — asl (tashqi) havola: storage vaqtincha ishlamagan. */
  stored: boolean;
  width: number | null;
  height: number | null;
}

/** `POST /startups/link-metadata` javobi — muqova va logo avtomatik topiladi. */
export interface LinkMetadata {
  url: string;
  detectedType: PlatformType;
  /** Metadata qaysi manbadan olingani (foydalanuvchiga ko'rsatiladi). */
  source: 'appstore' | 'playstore' | 'telegram' | 'website' | 'none';
  title: string | null;
  tagline: string | null;
  /** Manbaning O'Z to'liq tavsifi (AI qayta yozmaydi — asl matn). */
  description: string | null;
  cover: ImportedImage | null;
  logo: ImportedImage | null;
}

export interface LinkPreview {
  url: string;
  detectedType: PlatformType;
  title: string | null;
  description: string | null;
  image: string | null;
  favicon: string | null;
  siteName: string | null;
}

export interface UploadResult {
  url: string;
  path: string;
  filename: string;
  mimeType: string;
  size: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

/**
 * Kategoriya — startap/muammo kategoriyalari admin paneldan boshqariladi
 * (ilgari `constants.ts` dagi qattiq ro'yxat edi; u endi faqat zaxira).
 */
export type CategoryType = 'startup' | 'problem';

export interface Category {
  id: string;
  type: CategoryType;
  /** Kanonik nom — kontentda va filtrda shu ishlatiladi (o'zgarmaydi) */
  name: string;
  /** Joriy tildagi yorliq (server `Accept-Language` bo'yicha beradi) */
  label?: string;
}

/* ── Notifications ────────────────────────────────────────────── */
export type NotificationType =
  | 'problem_approved'
  | 'problem_rejected'
  | 'solution_accepted'
  | 'solution_rejected'
  | 'new_follower'
  | 'founder_badge'
  | 'account_verified'
  | 'new_message'
  | 'system';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

/* ── Auth ─────────────────────────────────────────────────────── */
export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  message: string;
}

/* ── Telegram orqali kirish ───────────────────────────────────── */
export interface TelegramAuthConfig {
  enabled: boolean;
  botUsername: string | null;
}

export interface TelegramSession {
  sessionId: string;
  /** `https://t.me/<bot>?start=l_<token>` */
  deepLink: string;
  botUsername: string;
  expiresAt: string;
  codeTtlSeconds: number;
}

export type TelegramSessionState = 'pending' | 'code_sent' | 'verified' | 'expired';

export interface TelegramSessionStatus {
  state: TelegramSessionState;
  telegram: { username: string | null; firstName: string | null } | null;
  codeExpiresAt: string | null;
  expiresAt: string | null;
}

export interface TelegramAuthenticated extends LoginResponse {
  status: 'authenticated';
  isNewUser: boolean;
}

export interface TelegramUnlinked {
  status: 'unlinked';
  telegram: { firstName: string; lastName: string | null; username: string | null };
}

export interface TelegramLinked {
  telegramUsername: string | null;
  telegramLinkedAt: string;
  message: string;
}

/* ── Google orqali kirish ─────────────────────────────────────── */
export interface GoogleAuthConfig {
  enabled: boolean;
}

/** Kirish/ro'yxat/ulash muvaffaqiyatli — tokenlar bilan. */
export interface GoogleAuthenticated extends LoginResponse {
  status: 'authenticated';
  /** Hisob SHU oqimda yaratildimi. */
  isNewUser: boolean;
  /** Google mavjud hisobga SHU oqimda ulandimi. */
  linked: boolean;
}

/**
 * Email mos keldi, lekin hisob egaligini PAROL bilan tasdiqlash kerak
 * (bizda email tasdiqlanmagan — "pre-registration hijack" himoyasi).
 */
export interface GoogleLinkRequired {
  status: 'link_required';
  email: string;
  /** Parol qadami uchun bir martalik chek. */
  ticket: string;
  message: string;
}

/** Sozlamalardan ulash tugadi. */
export interface GoogleLinked {
  status: 'linked';
  googleEmail: string;
  googleLinkedAt: string;
  message: string;
}

export type GoogleExchangeResult =
  | GoogleAuthenticated
  | GoogleLinkRequired
  | GoogleLinked;

export interface TokenRefreshResponse {
  accessToken: string;
  refreshToken: string;
  message: string;
}

export interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: User | null;
  pendingEmail: string | null;
  hasHydrated: boolean;
  hydrate: () => void;
  setAuth: (token: string, refreshToken: string, user: User) => void;
  setTokens: (token: string, refreshToken: string) => void;
  setUser: (user: User) => void;
  setPendingEmail: (email: string) => void;
  clearAuth: () => void;
}

export type RegisterType = 'user' | 'school' | 'university';

/* ── Yechim AI ────────────────────────────────────────────────── */

export interface AiStatus {
  enabled: boolean;
  limit: number;
  used: number;
  remaining: number;
  authenticated: boolean;
}

/** AI e'longa tayyorlab bergan muammo qoralamasi (foydalanuvchi tahrirlaydi) */
export interface AiDraft {
  title: string;
  description: string;
  category: string | null;
}

export interface AiMatch {
  startup: Startup;
  /** Nega aynan shu loyiha mos — AI izohi (1 gap) */
  reason: string;
}

export interface AiRelatedProblem {
  id: string;
  title: string;
  solutionCount: number;
}

export interface AiSolveResult {
  queryId: string;
  /** Savol tushgan suhbat (yangi bo'lsa — endi ochilgani) */
  conversationId: string;
  conversationTitle: string;
  question: string;
  answer: string;
  matches: AiMatch[];
  relatedProblems: AiRelatedProblem[];
  /** Foydalanuvchi bugunoq qila oladigan amaliy qadamlar */
  steps: string[];
  /** Platformada mos yechim topilmadi — e'lon qilish taklif etiladi */
  noSolution: boolean;
  draft: AiDraft | null;
  cached: boolean;
}

/** Tarix ro'yxatidagi suhbat (yengil shakl — javoblarsiz) */
export interface AiConversationSummary {
  id: string;
  title: string;
  turnCount: number;
  lastMessageAt: string;
}

/** Suhbatdagi bitta savol-javob (tarixdan tiklangan) */
export interface AiConversationTurn {
  queryId: string;
  question: string;
  createdAt: string;
  source: 'text' | 'voice';
  feedback: 'up' | 'down' | null;
  answer: string;
  matches: AiMatch[];
  relatedProblems: AiRelatedProblem[];
  steps: string[];
  noSolution: boolean;
  draft: AiDraft | null;
  publishedProblemId: string | null;
}

export interface AiConversationDetail {
  id: string;
  title: string;
  createdAt: string;
  lastMessageAt: string;
  turns: AiConversationTurn[];
}

/* ── Obuna / to'lov (Payme) ───────────────────────────────────── */
/* Bu qism VAQTINCHA o'chiq mahsulot bo'limi — `lib/billing.ts` dagi
   BILLING_ENABLED flagiga qarang. Turlar backenddagi `billing` moduli
   javoblariga aynan mos. Barcha summalar — TIYIN (butun son). */

export type BillingInterval = 'monthly' | 'yearly';
/** To'lov usuli. Backend faqat SOZLANGANLARINI qaytaradi (`/billing/status`). */
export type PaymentProvider = 'payme' | 'click';
export type PlanTier = 'starter' | 'pro' | 'business';
export type BillingOrderStatus = 'pending' | 'paid' | 'cancelled' | 'expired';
export type BillingSubscriptionStatus =
  | 'active'
  | 'expired'
  | 'cancelled'
  | 'superseded';

export interface BillingPlan {
  id: string;
  /** `pro_yearly` kabi barqaror kod — kodda shu bo'yicha murojaat qilinadi */
  code: string;
  tier: PlanTier;
  interval: BillingInterval;
  name: string;
  description: string | null;
  /** Shu tarif bilan e'lon qilish mumkin bo'lgan loyihalar soni */
  startupLimit: number;
  /** TIYIN (1 so'm = 100 tiyin) */
  price: number;
  currency: 'UZS';
  isPopular: boolean;
  sortOrder: number;
}

export interface BillingSubscription {
  id: string;
  planId: string;
  plan: BillingPlan | null;
  tier: PlanTier;
  interval: BillingInterval;
  startupLimit: number;
  status: BillingSubscriptionStatus;
  startsAt: string;
  endsAt: string;
}

export interface BillingUsage {
  /** Hozircha e'lon qilingan loyihalar soni */
  startups: number;
  /** Joriy tarif limiti (obuna yo'q bo'lsa — bepul limit) */
  limit: number;
  remaining: number;
}

export interface BillingMe {
  subscription: BillingSubscription | null;
  usage: BillingUsage;
}

export interface BillingOrder {
  id: string;
  planId: string;
  plan: BillingPlan | null;
  /** TIYIN */
  amount: number;
  status: BillingOrderStatus;
  provider: PaymentProvider;
  createdAt: string;
  paidAt: string | null;
  expiresAt: string;
}

export interface BillingStatusInfo {
  enabled: boolean;
  /** Sozlangan to'lov usullari — ekranda faqat shular ko'rsatiladi */
  providers: PaymentProvider[];
  /** Obunasiz foydalanuvchi e'lon qila oladigan loyihalar soni */
  freeStartupLimit: number;
}

export interface BillingCheckout {
  orderId: string;
  /** TIYIN — Payme ham shu birlikda ishlaydi */
  amount: number;
  /** Provayder to'lov sahifasi (foydalanuvchi shu manzilga yo'naltiriladi) */
  checkoutUrl: string;
  provider: PaymentProvider;
}

/* ══════════ Venture platformasi ══════════════════════════════ */

export type StartupStage =
  | 'idea' | 'prototype' | 'mvp' | 'early_revenue' | 'growth';

export type BusinessModel =
  | 'b2c' | 'b2b' | 'b2b2c' | 'marketplace' | 'subscription'
  | 'ads' | 'hardware' | 'service' | 'nonprofit' | 'other';

export type VentureNeed =
  | 'investment' | 'grant' | 'mentor' | 'team' | 'customers' | 'partner';

export type InvestorKind =
  | 'angel' | 'fund' | 'accelerator' | 'grant' | 'corporate';

export type IntroStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn';

export interface InvestorProfile {
  id: string;
  userId: string;
  kind: InvestorKind;
  orgName: string | null;
  website: string | null;
  thesis: string | null;
  categories: string[];
  stages: StartupStage[];
  regions: string[];
  offers: VentureNeed[];
  checkMin: number | null;
  checkMax: number | null;
  contactEmail: string | null;
  contactPhone: string | null;
  isVerified: boolean;
  verifiedAt: string | null;
  isActive: boolean;
  alertsEnabled: boolean;
  lastMatchedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user?: PublicAuthor & { email?: string } | null;
}

export interface InvestorMe {
  profile: InvestorProfile | null;
  savedCount: number;
  newMatches: number;
}

export type MatchFactorKey =
  | 'category' | 'stage' | 'check' | 'needs' | 'region' | 'traction' | 'semantic';

export type MatchDetailKey =
  | 'exact' | 'partial' | 'open' | 'none' | 'unknown';

export interface MatchFactor {
  key: MatchFactorKey;
  earned: number;
  max: number;
  detail: MatchDetailKey;
}

export interface ReadinessSummary {
  score: number;
  grade: ReadinessGrade;
  dimensions: AssessmentDimension[];
}

export interface DealflowItem {
  startup: Startup;
  score: number;
  factors: MatchFactor[];
  isNew: boolean;
  saved: boolean;
  readiness: ReadinessSummary | null;
  computedAt: string;
}

export interface MatchDetailResponse {
  startup: Startup;
  score: number;
  factors: MatchFactor[];
  readiness: ReadinessSummary | null;
  saved: boolean;
  note: string | null;
  intro: { id: string; status: IntroStatus; createdAt: string } | null;
}

export interface IntroRequestItem {
  id: string;
  status: IntroStatus;
  message: string;
  createdAt: string;
  respondedAt: string | null;
  conversationId: string | null;
  matchScore: number | null;
  startup: Pick<Startup, 'id' | 'title' | 'slug' | 'logoUrl'> | null;
  investor: PublicAuthor | null;
}

export interface StartupInterest {
  inDealflow: boolean;
  matchCount: number;
  pendingIntros: number;
}

/* ── Loyiha tahlili ─────────────────────────────────────────── */

export type ReadinessGrade = 'strong' | 'good' | 'basic' | 'early';

export type AssessmentDimensionKey =
  | 'clarity' | 'market' | 'product' | 'traction' | 'team' | 'ask';

export interface AssessmentDimension {
  key: AssessmentDimensionKey;
  score: number;
  weight: number;
}

export interface AssessmentFinding {
  code: string;
  severity: 'error' | 'warning' | 'info';
  args?: Record<string, string | number>;
  /** Backend tomonidan foydalanuvchi tiliga o'girilgan matn */
  message: string;
}

export interface StartupAssessment {
  readinessScore: number;
  grade: ReadinessGrade;
  dimensions: AssessmentDimension[];
  findings: AssessmentFinding[];
  market: { slug: string; label: string | null; demandScore: number | null } | null;
  ai: {
    summary: string | null;
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    risks: string[];
    recommendations: string[];
    generatedAt: string;
  } | null;
  aiAvailable: boolean;
  computedAt: string;
}

/* ── Bozor klasterlari ──────────────────────────────────────── */

export interface MarketCluster {
  id: string;
  slug: string;
  label: string;
  summary: string | null;
  keywords: string[];
  size: number;
  unmetCount: number;
  unmetRatio: number;
  demandScore: number;
  coverageCount: number;
  opportunityScore: number;
  cohesion: number;
  samples: string[];
  categoryHint: string | null;
  mode: 'vector' | 'keyword';
  computedAt: string;
}

export interface MarketClusterDetail extends MarketCluster {
  startups: Pick<Startup,
    'id' | 'title' | 'slug' | 'tagline' | 'logoUrl' | 'coverUrl' | 'category' | 'ratingAvg' | 'ratingCount'
  >[];
}
