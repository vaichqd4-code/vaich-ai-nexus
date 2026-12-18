import { CartCoupons } from "@/components/admin/CartCoupons";
import { cn } from "@/lib/utils";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  useDynamicProducts,
  formatPrice,
  formatPriceNumber,
  formatRtlSafeTitle,
  getProductPricingSummary,
  toPersianDigits,
  normalizePin,
  DEFAULT_ADMIN_PIN,
  MASTER_ADMIN_EMAIL,
  DEFAULT_CATEGORY_ROWS,
  DEFAULT_PROMO_BANNER,
  DEFAULT_HERO_SLIDES,
  DEFAULT_IN_ARTICLE_BANNER,
  DEFAULT_INSTAGRAM_URL,
  type Product,
  type ProductVariant,
  type ProductCustomTab,
  type ProductCategoryRow,
  type LayoutMode,
  type AdminUser,
  type PromoBannerConfig,
  type HeroSlide,
  type InArticleBannerConfig,
  fetchRemoteHistory,
  fetchSnapshotConfig,
  getLocalSnapshots,
  type ConfigSnapshot,
  type SiteConfig,
  isProductLifetime,
} from "@/lib/products";
import { ServiceIcon, getProductLogo, PRESET_LOGOS } from "@/components/brand/ServiceIcon";
import { type BlogPost, BLOG_POSTS, getStoredBlogPosts, mergeBlogPosts, saveStoredBlogPosts } from "@/lib/blog-data";
import {
  ShieldCheck,
  Lock,
  Package,
  Layers,
  LayoutGrid,
  KeyRound,
  Users,
  UserPlus,
  Trash2,
  Edit3,
  Plus,
  X,
  Sparkles,
  Rows,
  Columns,
  LogOut,
  RefreshCw,
  Check,
  AlertTriangle,
  ExternalLink,
  Star,
  Shield,
  Mail,
  UserCheck,
  Upload,
  ImageIcon,
  Instagram,
  History,
  RotateCcw,
  Eye,
  CheckCircle2,
  BookOpen,
  Globe,
  TrendingUp,
  Activity,
  Sun,
  Moon,
  ChevronLeft,
  GripVertical,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

// Client-side image compressor for mobile and desktop uploads
function compressAndResizeImage(
  file: File,
  maxWidth = 480,
  maxHeight = 480,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("خطا در خواندن فایل"));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error("خطا در بارگذاری تصویر"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(e.target?.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let dataUrl = canvas.toDataURL("image/webp", quality);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }
        resolve(dataUrl);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}


export function AdminPage({ initialConfig }: { initialConfig?: Partial<SiteConfig> } = {}) {
  const {
    products,
    rows,
    layout,
    adminUsers,
    masterPin,
    promoBanner,
    heroSlides,
    inArticleBanner,
    instagramUrl,
    setLayout,
    setProducts,
    setRows,
    setAdminUsers,
    setMasterPin,
    setPromoBanner,
    setHeroSlides,
    setInArticleBanner,
    setInstagramUrl,
    resetToDefault,
    publishToCloud,
    restoreSnapshot,
    isCloudSyncing,
    lastCloudSync,
    syncFromCloud,
  } = useDynamicProducts(initialConfig);

  // History / Undo / Rollback State
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [snapshots, setSnapshots] = useState<ConfigSnapshot[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [selectedSnapshot, setSelectedSnapshot] = useState<ConfigSnapshot | null>(null);
  const [previewConfig, setPreviewConfig] = useState<SiteConfig | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ email: string; name: string; role: string } | null>(null);
  const [inputEmail, setInputEmail] = useState("");
  const [inputPin, setInputPin] = useState("");
  const [authError, setAuthError] = useState("");
  const [activeTab, setActiveTab] = useState<"products" | "rows" | "layout" | "admins" | "banner" | "reviews" | "blog" | "coupons" | "settings">("products");

  // Reviews moderation state
  const [selectedReviewFilter, setSelectedReviewFilter] = useState<string>("all");
  const [selectedReviewStatusFilter, setSelectedReviewStatusFilter] = useState<"all" | "pending" | "approved">("all");
  const [replyingReviewKey, setReplyingReviewKey] = useState<string | null>(null);
  const [replyDraftText, setReplyDraftText] = useState("");
  const [editingReviewKey, setEditingReviewKey] = useState<string | null>(null);
  const [editReviewAuthor, setEditReviewAuthor] = useState("");
  const [editReviewRating, setEditReviewRating] = useState(5);
  const [editReviewComment, setEditReviewComment] = useState("");
  const [isAddingReviewModal, setIsAddingReviewModal] = useState(false);
  const [newReviewAuthor, setNewReviewAuthor] = useState("");
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState("");
  const [newReviewTargetSlug, setNewReviewTargetSlug] = useState<string>("");
  const [newReviewVerified, setNewReviewVerified] = useState(true);

  // Promo Banner State
  const [bannerConfig, setBannerConfig] = useState<PromoBannerConfig>(promoBanner || DEFAULT_PROMO_BANNER);
  const [slidesConfig, setSlidesConfig] = useState<HeroSlide[]>(heroSlides || DEFAULT_HERO_SLIDES);
  const [isCompressingBanner, setIsCompressingBanner] = useState(false);
  const [bannerUploadError, setBannerUploadError] = useState("");
  const [bannerSaveMsg, setBannerSaveMsg] = useState("");

  // In-Article Promo Banner State
  const [inArticleConfig, setInArticleConfig] = useState<InArticleBannerConfig>(
    inArticleBanner || DEFAULT_IN_ARTICLE_BANNER
  );
  const [isCompressingInArticle, setIsCompressingInArticle] = useState(false);
  const [inArticleUploadError, setInArticleUploadError] = useState("");
  const [inArticleSaveMsg, setInArticleSaveMsg] = useState("");

  // Instagram Settings State
  const [instagramInput, setInstagramInput] = useState(instagramUrl || DEFAULT_INSTAGRAM_URL);
  const [instagramSaveMsg, setInstagramSaveMsg] = useState("");

  useEffect(() => {
    if (promoBanner) setBannerConfig(promoBanner);
  }, [promoBanner]);

  useEffect(() => {
    if (Array.isArray(heroSlides) && heroSlides.length > 0) setSlidesConfig(heroSlides);
  }, [heroSlides]);

  useEffect(() => {
    if (inArticleBanner) setInArticleConfig(inArticleBanner);
  }, [inArticleBanner]);

  useEffect(() => {
    if (instagramUrl) setInstagramInput(instagramUrl);
  }, [instagramUrl]);

  useEffect(() => {
    if (activeTab === "reviews") {
      syncFromCloud();
    }
  }, [activeTab]);

  // Admin Management Modal State
  const [isEditingAdmin, setIsEditingAdmin] = useState(false);
  const [editAdminUser, setEditAdminUser] = useState<Partial<AdminUser> | null>(null);

  // Cloud Sync Status Message
  const [cloudSyncMsg, setCloudSyncMsg] = useState("");

  // Blog Management State
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("vaich_blog_posts");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return mergeBlogPosts(BLOG_POSTS, parsed);
        }
      } catch (e) {}
    }
    return mergeBlogPosts(BLOG_POSTS, initialConfig?.blogPosts ?? []);
  });
  const [isEditingBlog, setIsEditingBlog] = useState(false);
  const [editingBlogPost, setEditingBlogPost] = useState<Partial<BlogPost> | null>(null);
  const [originalBlogSlug, setOriginalBlogSlug] = useState<string | null>(null);
  const [blogSaveMsg, setBlogSaveMsg] = useState("");
  const [blogDeleteSlug, setBlogDeleteSlug] = useState<string | null>(null);

  useEffect(() => {
    const handleBlogUpdate = () => {
      setBlogPosts(getStoredBlogPosts());
    };
    window.addEventListener("vaich_blog_updated", handleBlogUpdate);
    return () => window.removeEventListener("vaich_blog_updated", handleBlogUpdate);
  }, []);

  const handleOpenAddBlog = () => {
    setOriginalBlogSlug(null);
    setEditingBlogPost({
      slug: "",
      title: "",
      category: "برنامه‌ریزی دیجیتال",
      readTime: "۵ دقیقه",
      date: new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(new Date()),
      publishIsoDate: new Date().toISOString(),
      coverImage: "/blog/planner-procrastination.webp",
      targetProductType: "planner",
      excerpt: "",
      keywords: ["وایچ", "مقاله آموزشی"],
      author: {
        name: "یونس حیاتی",
        role: "موسس وایچ و طراح سیستم‌های بهره‌وری فردی",
        avatar: "/vaich-logo.png",
        bio: "طراح سیستم‌های نوین بهره‌وری فردی و ابزارهای هوش مصنوعی کاربردی.",
      },
      sections: [
        {
          heading: "۱. مقدمه و بررسی موضوع",
          paragraphs: ["متن پاراگراف اول مقاله..."],
        },
      ],
      conclusion: {
        heading: "نتیجه‌گیری نهایی",
        text: "خلاصه و نتیجه‌گیری کاربردی برای خوانندگان...",
      },
    });
    setIsEditingBlog(true);
  };

  const handleOpenEditBlog = (post: BlogPost) => {
    setOriginalBlogSlug(post.slug);
    setEditingBlogPost(JSON.parse(JSON.stringify(post)));
    setIsEditingBlog(true);
  };

  const handleSaveBlog = async () => {
    if (!editingBlogPost || !editingBlogPost.title || !editingBlogPost.slug) {
      alert("لطفاً عنوان و نامک (Slug) مقاله را وارد کنید.");
      return;
    }

    const cleanSlug = editingBlogPost.slug.trim().toLowerCase().replace(/\s+/g, "-");
    const fallbackExcerpt =
      editingBlogPost.sections?.[0]?.paragraphs?.[0]?.slice(0, 150) || "راهنمای جامع و یادداشت تخصصی در وایچ";

    const updatedAt = new Date();
    const updatedPost: BlogPost = {
      ...editingBlogPost,
      slug: cleanSlug,
      title: editingBlogPost.title.trim(),
      excerpt: editingBlogPost.excerpt?.trim() || fallbackExcerpt,
      category: editingBlogPost.category?.trim() || "عمومی",
      readTime: editingBlogPost.readTime?.trim() || "۵ دقیقه",
      date: editingBlogPost.date || "امروز",
      publishIsoDate: editingBlogPost.publishIsoDate || updatedAt.toISOString(),
      lastUpdatedIsoDate: updatedAt.toISOString(),
      lastUpdatedDate: new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        timeZone: "Asia/Tehran", year: "numeric", month: "long", day: "numeric",
      }).format(updatedAt),
      coverImage: editingBlogPost.coverImage?.trim() || "/blog/planner-procrastination.webp",
      targetProductType: editingBlogPost.targetProductType || "planner",
      keywords: editingBlogPost.keywords || ["وایچ"],
      author: editingBlogPost.author || {
        name: "یونس حیاتی",
        role: "موسس وایچ",
        avatar: "/vaich-logo.png",
        bio: "",
      },
      sections: editingBlogPost.sections || [
        {
          heading: "بخش اول",
          paragraphs: [editingBlogPost.excerpt || "محتوای مقاله"],
        },
      ],
      conclusion: editingBlogPost.conclusion || {
        heading: "جمع‌بندی",
        text: "امیدواریم این مقاله برای شما مفید واقع شده باشد.",
      },
    };

    let nextPosts: BlogPost[];
    if (originalBlogSlug) {
      // بروزرسانی درجا بدون ثبت مقاله تکراری یا برهم‌خوردن آرایه
      nextPosts = blogPosts.map((p) => (p.slug === originalBlogSlug ? updatedPost : p));
    } else {
      const exists = blogPosts.some((p) => p.slug === cleanSlug);
      if (exists) {
        alert("مقاله‌ای با این نامک (Slug) از قبل وجود دارد. لطفاً نامک دیگری انتخاب کنید.");
        return;
      }
      nextPosts = [updatedPost, ...blogPosts];
    }

    setBlogPosts(nextPosts);
    saveStoredBlogPosts(nextPosts);
    setIsEditingBlog(false);
    setEditingBlogPost(null);
    setOriginalBlogSlug(null);

    setBlogSaveMsg("در حال ذخیره و همگام‌سازی ابری...");
    const res = await publishToCloud({ blogPosts: nextPosts });
    if (res.success) {
      setBlogSaveMsg("مقاله با موفقیت ذخیره و در سرور جهانی منتشر شد! ✓");
    } else {
      setBlogSaveMsg("مقاله در مرورگر ذخیره شد.");
    }
    setTimeout(() => setBlogSaveMsg(""), 4000);
  };

  const handleDeleteBlog = async (slug: string) => {
    const nextPosts = blogPosts.filter((p) => p.slug !== slug);
    setBlogPosts(nextPosts);
    saveStoredBlogPosts(nextPosts);
    setBlogDeleteSlug(null);

    setBlogSaveMsg("در حال حذف و به‌روزرسانی ابری...");
    const res = await publishToCloud({ blogPosts: nextPosts });
    if (res.success) {
      setBlogSaveMsg("مقاله با موفقیت حذف شد. ✓");
    } else {
      setBlogSaveMsg("مقاله حذف شد.");
    }
    setTimeout(() => setBlogSaveMsg(""), 4000);
  };

  // Product Add / Edit Modal State
  const [isEditing, setIsEditing] = useState(false);
  const [editProduct, setEditProduct] = useState<Partial<Product> | null>(null);
  const [originalProductSlug, setOriginalProductSlug] = useState<string | null>(null);
  const [featuresText, setFeaturesText] = useState("");
  const [purchaseInfoText, setPurchaseInfoText] = useState("");
  const [editVariants, setEditVariants] = useState<ProductVariant[]>([]);
  const [editCustomTabs, setEditCustomTabs] = useState<ProductCustomTab[]>([]);
  const [isCompressingImage, setIsCompressingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState("");

  // Handle client-side promo banner upload
  const handleBannerFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setBannerUploadError("لطفاً یک فایل تصویری (PNG, JPG, WebP) انتخاب کنید.");
      return;
    }

    try {
      setIsCompressingBanner(true);
      setBannerUploadError("");
      const compressedDataUrl = await compressAndResizeImage(file, 800, 600, 0.80);
      setBannerConfig((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err: any) {
      setBannerUploadError(err.message || "خطا در پردازش تصویر بنر");
    } finally {
      setIsCompressingBanner(false);
    }
  };

  const handleSaveBanner = async () => {
    setPromoBanner(bannerConfig);
    setHeroSlides(slidesConfig);
    setBannerSaveMsg("در حال ذخیره و انتشار بنرها...");
    const res = await publishToCloud({ promoBanner: bannerConfig, heroSlides: slidesConfig });
    if (res.success) {
      setBannerSaveMsg("بنرهای تبلیغاتی با موفقیت در سراسر سایت منتشر شدند! ✓");
      setTimeout(() => setBannerSaveMsg(""), 4000);
    } else {
      setBannerSaveMsg(`خطا در ذخیره ابری: ${res.error || "نامشخص"}`);
    }
  };

  const handleResetBanner = async () => {
    const defaultBanner: PromoBannerConfig = DEFAULT_PROMO_BANNER;
    const defaultSlides: HeroSlide[] = DEFAULT_HERO_SLIDES;
    setBannerConfig(defaultBanner);
    setSlidesConfig(defaultSlides);
    setPromoBanner(defaultBanner);
    setHeroSlides(defaultSlides);
    setBannerSaveMsg("در حال بازنشانی به بنرهای پیش‌فرض...");
    const res = await publishToCloud({ promoBanner: defaultBanner, heroSlides: defaultSlides });
    if (res.success) {
      setBannerSaveMsg("بنر پیش‌فرض سیستم بازگردانی و منتشر شد! ✓");
      setTimeout(() => setBannerSaveMsg(""), 4000);
    } else {
      setBannerSaveMsg(`خطا: ${res.error || "نامشخص"}`);
    }
  };

  const handleInArticleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setInArticleUploadError("لطفاً یک فایل تصویری (PNG, JPG, WebP) انتخاب کنید.");
      return;
    }

    try {
      setIsCompressingInArticle(true);
      setInArticleUploadError("");
      const compressedDataUrl = await compressAndResizeImage(file, 800, 500, 0.80);
      setInArticleConfig((prev) => ({ ...prev, imageUrl: compressedDataUrl }));
    } catch (err: any) {
      setInArticleUploadError(err.message || "خطا در پردازش تصویر بنر");
    } finally {
      setIsCompressingInArticle(false);
    }
  };

  const handleSaveInArticleBanner = async () => {
    setInArticleBanner(inArticleConfig);
    setInArticleSaveMsg("در حال ذخیره و انتشار بنر مقالات...");
    const res = await publishToCloud({ inArticleBanner: inArticleConfig });
    if (res.success) {
      setInArticleSaveMsg("بنر تبلیغاتی مقالات با موفقیت منتشر شد! ✓");
      setTimeout(() => setInArticleSaveMsg(""), 4000);
    } else {
      setInArticleSaveMsg(`خطا در ذخیره ابری: ${res.error || "نامشخص"}`);
    }
  };

  const handleResetInArticleBanner = async () => {
    const defaultBanner: InArticleBannerConfig = DEFAULT_IN_ARTICLE_BANNER;
    setInArticleConfig(defaultBanner);
    setInArticleBanner(defaultBanner);
    setInArticleSaveMsg("در حال بازنشانی به بنر مقالات پیش‌فرض...");
    const res = await publishToCloud({ inArticleBanner: defaultBanner });
    if (res.success) {
      setInArticleSaveMsg("بنر مقالات پیش‌فرض بازگردانی و منتشر شد! ✓");
      setTimeout(() => setInArticleSaveMsg(""), 4000);
    } else {
      setInArticleSaveMsg(`خطا: ${res.error || "نامشخص"}`);
    }
  };

  const handleSaveInstagram = async () => {
    setInstagramUrl(instagramInput);
    setInstagramSaveMsg("در حال ذخیره...");
    const res = await publishToCloud({ instagramUrl: instagramInput });
    if (res.success) {
      setInstagramSaveMsg("لینک پیج اینستاگرام با موفقیت ثبت و منتشر شد! ✓");
      setTimeout(() => setInstagramSaveMsg(""), 4000);
    } else {
      setInstagramSaveMsg(`خطا: ${res.error || "نامشخص"}`);
    }
  };

  // Handle client-side image file upload & compression
  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImageUploadError("لطفاً یک فایل تصویری (PNG, JPG, WebP) انتخاب کنید.");
      return;
    }

    setImageUploadError("");
    setIsCompressingImage(true);

    try {
      const compressedDataUrl = await compressAndResizeImage(file, 360, 360, 0.78);
      setEditProduct((prev) => (prev ? { ...prev, iconUrl: compressedDataUrl } : null));
    } catch (err) {
      console.error("Image processing error:", err);
      setImageUploadError("خطا در بهینه‌سازی تصویر. لطفاً تصویر دیگری را امتحان کنید.");
    } finally {
      setIsCompressingImage(false);
      e.target.value = "";
    }
  };

  // Category Row Add / Edit Modal State
  const [isEditingRow, setIsEditingRow] = useState(false);
  const [editRow, setEditRow] = useState<Partial<ProductCategoryRow> | null>(null);

  // Settings
  const [newPin, setNewPin] = useState("");
  const [pinChangeMsg, setPinChangeMsg] = useState("");

  // Check existing session
  useEffect(() => {
    const savedAuth = localStorage.getItem("vaich_admin_auth");
    if (savedAuth) {
      try {
        const parsed = JSON.parse(savedAuth);
        if (parsed.authenticated) {
          setIsAuthenticated(true);
          setCurrentUser({
            email: parsed.email || MASTER_ADMIN_EMAIL,
            name: parsed.name || "مدیر ارشد",
            role: parsed.role || "superadmin",
          });
        }
      } catch (e) {}
    }
  }, []);

  // Publish changes to Cloud to sync across ALL mobile, laptop, and tablet devices
  const handlePublishCloud = async (override?: {
    products?: Product[];
    rows?: ProductCategoryRow[];
    layout?: LayoutMode;
    masterPin?: string;
    adminUsers?: AdminUser[];
    promoBanner?: PromoBannerConfig;
    instagramUrl?: string;
  }) => {
    setCloudSyncMsg("⏳ در حال ذخیره و همگام‌سازی ابری با سرور جهانی...");
    const res = await publishToCloud(override);
    if (res.success) {
      setCloudSyncMsg("✅ با موفقیت در فضای ابری منتشر شد! تمام کاربران روی موبایل و لپ‌تاپ فوراً تغییرات را می‌بینند.");
      setTimeout(() => setCloudSyncMsg(""), 6000);
    } else {
      setCloudSyncMsg(`❌ خطا در ذخیره ابری: ${res.error || "خطای اتصال به سرور"}`);
    }
  };

  // Required Email + Password Authentication with Multi-Device Cloud Sync
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    const trimmedEmail = inputEmail.trim().toLowerCase();
    const normInput = normalizePin(inputPin);
    const effectiveMasterPin = normalizePin(masterPin || localStorage.getItem("vaich_admin_pin") || DEFAULT_ADMIN_PIN);
    const fallbackPin = normalizePin(DEFAULT_ADMIN_PIN);

    if (!trimmedEmail) {
      setAuthError("لطفاً ایمیل اختصاصی مدیریت را وارد کنید.");
      return;
    }

    if (!normInput) {
      setAuthError("لطفاً رمز عبور اختصاصی مدیر را وارد کنید.");
      return;
    }

    // Check 1: Master Admin Account (email vaichqd4@gmail.com with synced masterPin OR default Yh111111)
    const isMasterEmail = trimmedEmail === MASTER_ADMIN_EMAIL.toLowerCase();
    const isMasterPinMatch = normInput === effectiveMasterPin || normInput === fallbackPin;

    if (isMasterEmail && isMasterPinMatch) {
      const session = {
        authenticated: true,
        email: MASTER_ADMIN_EMAIL,
        name: "مدیر ارشد (مالک)",
        role: "superadmin",
        loggedInAt: new Date().toISOString(),
      };
      localStorage.setItem("vaich_admin_auth", JSON.stringify(session));
      setCurrentUser({
        email: MASTER_ADMIN_EMAIL,
        name: "مدیر ارشد (مالک)",
        role: "superadmin",
      });
      setIsAuthenticated(true);
      return;
    }

    // Check 2: Any added admin user from adminUsers list
    const foundUser = adminUsers.find(
      (u) => u.email.trim().toLowerCase() === trimmedEmail && normalizePin(u.pin) === normInput
    );

    if (foundUser) {
      const session = {
        authenticated: true,
        email: foundUser.email,
        name: foundUser.name,
        role: foundUser.role,
        loggedInAt: new Date().toISOString(),
      };
      localStorage.setItem("vaich_admin_auth", JSON.stringify(session));
      setCurrentUser({
        email: foundUser.email,
        name: foundUser.name,
        role: foundUser.role,
      });
      setIsAuthenticated(true);
      return;
    }

    setAuthError("ایمیل یا رمز عبور مدیر نادرست است.");
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem("vaich_admin_auth");
    setIsAuthenticated(false);
    setCurrentUser(null);
    setInputPin("");
    setInputEmail("");
  };

  // Hold-to-drag & step reordering state for products
  const [draggingSlug, setDraggingSlug] = useState<string | null>(null);
  const [dragPreviewProducts, setDragPreviewProducts] = useState<typeof products | null>(null);
  const dragRowNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const holdTimerRef = useRef<number | null>(null);
  const autoScrollRafRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    slug: string;
    pointerId: number;
    startX: number;
    startY: number;
    lastClientY: number;
    hasMoved: boolean;
    isDragging: boolean;
    activeList: typeof products;
    initialOrder: string[];
  } | null>(null);
  const productsRef = useRef(products);
  productsRef.current = products;

  const displayProducts = dragPreviewProducts ?? products;

  const commitProductOrder = (orderedList: typeof products) => {
    setProducts(orderedList);
    handlePublishCloud({ products: orderedList });
  };

  const handleMoveProductStep = (slug: string, direction: -1 | 1) => {
    const idx = products.findIndex((item) => item.slug === slug);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= products.length) return;
    const nextList = [...products];
    const [moved] = nextList.splice(idx, 1);
    if (!moved) return;
    nextList.splice(targetIdx, 0, moved);
    commitProductOrder(nextList);
  };

  useEffect(() => {
    const clearHoldTimer = () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };

    const stopAutoScroll = () => {
      if (autoScrollRafRef.current !== null) {
        window.cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = null;
      }
    };

    const reorderByPointerY = (clientY: number) => {
      const state = dragStateRef.current;
      if (!state) return;

      const list = state.activeList;
      const currentIdx = list.findIndex((item) => item.slug === state.slug);
      if (currentIdx === -1) return;

      let targetIdx = currentIdx;
      for (let i = 0; i < list.length; i++) {
        if (i === currentIdx) continue;
        const rowItem = list[i];
        if (!rowItem) continue;
        const node = dragRowNodesRef.current.get(rowItem.slug);
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        if (i < currentIdx && clientY < midY) {
          targetIdx = i;
          break;
        }
        if (i > currentIdx && clientY > midY) {
          targetIdx = i;
        }
      }

      if (targetIdx !== currentIdx) {
        const nextList = [...list];
        const [moved] = nextList.splice(currentIdx, 1);
        if (!moved) return;
        nextList.splice(targetIdx, 0, moved);
        state.activeList = nextList;
        state.hasMoved = true;
        setDragPreviewProducts(nextList);
      }
    };

    const runAutoScroll = () => {
      const state = dragStateRef.current;
      if (!state || !draggingSlug) {
        autoScrollRafRef.current = null;
        return;
      }
      const edgeThreshold = 105;
      const vh = window.innerHeight;
      let delta = 0;
      if (state.lastClientY < edgeThreshold) {
        delta = -Math.max(4, Math.round(((edgeThreshold - state.lastClientY) / edgeThreshold) * 16));
      } else if (state.lastClientY > vh - edgeThreshold) {
        delta = Math.max(4, Math.round(((state.lastClientY - (vh - edgeThreshold)) / edgeThreshold) * 16));
      }
      if (delta !== 0) {
        window.scrollBy(0, delta);
        reorderByPointerY(state.lastClientY);
      }
      autoScrollRafRef.current = window.requestAnimationFrame(runAutoScroll);
    };

    const onPointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state || e.pointerId !== state.pointerId) return;

      if (!state.isDragging) {
        // Still waiting for 220ms hold threshold; cancel hold if user scrolls/moves away
        const dist = Math.hypot(e.clientX - state.startX, e.clientY - state.startY);
        if (dist > 10) {
          clearHoldTimer();
          dragStateRef.current = null;
        }
        return;
      }

      state.lastClientY = e.clientY;
      reorderByPointerY(e.clientY);
    };

    const onTouchMoveLock = (e: TouchEvent) => {
      if (draggingSlug) {
        e.preventDefault();
      }
    };

    const finishDrag = () => {
      clearHoldTimer();
      stopAutoScroll();
      const state = dragStateRef.current;
      dragStateRef.current = null;

      if (draggingSlug) {
        setDraggingSlug(null);
        setDragPreviewProducts(null);
        document.body.style.userSelect = "";
        if (state) {
          const changed = state.activeList.some(
            (item, idx) => item.slug !== state.initialOrder[idx]
          );
          if (changed) {
            commitProductOrder(state.activeList);
          }
        }
      }
    };

    if (draggingSlug) {
      document.body.style.userSelect = "none";
      autoScrollRafRef.current = window.requestAnimationFrame(runAutoScroll);
    }

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    window.addEventListener("touchmove", onTouchMoveLock, { passive: false });

    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
      window.removeEventListener("touchmove", onTouchMoveLock);
      clearHoldTimer();
      stopAutoScroll();
      document.body.style.userSelect = "";
    };
  }, [draggingSlug]);

  const handleProductRowPointerDown = (
    e: React.PointerEvent<HTMLElement>,
    slug: string,
    immediate = false
  ) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (!immediate) {
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a, input, select, textarea, label, code")) return;
    }

    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    const snapshot = [...productsRef.current];
    dragStateRef.current = {
      slug,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastClientY: e.clientY,
      hasMoved: false,
      isDragging: false,
      activeList: snapshot,
      initialOrder: snapshot.map((item) => item.slug),
    };

    const beginDrag = () => {
      if (!dragStateRef.current || dragStateRef.current.slug !== slug) return;
      dragStateRef.current.isDragging = true;
      setDragPreviewProducts(dragStateRef.current.activeList);
      setDraggingSlug(slug);
      try {
        if ("vibrate" in navigator) navigator.vibrate(14);
      } catch {
        // Ignore vibration unavailability
      }
    };

    if (immediate) {
      e.stopPropagation();
      e.preventDefault();
      beginDrag();
    } else {
      holdTimerRef.current = window.setTimeout(() => {
        holdTimerRef.current = null;
        beginDrag();
      }, 220);
    }
  };

  // Toggle "ویژه" (Featured) status on a product
  const handleToggleFeatured = (slug: string) => {
    const updated = products.map((p) => {
      if (p.slug === slug) {
        const nextFeatured = !p.featured;
        const next = { ...p, featured: nextFeatured };
        if (nextFeatured) {
          next.badge = p.badge || "پیشنهاد ویژه";
          next.badgeColor = p.badgeColor || "fire";
        } else {
          delete next.badge;
          delete next.badgeColor;
        }
        return next;
      }
      return p;
    });
    setProducts(updated);
    handlePublishCloud({ products: updated });
  };

  // Quick discount applicator (e.g. 10%, 20%, 30%, 0%) — supports both simple & variant products
  const handleApplyDiscount = (slug: string, percent: number) => {
    const updated = products.map((p) => {
      if (p.slug === slug) {
        const nextVariants = Array.isArray(p.variants) && p.variants.length > 0
          ? p.variants.map((v) => {
              if (v.inStock === false) return v;
              const vBase = v.originalPrice || v.price;
              if (percent === 0) {
                const cleanV: ProductVariant = { ...v, price: vBase, discountPercent: 0 };
                delete cleanV.originalPrice;
                return cleanV;
              }
              return {
                ...v,
                price: Math.round((vBase * (100 - percent)) / 100),
                originalPrice: vBase,
                discountPercent: percent,
              };
            })
          : p.variants;

        const basePrice = p.originalPrice || p.price;
        if (percent === 0) {
          const next: Product = {
            ...p,
            price: basePrice,
            discountPercent: 0,
            ...(nextVariants ? { variants: nextVariants } : {}),
          };
          delete next.originalPrice;
          return next;
        }
        const discounted = Math.round((basePrice * (100 - percent)) / 100);
        return {
          ...p,
          price: discounted,
          originalPrice: basePrice,
          discountPercent: percent,
          ...(nextVariants ? { variants: nextVariants } : {}),
        };
      }
      return p;
    });
    setProducts(updated);
    handlePublishCloud({ products: updated });
  };

  // 1-Click Toggle موجود / ناموجود
  const handleToggleInStock = (slug: string) => {
    const updated = products.map((p) => {
      if (p.slug === slug) {
        return {
          ...p,
          inStock: p.inStock === false ? true : false,
        };
      }
      return p;
    });
    setProducts(updated);
    handlePublishCloud({ products: updated });
  };

  const handleSaveReviewReply = async (productSlug: string, reviewId: string) => {
    const cleanReply = replyDraftText.trim();
    const updated = products.map((p) => {
      if (p.slug === productSlug && p.reviews) {
        const nextReviews = p.reviews.map((r) => {
          if (r.id === reviewId) {
            return {
              ...r,
              status: "approved" as const,
              adminReply: cleanReply || undefined,
              adminReplyAt: cleanReply ? new Date().toISOString() : undefined,
            };
          }
          return r;
        });
        const approved = nextReviews.filter((r) => r.status !== "pending");
        const nextAvg = approved.length > 0 ? Number((approved.reduce((acc, r) => acc + r.rating, 0) / approved.length).toFixed(1)) : 5.0;
        return {
          ...p,
          reviews: nextReviews,
          rating: nextAvg,
          reviewCount: approved.length,
        };
      }
      return p;
    });
    setProducts(updated);
    setReplyingReviewKey(null);
    setReplyDraftText("");
    await handlePublishCloud({ products: updated });
  };

  const handleSaveEditedReview = async (productSlug: string, reviewId: string) => {
    const cleanComment = editReviewComment.trim();
    if (!cleanComment) return;
    const updated = products.map((p) => {
      if (p.slug === productSlug && p.reviews) {
        const nextReviews = p.reviews.map((r) => {
          if (r.id === reviewId) {
            return {
              ...r,
              author: editReviewAuthor.trim() || r.author,
              rating: Math.max(1, Math.min(5, Number(editReviewRating) || 5)),
              comment: cleanComment,
            };
          }
          return r;
        });
        const approved = nextReviews.filter((r) => r.status !== "pending");
        const nextAvg = approved.length > 0 ? Number((approved.reduce((acc, r) => acc + r.rating, 0) / approved.length).toFixed(1)) : 5.0;
        return {
          ...p,
          reviews: nextReviews,
          rating: nextAvg,
          reviewCount: approved.length,
        };
      }
      return p;
    });
    setProducts(updated);
    setEditingReviewKey(null);
    await handlePublishCloud({ products: updated });
  };

  const handleToggleReviewStatus = (productSlug: string, reviewId: string) => {
    const updated = products.map((p) => {
      if (p.slug === productSlug && p.reviews) {
        const nextReviews = p.reviews.map((r) => {
          if (r.id === reviewId) {
            return {
              ...r,
              status: (r.status === "pending" ? "approved" : "pending") as "approved" | "pending",
            };
          }
          return r;
        });
        const approved = nextReviews.filter((r) => r.status !== "pending");
        const nextAvg = approved.length > 0 ? Number((approved.reduce((acc, r) => acc + r.rating, 0) / approved.length).toFixed(1)) : 5.0;
        return {
          ...p,
          reviews: nextReviews,
          rating: nextAvg,
          reviewCount: nextReviews.length,
        };
      }
      return p;
    });
    setProducts(updated);
    handlePublishCloud({ products: updated });
  };

  const handleDeleteReview = (productSlug: string, reviewId: string) => {
    if (!confirm("آیا از حذف این نظر اطمینان دارید؟")) return;
    const updated = products.map((p) => {
      if (p.slug === productSlug && p.reviews) {
        const nextReviews = p.reviews.filter((r) => r.id !== reviewId);
        const approved = nextReviews.filter((r) => r.status !== "pending");
        const nextAvg = approved.length > 0 ? Number((approved.reduce((acc, r) => acc + r.rating, 0) / approved.length).toFixed(1)) : 5.0;
        return {
          ...p,
          reviews: nextReviews,
          rating: nextAvg,
          reviewCount: nextReviews.length,
        };
      }
      return p;
    });
    setProducts(updated);
    handlePublishCloud({ products: updated });
  };

  const handleCreateAdminReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewComment.trim()) return;

    const targetSlug = newReviewTargetSlug || products[0]?.slug || "vaich-life-planner";
    const newRev = {
      id: "rev-adm-" + Date.now().toString(36),
      author: newReviewAuthor.trim() || "خریدار تأیید شده",
      rating: newReviewRating,
      comment: newReviewComment.trim(),
      createdAt: new Date().toISOString(),
      verified: newReviewVerified,
      status: "approved" as const,
    };

    const updated = products.map((p) => {
      if (p.slug === targetSlug) {
        const nextReviews = [newRev, ...(p.reviews || [])];
        const approved = nextReviews.filter((r) => r.status !== "pending");
        const nextAvg = Number((approved.reduce((acc, r) => acc + r.rating, 0) / approved.length).toFixed(1));
        return {
          ...p,
          reviews: nextReviews,
          rating: nextAvg,
          reviewCount: (p.reviewCount || 0) + 1,
        };
      }
      return p;
    });

    setProducts(updated);
    handlePublishCloud({ products: updated });
    setIsAddingReviewModal(false);
    setNewReviewAuthor("");
    setNewReviewComment("");
    setNewReviewRating(5);
  };

  // Open Edit Form for Product
  const handleOpenEditProduct = (product: Product) => {
    setOriginalProductSlug(product.slug);
    setEditProduct({
      ...product,
      imageFit: product.imageFit || "contain",
      enableFullscreenGallery: Boolean(
        product.enableFullscreenGallery ??
          (product.slug === "vaich-life-planner" || product.slug === "vaich-study-planner")
      ),
      gallery:
        Array.isArray(product.gallery) && product.gallery.length > 0
          ? [...product.gallery]
          : product.iconUrl
            ? [product.iconUrl]
            : [],
      inStock: product.inStock !== false,
      isLifetime: isProductLifetime(product),
      variantOption1Label: product.variantOption1Label || "نوع اکانت / اشتراک",
      variantOption2Label: product.variantOption2Label || "مدت زمان / بسته",
    });
    setFeaturesText(product.features ? product.features.join("\n") : "");
    setPurchaseInfoText(product.purchaseInfo ? product.purchaseInfo.join("\n") : "");
    setEditVariants(product.variants ? product.variants.map((v) => ({ ...v })) : []);
    setEditCustomTabs(product.customTabs ? product.customTabs.map((t) => ({ ...t })) : []);
    setImageUploadError("");
    setIsCompressingImage(false);
    setIsEditing(true);
  };

  // Open Add Form for Product
  const handleOpenAddProduct = () => {
    setOriginalProductSlug(null);
    setImageUploadError("");
    setIsCompressingImage(false);
    setEditProduct({
      slug: "",
      name: "",
      price: 0,
      originalPrice: undefined,
      discountPercent: 0,
      duration: "۱ ماهه",
      description: "",
      isLifetime: false,
      featured: false,
      badge: "",
      badgeColor: "purple",
      categoryId: rows[0]?.id || "ai",
      imageFit: "contain",
      enableFullscreenGallery: false,
      gallery: [],
      inStock: true,
      rating: 5.0,
      reviewCount: 0,
      reviews: [],
      variantOption1Label: "نوع اشتراک",
      variantOption2Label: "مدت زمان / بسته",
      requiredFieldLabel: "ایمیل یا آیدی تلگرام جهت تحویل",
      requiredFieldPlaceholder: "example@gmail.com / @username",
      purchaseInfo: [
        "اشتراک به‌صورت قانونی و اختصاصی با ضمانت فعال‌سازی سالم اولیه تحویل می‌شود.",
        "دارای پشتیبانی ۲۴ ساعته در صورت بروز مشکل در فرآیند راه‌اندازی و فعال‌سازی.",
        "رعایت نکات نگهداری اکانت (IP ثابت و قوانین سرویس‌دهنده) پس از تحویل بر عهده کاربر است.",
      ],
      features: [
        "⚡ فعال‌سازی قانونی و رسمی",
        "🚀 تحویل سریع و اختصاصی",
        "🛡️ ضمانت فعال‌سازی و تحویل سالم",
      ],
    });
    setFeaturesText("⚡ فعال‌سازی قانونی و رسمی\n🚀 تحویل سریع و اختصاصی\n🛡️ ضمانت فعال‌سازی و تحویل سالم");
    setPurchaseInfoText("اشتراک به‌صورت قانونی و اختصاصی با ضمانت فعال‌سازی سالم اولیه تحویل می‌شود.\nدارای پشتیبانی ۲۴ ساعته در صورت بروز مشکل در فرآیند راه‌اندازی و فعال‌سازی.\nرعایت نکات نگهداری اکانت (IP ثابت و قوانین سرویس‌دهنده) پس از تحویل بر عهده کاربر است.");
    setEditVariants([]);
    setEditCustomTabs([
      { id: `tab-${Date.now()}-1`, title: "توضیحات محصول", content: "" },
      { id: `tab-${Date.now()}-2`, title: "امکانات و مقایسه", content: "" },
      { id: `tab-${Date.now()}-3`, title: "شرایط فعال‌سازی و گارانتی", content: "" },
      { id: `tab-${Date.now()}-4`, title: "سوالات متداول", content: "" },
    ]);
    setIsEditing(true);
  };

  // Helper to add a new variant row
  const handleAddVariantRow = () => {
    setEditVariants((prev) => [
      ...prev,
      {
        id: `var-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        option1: prev[prev.length - 1]?.option1 || "اختصاصی",
        option2: "۱ ماهه",
        price: Number(editProduct?.price || 0),
        discountPercent: 0,
        inStock: true,
        shortNote: "",
      },
    ]);
  };

  const handleUpdateVariantRow = (idx: number, patch: Partial<ProductVariant>) => {
    setEditVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  };

  const handleMoveVariantRow = (idx: number, dir: -1 | 1) => {
    setEditVariants((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleDeleteVariantRow = (idx: number) => {
    setEditVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  // Helpers for Dynamic Horizontal Tabs
  const handleAddCustomTab = () => {
    setEditCustomTabs((prev) => [
      ...prev,
      {
        id: `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        title: "تب جدید",
        content: "",
      },
    ]);
  };

  const handleLoadDefaultTabs = () => {
    const base = Date.now().toString(36);
    setEditCustomTabs([
      { id: `tab-${base}-1`, title: "توضیحات محصول", content: editProduct?.description || "" },
      {
        id: `tab-${base}-2`,
        title: "امکانات و مقایسه",
        content: featuresText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => `• ${s}`)
          .join("\n"),
      },
      {
        id: `tab-${base}-3`,
        title: "شرایط فعال‌سازی و گارانتی",
        content: purchaseInfoText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => `• ${s}`)
          .join("\n"),
      },
      {
        id: `tab-${base}-4`,
        title: "سوالات متداول",
        content: "نحوه تحویل سفارش چگونه است؟\nپس از ثبت سفارش و تأیید رسید، محصول در کوتاه‌ترین زمان ممکن فعال و تحویل شما می‌گردد.",
      },
    ]);
  };

  const handleUpdateCustomTab = (idx: number, patch: Partial<ProductCustomTab>) => {
    setEditCustomTabs((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const handleMoveCustomTab = (idx: number, dir: -1 | 1) => {
    setEditCustomTabs((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleDeleteCustomTab = (idx: number) => {
    setEditCustomTabs((prev) => prev.filter((_, i) => i !== idx));
  };

  // Save Product (Add or Edit)
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedVariants: ProductVariant[] = editVariants
      .filter((v) => v.option1.trim() || (v.option2 && v.option2.trim()))
      .map((v, i) => ({
        id: v.id || `var-${Date.now().toString(36)}-${i}`,
        option1: v.option1.trim() || "استاندارد",
        ...(v.option2?.trim() ? { option2: v.option2.trim() } : {}),
        price: Math.max(0, Number(v.price || 0)),
        ...(v.originalPrice && Number(v.originalPrice) > 0 ? { originalPrice: Number(v.originalPrice) } : {}),
        discountPercent: Math.max(0, Math.min(99, Number(v.discountPercent || 0))),
        inStock: v.inStock !== false,
        ...(v.shortNote?.trim() ? { shortNote: v.shortNote.trim() } : {}),
      }));

    const cleanedTabs: ProductCustomTab[] = editCustomTabs
      .filter((t) => t.title.trim() && t.content.trim())
      .map((t, i) => ({
        id: t.id || `tab-${Date.now().toString(36)}-${i}`,
        title: t.title.trim(),
        content: t.content.trim(),
      }));

    const inStockVariantPrices = cleanedVariants
      .filter((v) => v.inStock !== false && v.price > 0)
      .map((v) => v.price);
    const computedBasePrice =
      inStockVariantPrices.length > 0
        ? Math.min(...inStockVariantPrices)
        : Number(editProduct?.price || 0);

    if (!editProduct || !editProduct.name || isNaN(computedBasePrice)) {
      alert("لطفاً نام و قیمت معتبر محصول را وارد کنید.");
      return;
    }

    const rawSlug = editProduct.slug?.trim() || editProduct.name.toLowerCase().replace(/\s+/g, "-");
    const cleanSlug = rawSlug.replace(/[^a-zA-Z0-9-_\u0600-\u06FF]/g, "") || (originalProductSlug || `product-${Date.now().toString(36)}`);

    const parsedFeatures = featuresText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedPurchaseInfo = purchaseInfoText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const existingProd = products.find((p) => p.slug === (originalProductSlug || cleanSlug));
    const isLifetime = Boolean(editProduct.isLifetime ?? isProductLifetime(editProduct));

    const fullProduct: Product = {
      ...(existingProd || {}),
      slug: cleanSlug,
      name: editProduct.name.trim(),
      price: computedBasePrice,
      originalPrice: editProduct.originalPrice ? Number(editProduct.originalPrice) : undefined,
      discountPercent: editProduct.discountPercent ? Number(editProduct.discountPercent) : 0,
      duration: isLifetime ? (editProduct.duration?.trim() || "دائمی (بدون اشتراک)") : (editProduct.duration || "۱ ماهه"),
      description: editProduct.description || (isLifetime ? `خرید و دسترسی دائمی به ${editProduct.name}` : `اشتراک ${editProduct.name}`),
      isLifetime: isLifetime,
      featured: Boolean(editProduct.featured || editProduct.badge),
      badge: editProduct.badge?.trim() || (editProduct.featured ? "پیشنهاد ویژه 🔥" : undefined),
      badgeColor: editProduct.badgeColor || "purple",
      categoryId: editProduct.categoryId || rows[0]?.id || "ai",
      features: parsedFeatures.length > 0 ? parsedFeatures : undefined,
      purchaseInfo: parsedPurchaseInfo.length > 0 ? parsedPurchaseInfo : ["اطلاعات پس از خرید ارسال می‌شود."],
      iconUrl: editProduct.iconUrl?.trim() || undefined,
      gallery: (() => {
        const cleaned = (editProduct.gallery || []).map((g) => g.trim()).filter(Boolean);
        return cleaned.length > 0 ? cleaned : undefined;
      })(),
      enableFullscreenGallery: Boolean(editProduct.enableFullscreenGallery),
      imageFit: editProduct.imageFit || "contain",
      inStock: editProduct.inStock !== false,
      rating: editProduct.rating || existingProd?.rating || 5.0,
      reviewCount: editProduct.reviewCount || existingProd?.reviewCount || existingProd?.reviews?.length || 0,
      reviews: editProduct.reviews || existingProd?.reviews || [],
      variantOption1Label: editProduct.variantOption1Label?.trim() || undefined,
      variantOption2Label: editProduct.variantOption2Label?.trim() || undefined,
      variants: cleanedVariants.length > 0 ? cleanedVariants : undefined,
      customTabs: cleanedTabs.length > 0 ? cleanedTabs : undefined,
      requiredFieldLabel: editProduct.requiredFieldLabel?.trim() || undefined,
      requiredFieldPlaceholder: editProduct.requiredFieldPlaceholder?.trim() || undefined,
    };

    let updated: Product[];

    if (originalProductSlug) {
      // ویرایش درجا بر اساس اسلاگ اولیه محصول (جلوگیری از ساخت محصول تکراری یا برهم‌خوردن قیمت)
      updated = products.map((p) => (p.slug === originalProductSlug ? fullProduct : p));
    } else {
      // ثبت محصول جدید
      const exists = products.some((p) => p.slug === fullProduct.slug);
      if (exists) {
        alert("محصولی با این نامک (Slug) از قبل وجود دارد. لطفاً اسلاگ دیگری انتخاب کنید.");
        return;
      }
      updated = [fullProduct, ...products];
    }

    setProducts(updated);
    setIsEditing(false);
    setEditProduct(null);
    setEditVariants([]);
    setEditCustomTabs([]);
    setOriginalProductSlug(null);
    await handlePublishCloud({ products: updated });
  };

  // Delete Product
  const handleDeleteProduct = (slug: string) => {
    if (confirm("آیا از حذف این محصول اطمینان دارید؟")) {
      const updated = products.filter((p) => p.slug !== slug);
      setProducts(updated);
      handlePublishCloud({ products: updated });
    }
  };

  // Open Add/Edit Row Modal
  const handleOpenAddRow = () => {
    setEditRow({
      id: `row-${Date.now().toString(36)}`,
      title: "",
      subtitle: "",
    });
    setIsEditingRow(true);
  };

  const handleOpenEditRow = (row: ProductCategoryRow) => {
    setEditRow({ ...row });
    setIsEditingRow(true);
  };

  // Save Category Row
  const handleSaveRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRow || !editRow.title) {
      alert("لطفاً عنوان ردیف را وارد کنید.");
      return;
    }

    const cleanId = (editRow.id || `row-${Date.now().toString(36)}`).trim();
    const newRow: ProductCategoryRow = {
      id: cleanId,
      title: editRow.title.trim(),
      subtitle: editRow.subtitle?.trim() || undefined,
    };

    const exists = rows.some((r) => r.id === newRow.id);
    let updatedRows: ProductCategoryRow[];
    if (exists) {
      updatedRows = rows.map((r) => (r.id === newRow.id ? newRow : r));
    } else {
      updatedRows = [...rows, newRow];
    }

    setRows(updatedRows);
    handlePublishCloud({ rows: updatedRows });
    setIsEditingRow(false);
    setEditRow(null);
  };

  // Delete Category Row
  const handleDeleteRow = (id: string) => {
    if (rows.length <= 1) {
      alert("حداقل یک ردیف باید در سایت فعال بماند.");
      return;
    }
    if (confirm("آیا از حذف این ردیف مطمئن هستید؟ محصولات این ردیف به ردیف اصلی منتقل می‌شوند.")) {
      const updatedRows = rows.filter((r) => r.id !== id);
      const fallbackId = updatedRows[0]?.id || "ai";
      const updatedProducts = products.map((p) =>
        p.categoryId === id ? { ...p, categoryId: fallbackId } : p
      );
      setRows(updatedRows);
      setProducts(updatedProducts);
      handlePublishCloud({ rows: updatedRows, products: updatedProducts });
    }
  };

  // Change Admin Master PIN (Global Cloud Sync across Laptop, Mobile & Tablet)
  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPin || newPin.length < 4) {
      setPinChangeMsg("رمز عبور باید حداقل ۴ کاراکتر باشد.");
      return;
    }
    const cleanPin = newPin.trim();
    setMasterPin(cleanPin);
    const updatedAdmins = adminUsers.map((u) =>
      u.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()
        ? { ...u, pin: cleanPin }
        : u
    );
    setAdminUsers(updatedAdmins);
    handlePublishCloud({ masterPin: cleanPin, adminUsers: updatedAdmins });
    setNewPin("");
    setPinChangeMsg("رمز عبور مدیر با موفقیت تغییر کرد و در تمام دستگاه‌ها (موبایل و لپ‌تاپ) همگام شد!");
    setTimeout(() => setPinChangeMsg(""), 5000);
  };

  // Admin Management Handlers
  const handleOpenAddAdmin = () => {
    setEditAdminUser({
      id: `admin-${Date.now().toString(36)}`,
      name: "",
      email: "",
      pin: "",
      role: "admin",
      createdAt: new Date().toISOString(),
    });
    setIsEditingAdmin(true);
  };

  const handleOpenEditAdmin = (user: AdminUser) => {
    setEditAdminUser({ ...user });
    setIsEditingAdmin(true);
  };

  const handleSaveAdminUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAdminUser || !editAdminUser.name || !editAdminUser.email || !editAdminUser.pin) {
      alert("لطفاً نام، ایمیل و رمز عبور مدیر را به طور کامل وارد کنید.");
      return;
    }

    const cleanEmail = editAdminUser.email.trim().toLowerCase();
    const cleanPin = editAdminUser.pin.trim();

    const newAdmin: AdminUser = {
      id: editAdminUser.id || `admin-${Date.now().toString(36)}`,
      name: editAdminUser.name.trim(),
      email: cleanEmail,
      pin: cleanPin,
      role: editAdminUser.role || "admin",
      createdAt: editAdminUser.createdAt || new Date().toISOString(),
    };

    const exists = adminUsers.some((u) => u.id === newAdmin.id || u.email.toLowerCase() === cleanEmail);
    let updated: AdminUser[];
    if (exists) {
      updated = adminUsers.map((u) =>
        u.id === newAdmin.id || u.email.toLowerCase() === cleanEmail ? newAdmin : u
      );
    } else {
      updated = [...adminUsers, newAdmin];
    }

    setAdminUsers(updated);
    handlePublishCloud({ adminUsers: updated });
    setIsEditingAdmin(false);
    setEditAdminUser(null);
  };

  const handleDeleteAdmin = (id: string, email: string) => {
    if (email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()) {
      alert("حساب مدیر ارشد اصلی قابل حذف نیست.");
      return;
    }
    if (confirm(`آیا از حذف دسترسی این مدیر اطمینان دارید؟`)) {
      const updated = adminUsers.filter((u) => u.id !== id && u.email.toLowerCase() !== email.toLowerCase());
      setAdminUsers(updated);
      handlePublishCloud({ adminUsers: updated });
    }
  };

  // Reset to default
  const handleResetToDefault = () => {
    if (confirm("آیا می‌خواهید همه محصولات و ردیف‌ها به تنظیمات اولیه کارخانه بازگردند؟")) {
      const resetProds = resetToDefault();
      handlePublishCloud({ products: resetProds, rows: DEFAULT_CATEGORY_ROWS, layout: "1-row" });
    }
  };

  // Open and load version history
  const handleOpenHistory = async () => {
    setIsHistoryOpen(true);
    setIsLoadingHistory(true);
    setSelectedSnapshot(null);
    setPreviewConfig(null);
    try {
      const remote = await fetchRemoteHistory();
      setSnapshots(remote.length > 0 ? remote : getLocalSnapshots());
    } catch {
      setSnapshots(getLocalSnapshots());
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Select a snapshot to inspect differences
  const handleSelectSnapshot = async (snap: ConfigSnapshot) => {
    setSelectedSnapshot(snap);
    if (snap.config) {
      setPreviewConfig(snap.config);
      return;
    }
    if (snap.sha) {
      setIsLoadingPreview(true);
      try {
        const cfg = await fetchSnapshotConfig(snap.sha);
        setPreviewConfig(cfg);
      } catch (e) {
        alert("خطا در بارگذاری پیش‌نمایش نسخه");
      } finally {
        setIsLoadingPreview(false);
      }
    }
  };

  // Confirm rollback to the previewed version
  const handleConfirmRestore = async () => {
    if (!previewConfig) return;
    const timeLabel = selectedSnapshot?.timestamp
      ? new Date(selectedSnapshot.timestamp).toLocaleString("fa-IR")
      : "انتخابی";
    if (!confirm(`آیا مطمئن هستید که می‌خواهید فروشگاه به نسخه تاریخ ${timeLabel} بازگردانی شود؟`)) {
      return;
    }
    setIsRestoring(true);
    try {
      const res = await restoreSnapshot(previewConfig);
      if (res.success) {
        alert("فروشگاه با موفقیت به نسخه انتخابی بازگردانی و منتشر شد! ✓");
        setIsHistoryOpen(false);
      } else {
        alert(`خطا در بازگردانی: ${res.error || "خطای ناشناخته"}`);
      }
    } finally {
      setIsRestoring(false);
    }
  };

  // ---------------- LOGIN SCREEN ----------------
  if (!isAuthenticated) {
    return (
      <div className="aurora min-h-[85vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-border/80 bg-card/90 p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-linear-to-tr from-primary/20 to-accent/20 border border-primary/30 shadow-inner text-primary">
              <Lock className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
              ورود به پنل مدیریت VAICH
            </h1>
            <p className="mt-2 text-xs leading-6 text-muted-foreground sm:text-sm">
              دسترسی امن مدیر فروشگاه برای مدیریت اشتراک‌ها، ردیف‌ها و چیدمان
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {authError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-500">
                {authError}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">
                ایمیل اختصاصی مدیریت (اجباری):
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={inputEmail}
                onChange={(e) => setInputEmail(e.target.value)}
                placeholder="ایمیل مدیر را وارد کنید"
                className="w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm outline-none transition-colors focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">
                رمز عبور اختصاصی پنل (اجباری):
              </label>
              <input
                type="password"
                dir="ltr"
                required
                value={inputPin}
                onChange={(e) => setInputPin(e.target.value)}
                placeholder="رمز عبور مدیر را وارد کنید"
                className="w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm outline-none transition-colors focus:border-primary"
              />
            </div>

            <button
              type="submit"
              className="neon-gradient w-full rounded-2xl py-3.5 text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>ورود به پنل مدیریت</span>
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/" className="text-xs text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1">
              <span>بازگشت به صفحه اصلی فروشگاه</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- AUTHENTICATED ADMIN DASHBOARD ----------------
  const featuredCount = products.filter((p) => p.featured || p.badge).length;
  const discountedCount = products.filter((p) => p.originalPrice || p.discountPercent).length;

  const handleToggleTheme = () => {
    if (typeof window === "undefined") return;
    const current = localStorage.getItem("vaich-theme") || "light";
    const nextTheme = current === "dark" ? "light" : "dark";
    localStorage.setItem("vaich-theme", nextTheme);
    document.documentElement.setAttribute("data-theme", nextTheme);
    if (nextTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20 selection:bg-primary/20">
      {/* Top Admin Header Bar - Modern Glassmorphism */}
      <div className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl shadow-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-linear-to-br from-primary/25 to-accent/25 border border-primary/30 text-primary shadow-xs">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black text-foreground tracking-tight">
                  پنل مدیریت هوشمند VAICH
                </h1>
                <span className="hidden sm:inline-flex rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                  {currentUser?.role === "superadmin" ? "مدیر کل ارشد" : "مدیر سیستم"}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <span>کاربر فعال:</span>
                <span className="font-semibold text-foreground">{currentUser?.name || "مدیر ارشد"}</span>
                <span>•</span>
                <span className="text-emerald-500 font-medium">سشن امن SSL</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              title="تغییر تم تاریک / روشن"
              className="grid h-9 w-9 place-items-center rounded-xl border border-border/70 bg-card text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
            >
              <Sun className="h-4 w-4 dark:hidden" />
              <Moon className="h-4 w-4 hidden dark:block" />
            </button>
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-card px-3.5 py-1.5 text-xs font-bold text-foreground hover:bg-secondary transition-colors"
            >
              <span>مشاهده فروشگاه</span>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-1.5 text-xs font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 space-y-6">
        {/* Executive KPI Overview Cards */}
        <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4">
          <div className="rounded-3xl border border-border/70 bg-card/70 backdrop-blur-md p-4 sm:p-5 relative overflow-hidden group hover:border-primary/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold text-muted-foreground">محصولات فروشگاه</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Package className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-foreground">{toPersianDigits(products.length)}</span>
              <span className="text-[11px] text-emerald-500 font-bold">({toPersianDigits(featuredCount)} ویژه)</span>
            </div>
            <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground truncate">
              {toPersianDigits(discountedCount)} محصول دارای تخفیف فعال
            </p>
          </div>

          <div className="rounded-3xl border border-border/70 bg-card/70 backdrop-blur-md p-4 sm:p-5 relative overflow-hidden group hover:border-blue-500/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold text-muted-foreground">مقالات مجله سئو</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-500">
                <BookOpen className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-black text-foreground">{toPersianDigits(blogPosts.length)}</span>
              <span className="text-[11px] text-blue-500 font-bold">منتشرشده</span>
            </div>
            <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground truncate">
              پوشش کامل پرچمداران ۲۰۲۶ و پلنر
            </p>
          </div>

          <div className="rounded-3xl border border-border/70 bg-card/70 backdrop-blur-md p-4 sm:p-5 relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold text-muted-foreground">سئو و ایندکس گوگل</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <Globe className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-black text-emerald-500">تایید شده ✓</span>
            </div>
            <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground truncate">
              robots.txt باز • ۲۵ آدرس در sitemap
            </p>
          </div>

          <div className="rounded-3xl border border-border/70 bg-card/70 backdrop-blur-md p-4 sm:p-5 relative overflow-hidden group hover:border-purple-500/40 transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold text-muted-foreground">سرور و کلاود</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400">
                <Activity className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-xl sm:text-2xl font-black text-purple-400">زنده و پایدار</span>
            </div>
            <p className="mt-1 text-[10px] sm:text-[11px] text-muted-foreground truncate">
              کلادفلر Edge • دیتابیس سوپابیس
            </p>
          </div>
        </div>

        {/* Modern Pill Navigation Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
          {[
            { id: "products", label: "محصولات", count: products.length, icon: Package },
            { id: "rows", label: "ردیف‌ها", count: rows.length, icon: Layers },
            { id: "layout", label: "چیدمان", count: null, icon: LayoutGrid, subtitle: layout === "1-row" ? "۱ ردیفه" : layout === "2-row" ? "۲ ردیفه" : "شبکه‌ای" },
            { id: "admins", label: "مدیران", count: adminUsers.length, icon: Users },
            { id: "banner", label: "بنر هیرو", count: null, icon: ImageIcon },
            { id: "reviews", label: "نظرات", count: products.reduce((acc, p) => acc + (p.reviews?.length || 0), 0), icon: Star },
            { id: "coupons", label: "کد تخفیف", count: null, icon: KeyRound },
            { id: "blog", label: "مقالات وبلاگ", count: blogPosts.length, icon: BookOpen },
            { id: "settings", label: "تنظیمات", count: null, icon: KeyRound },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "relative inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all duration-200 shrink-0 cursor-pointer select-none",
                  isActive
                    ? "bg-primary text-white shadow-lg shadow-primary/30 ring-2 ring-primary/20 scale-[1.02]"
                    : "border border-border/70 bg-card/70 backdrop-blur-xs text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? "text-white" : "text-primary")} />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    {toPersianDigits(tab.count)}
                  </span>
                )}
                {tab.subtitle && (
                  <span
                    className={cn(
                      "text-[10px] font-medium hidden md:inline-block",
                      isActive ? "text-white/80" : "text-muted-foreground"
                    )}
                  >
                    ({tab.subtitle})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Global Cloud Persistence & Multi-Device Sync Bar */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-purple-500/30 bg-purple-500/10 p-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <div className="text-xs">
              <div className="font-bold text-foreground flex items-center gap-2">
                <span>همگام‌سازی ابری سراسری (فعال و متصل ✓)</span>
                {lastCloudSync && (
                  <span className="text-[10px] text-muted-foreground font-normal">
                    (آخرین همگام‌سازی: {new Date(lastCloudSync).toLocaleTimeString("fa-IR")})
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-muted-foreground text-[11px]">
                هر تغییری در این پنل اعمال کنید، بلافاصله در فضای ابری ذخیره شده و روی تمام دستگاه‌ها (موبایل، کامپیوتر و تبلت) برای همه بازدیدکنندگان زنده اعمال می‌شود.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenHistory}
              className="flex items-center gap-1.5 rounded-xl border border-primary/40 bg-card hover:bg-secondary active:scale-95 text-foreground px-3.5 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer"
              title="مشاهده تاریخچه تغییرات، پیش‌نمایش و بازگردانی در صورت اشتباه"
            >
              <History className="h-3.5 w-3.5 text-primary" />
              <span>تاریخچه و بازگردانی ↺</span>
            </button>

            <button
              type="button"
              disabled={isCloudSyncing}
              onClick={() => handlePublishCloud()}
              className="flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white px-4 py-2 text-xs font-bold shadow-md transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isCloudSyncing ? "animate-spin" : ""}`} />
              <span>{isCloudSyncing ? "در حال ذخیره در سرور ابری..." : "انتشار سراسری در سرور"}</span>
            </button>
          </div>
        </div>

        {cloudSyncMsg && (
          <div
            className={`mt-3 rounded-2xl border p-3.5 text-xs font-bold transition-all ${
              cloudSyncMsg.startsWith("❌")
                ? "border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-300"
                : cloudSyncMsg.startsWith("✅")
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : "border-purple-500/40 bg-purple-500/15 text-purple-700 dark:text-purple-300 animate-pulse"
            }`}
          >
            {cloudSyncMsg}
          </div>
        )}

        {/* ---------------- TAB 1: PRODUCTS MANAGEMENT ---------------- */}
        {activeTab === "products" && (
          <div className="mt-6 space-y-6">
            {/* Quick Stats & Add Button */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-border/80 bg-card p-4">
                <span className="text-xs text-muted-foreground">کل محصولات</span>
                <p className="mt-1 text-2xl font-black text-foreground">
                  {toPersianDigits(products.length)}
                </p>
              </div>

              <div className="rounded-3xl border border-border/80 bg-card p-4">
                <span className="text-xs text-muted-foreground">محصولات برچسب‌دار</span>
                <p className="mt-1 text-2xl font-black text-primary">
                  {toPersianDigits(featuredCount)}
                </p>
              </div>

              <div className="rounded-3xl border border-border/80 bg-card p-4">
                <span className="text-xs text-muted-foreground">دارای تخفیف فعال</span>
                <p className="mt-1 text-2xl font-black text-emerald-500">
                  {toPersianDigits(discountedCount)}
                </p>
              </div>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={handleOpenAddProduct}
                  className="neon-gradient flex h-full w-full items-center justify-center gap-2 rounded-3xl p-4 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Plus className="h-5 w-5" />
                  <span>افزودن محصول جدید</span>
                </button>
              </div>
            </div>

            {/* Products Table */}
            <div className="rounded-3xl border border-border/80 bg-card overflow-hidden shadow-xs">
              <div className="border-b border-border/60 p-4 sm:px-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    لیست اشتراک‌ها و محصولات فروشگاه
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    برای جابه‌جایی ترتیب نمایش در سایت، روی ردیف یا دستگیره کنار محصول نگه دارید و به بالا یا پایین بکشید (یا از فلش‌ها استفاده کنید)؛ تغییر ترتیب بلافاصله روی سرور ابری ذخیره می‌شود.
                  </p>
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-primary/25 bg-primary/8 px-3 py-1.5 text-[11px] font-bold text-primary shrink-0">
                  <GripVertical className="h-3.5 w-3.5" />
                  نگه دارید و جابه‌جا کنید
                </span>
              </div>

              <div className="divide-y divide-border/60">
                {displayProducts.map((p, idx) => {
                  const hasBadge = Boolean(p.badge || p.featured);
                  const rowObj = rows.find((r) => r.id === (p.categoryId || "ai"));
                  const isDraggingThis = draggingSlug === p.slug;

                  return (
                    <div
                      key={p.slug}
                      ref={(el) => {
                        if (el) dragRowNodesRef.current.set(p.slug, el);
                        else dragRowNodesRef.current.delete(p.slug);
                      }}
                      onPointerDown={(e) => handleProductRowPointerDown(e, p.slug, false)}
                      className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 transition-all duration-200 select-none ${
                        isDraggingThis
                          ? "relative z-20 scale-[1.015] bg-primary/10 ring-2 ring-primary/60 shadow-[0_14px_35px_rgba(0,0,0,0.22)] rounded-2xl cursor-grabbing"
                          : draggingSlug
                          ? "opacity-90"
                          : "hover:bg-secondary/20"
                      }`}
                    >
                      {/* Product Info + Drag Handle */}
                      <div className="flex items-center gap-2.5 sm:gap-3.5">
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onPointerDown={(e) => handleProductRowPointerDown(e, p.slug, true)}
                            className="grid h-9 w-7 place-items-center rounded-xl border border-border/60 bg-secondary/40 text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/10 cursor-grab active:cursor-grabbing touch-none transition-colors"
                            title="نگه دارید و برای تغییر ترتیب به بالا یا پایین بکشید"
                            aria-label={`جابه‌جایی ترتیب ${p.name}`}
                          >
                            <GripVertical className="h-4 w-4" />
                          </button>
                          <div className="flex flex-col items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleMoveProductStep(p.slug, -1)}
                              disabled={idx === 0}
                              className="grid h-4 w-5 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                              title="انتقال به بالاتر (اولِ ردیف)"
                              aria-label={`انتقال ${p.name} به بالا`}
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <span className="text-[10px] font-black text-muted-foreground leading-none">
                              {toPersianDigits(idx + 1)}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleMoveProductStep(p.slug, 1)}
                              disabled={idx === displayProducts.length - 1}
                              className="grid h-4 w-5 place-items-center rounded text-muted-foreground hover:text-primary hover:bg-primary/10 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                              title="انتقال به پایین‌تر"
                              aria-label={`انتقال ${p.name} به پایین`}
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <ServiceIcon
                          slug={p.slug}
                          {...(p.iconUrl ? { iconUrl: p.iconUrl } : {})}
                          {...(p.imageFit ? { imageFit: p.imageFit } : {})}
                          className="h-12 w-12"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 dir="rtl" style={{ unicodeBidi: "isolate" }} className="font-bold text-foreground">
                              {formatRtlSafeTitle(p.name)}
                            </h3>
                            {hasBadge && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold text-white shadow-xs ${
                                  p.badgeColor === "fire"
                                    ? "bg-linear-to-r from-rose-500 to-amber-500"
                                    : p.badgeColor === "emerald"
                                    ? "bg-emerald-600"
                                    : p.badgeColor === "blue"
                                    ? "bg-blue-600"
                                    : p.badgeColor === "amber"
                                    ? "bg-amber-400 text-slate-950"
                                    : "bg-linear-to-r from-primary to-accent"
                                }`}
                              >
                                {p.badge || "پیشنهاد ویژه 🔥"}
                              </span>
                            )}
                            {(() => {
                              const ps = getProductPricingSummary(p);
                              return ps.maxDiscountPercent > 0 ? (
                                <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-bold text-rose-500 border border-rose-500/20">
                                  %{toPersianDigits(ps.maxDiscountPercent)} تخفیف
                                </span>
                              ) : null;
                            })()}
                            {p.variants && p.variants.length > 0 && (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary border border-primary/20">
                                {toPersianDigits(p.variants.length)} پلن
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span>شناسه: <code className="text-foreground">{p.slug}</code></span>
                            {isProductLifetime(p) ? (
                              <span className="inline-flex items-center gap-1 font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 text-[11px]">
                                <span>♾️</span> دسترسی دائمی
                              </span>
                            ) : (
                              p.duration && <span>مدت: {p.duration}</span>
                            )}
                            <span>ردیف: <span className="font-medium text-foreground">{rowObj?.title || "اصلی"}</span></span>
                          </div>
                        </div>
                      </div>

                      {/* Price Details */}
                      <div className="flex items-baseline gap-2 sm:text-left">
                        {(() => {
                          const ps = getProductPricingSummary(p);
                          if (ps.isOutOfStock) {
                            return <span className="text-sm font-black text-rose-500">ناموجود</span>;
                          }
                          if (ps.isRange) {
                            return (
                              <span className="gradient-text text-sm sm:text-base font-black">
                                از {formatPriceNumber(ps.minPrice)} تا {formatPrice(ps.maxPrice)}
                              </span>
                            );
                          }
                          return (
                            <>
                              <span className="gradient-text text-lg font-black">
                                {formatPrice(ps.minPrice)}
                              </span>
                              {ps.singleOriginalPrice && ps.maxDiscountPercent > 0 && (
                                <span className="text-xs text-muted-foreground line-through">
                                  {formatPrice(ps.singleOriginalPrice)}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </div>

                      {/* Action Controls */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* 1-Click Toggle ویژه */}
                        <button
                          type="button"
                          onClick={() => handleToggleFeatured(p.slug)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                            hasBadge
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Star className={`h-3.5 w-3.5 ${hasBadge ? "fill-primary text-primary" : "text-muted-foreground"}`} />
                          <span>{hasBadge ? "برچسب فعال" : "افزودن برچسب"}</span>
                        </button>

                        {/* 1-Click Toggle موجود / ناموجود */}
                        <button
                          type="button"
                          onClick={() => handleToggleInStock(p.slug)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                            p.inStock !== false
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20"
                          }`}
                          title="تغییر وضعیت موجودی"
                        >
                          <span className={`h-2 w-2 rounded-full ${p.inStock !== false ? "bg-emerald-400" : "bg-rose-400"}`} />
                          <span>{p.inStock !== false ? "موجود است ✓" : "ناموجود ✕"}</span>
                        </button>

                        {/* Quick Discount Presets */}
                        <div className="hidden lg:flex items-center gap-1 rounded-xl border border-border/70 bg-secondary/30 p-1">
                          <button
                            type="button"
                            onClick={() => handleApplyDiscount(p.slug, 10)}
                            className="rounded-lg px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-card hover:text-foreground"
                          >
                            ۱۰٪
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyDiscount(p.slug, 20)}
                            className="rounded-lg px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-card hover:text-foreground"
                          >
                            ۲۰٪
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyDiscount(p.slug, 30)}
                            className="rounded-lg px-2 py-0.5 text-[10px] font-medium text-muted-foreground hover:bg-card hover:text-foreground"
                          >
                            ۳۰٪
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApplyDiscount(p.slug, 0)}
                            className="rounded-lg px-2 py-0.5 text-[10px] font-medium text-rose-500 hover:bg-rose-500/10"
                          >
                            حذف تخفیف
                          </button>
                        </div>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditProduct(p)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>ویرایش</span>
                        </button>

                        {/* Delete Button */}
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.slug)}
                          className="inline-flex items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/5 p-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500 hover:text-white transition-all"
                          title="حذف محصول"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 2: ROW & CATEGORY MANAGER ---------------- */}
        {activeTab === "rows" && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-border/80 bg-card p-6">
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  مدیریت ردیف‌های اختصاصی صفحه اصلی
                </h2>
                <p className="mt-1 text-xs text-muted-foreground leading-5">
                  می‌توانید هر تعداد ردیف جدید (مثل پلنرها، ابزارها، اکانت‌های اختصاصی یا محصولات دیگر) اضافه کنید و محصولات مورد نظر را در آن قرار دهید.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddRow}
                className="neon-gradient shrink-0 rounded-2xl px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 inline-flex items-center gap-1.5"
              >
                <Plus className="h-4 w-4" />
                <span>افزودن ردیف جدید</span>
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {rows.map((row) => {
                const count = products.filter((p) => (p.categoryId || "ai") === row.id).length;

                return (
                  <div key={row.id} className="rounded-3xl border border-border/80 bg-card p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded-xl bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                        شناسه ردیف: {row.id}
                      </span>
                      <span className="text-xs text-muted-foreground font-medium">
                        {toPersianDigits(count)} محصول
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-foreground">{row.title}</h3>
                    {row.subtitle && (
                      <p className="text-xs text-muted-foreground leading-5">{row.subtitle}</p>
                    )}

                    <div className="flex items-center gap-2 pt-2 border-t border-border/60">
                      <button
                        type="button"
                        onClick={() => handleOpenEditRow(row)}
                        className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary/50 px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary transition-all"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>ویرایش عنوان</span>
                      </button>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500 hover:text-white transition-all"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف ردیف</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ---------------- TAB 3: LAYOUT CONTROLLER ---------------- */}
        {activeTab === "layout" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-3xl border border-border/80 bg-card p-6">
              <h2 className="text-lg font-bold text-foreground">
                تعیین چیدمان پیش‌فرض نوار اکانت‌ها برای کاربران
              </h2>
              <p className="mt-1 text-xs text-muted-foreground leading-5">
                شما تعیین می‌کنید کاربران محصولات را در ۱ ردیف، ۲ ردیف یا شبکه‌ای ببینند. کاربران عادی دسترسی به تغییر این ظاهر را در سایت ندارند.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {/* 1-Row Mode */}
                <div
                  onClick={() => {
                    setLayout("1-row");
                    handlePublishCloud({ layout: "1-row" });
                  }}
                  className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                    layout === "1-row"
                      ? "border-primary bg-primary/10 shadow-md ring-2 ring-primary/40"
                      : "border-border bg-secondary/30 hover:border-border/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Rows className="h-5 w-5" />
                    </span>
                    {layout === "1-row" && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        فعال
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-bold text-foreground">۱ ردیفه (اسلایدر ۳بعدی تک ردیفه)</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-5">
                    محصولات در یک ردیف تمیز قرار گرفته و با دکمه‌ها و لمس به چپ و راست حرکت می‌کنند.
                  </p>
                </div>

                {/* 2-Row Mode */}
                <div
                  onClick={() => {
                    setLayout("2-row");
                    handlePublishCloud({ layout: "2-row" });
                  }}
                  className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                    layout === "2-row"
                      ? "border-primary bg-primary/10 shadow-md ring-2 ring-primary/40"
                      : "border-border bg-secondary/30 hover:border-border/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Columns className="h-5 w-5" />
                    </span>
                    {layout === "2-row" && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        فعال
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-bold text-foreground">۲ ردیفه (اسلایدر ۲ طبقه همزمان)</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-5">
                    کارت‌ها در دو ردیف همزمان و فشرده قرار گرفته و همزمان اسکرول می‌شوند.
                  </p>
                </div>

                {/* Grid Mode */}
                <div
                  onClick={() => {
                    setLayout("grid");
                    handlePublishCloud({ layout: "grid" });
                  }}
                  className={`cursor-pointer rounded-2xl border p-5 transition-all ${
                    layout === "grid"
                      ? "border-primary bg-primary/10 shadow-md ring-2 ring-primary/40"
                      : "border-border bg-secondary/30 hover:border-border/80"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <LayoutGrid className="h-5 w-5" />
                    </span>
                    {layout === "grid" && (
                      <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-white">
                        فعال
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-bold text-foreground">شبکه‌ای چندستونه</h3>
                  <p className="mt-1 text-xs text-muted-foreground leading-5">
                    محصولات در ستون‌ها و ردیف‌های منظم باز شده و کل صفحه را پر می‌کنند.
                  </p>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                ✓ تنظیمات به طور خودکار ذخیره شده و هم‌اکنون برای تمام بازدیدکنندگان اعمال است.
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 4: ADMIN USERS MANAGEMENT ---------------- */}
        {activeTab === "admins" && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-border/80 bg-card p-6">
              <div>
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <span>مدیریت مدیران و دسترسی‌های فروشگاه</span>
                </h2>
                <p className="mt-1 text-xs text-muted-foreground leading-5">
                  مدیران جدید را با ایمیل و رمز اختصاصی تعریف کنید. تمام تغییرات بلافاصله در سرور ابری ثبت شده و در هر دو دستگاه موبایل و لپ‌تاپ فوراً معتبر است.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddAdmin}
                className="neon-gradient shrink-0 rounded-2xl px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 inline-flex items-center gap-1.5"
              >
                <UserPlus className="h-4 w-4" />
                <span>افزودن مدیر جدید</span>
              </button>
            </div>

            <div className="rounded-3xl border border-border/80 bg-card overflow-hidden shadow-xs">
              <div className="border-b border-border/60 p-4 sm:px-6">
                <h3 className="text-base font-bold text-foreground">
                  لیست مدیران مجاز فروشگاه
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  مدیران می‌توانند با ایمیل اختصاصی خود وارد پنل شده و محصولات، قیمت‌ها و ردیف‌ها را مدیریت کنند.
                </p>
              </div>

              <div className="divide-y divide-border/60">
                {adminUsers.map((admin) => {
                  const isMaster = admin.email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

                  return (
                    <div
                      key={admin.id}
                      className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 hover:bg-secondary/20 transition-colors"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary font-bold">
                          {isMaster ? <Shield className="h-5 w-5" /> : <UserCheck className="h-5 w-5" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-foreground">{admin.name}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isMaster
                                  ? "bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30"
                                  : admin.role === "admin"
                                  ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30"
                                  : "bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-500/30"
                              }`}
                            >
                              {isMaster
                                ? "مدیر ارشد (مالک کل)"
                                : admin.role === "admin"
                                ? "مدیر فروشگاه"
                                : "ویرایشگر محتوا"}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              <span dir="ltr">{admin.email}</span>
                            </span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <KeyRound className="h-3 w-3" />
                              <span>رمز: <code className="text-foreground">••••••••</code></span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditAdmin(admin)}
                          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary hover:text-primary transition-colors"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>ویرایش / تغییر رمز</span>
                        </button>

                        {!isMaster && (
                          <button
                            type="button"
                            onClick={() => handleDeleteAdmin(admin.id, admin.email)}
                            className="inline-flex items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500 hover:text-white transition-all"
                            title="حذف دسترسی مدیر"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB: HERO PROMO BANNER ---------------- */}
        {activeTab === "banner" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-3xl border border-border/80 bg-card p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-primary" />
                    <span>مدیریت عکس تبلیغات و بنر صفحه اصلی (هیرو)</span>
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground leading-5">
                    می‌توانید عکس هیرو بالای صفحه اصلی را تغییر دهید، بنر تبلیغاتی یا معرفی محصول جدید بارگذاری کنید و لینک دلخواه برای کلیک روی بنر تعیین کنید.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetBanner}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-secondary/50 px-4 py-2.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>بازنشانی به بنر پیش‌فرض</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveBanner}
                    className="neon-gradient inline-flex items-center gap-1.5 rounded-2xl px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    <span>ذخیره و انتشار بنر</span>
                  </button>
                </div>
              </div>

              {bannerSaveMsg && (
                <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/10 p-3 text-xs font-bold text-primary">
                  {bannerSaveMsg}
                </div>
              )}

              {/* Banner Live Preview and Controls */}
              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                {/* Preview Frame */}
                <div className="lg:col-span-7 flex flex-col justify-center">
                  <span className="text-xs font-bold text-foreground mb-2 block">
                    پیش‌نمایش زنده در صفحه اصلی:
                  </span>
                  <div className="relative aspect-4/3 w-full overflow-hidden rounded-3xl border border-border/70 bg-secondary/30 shadow-xl group">
                    <img
                      src={bannerConfig.imageUrl || "/promo-banner.webp"}
                      alt={bannerConfig.altText || "پیش‌نمایش بنر تبلیغاتی"}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-102"
                    />
                    <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-[11px] text-white/90 font-medium">
                      <span className="bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-xl">
                        {bannerConfig.linkUrl ? `لینک مقصد: ${bannerConfig.linkUrl}` : "بدون لینک مقصد (فقط نمایش)"}
                      </span>
                      <span className="bg-primary/80 backdrop-blur-xs px-2.5 py-1 rounded-xl font-bold">
                        بنر فعال هیرو
                      </span>
                    </div>
                  </div>
                </div>

                {/* Form Controls */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Upload file */}
                  <div className="rounded-2xl border border-border/80 bg-secondary/20 p-4 space-y-3">
                    <span className="text-xs font-bold text-foreground block">
                      آپلود تصویر بنر از سیستم یا موبایل:
                    </span>
                    <label className="cursor-pointer flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-primary/50 bg-primary/5 p-5 text-center hover:bg-primary/10 transition-all">
                      <Upload className="h-6 w-6 text-primary" />
                      <span className="text-xs font-bold text-primary">
                        {isCompressingBanner
                          ? "در حال پردازش و بهینه‌سازی بنر..."
                          : "انتخاب فایل تصویر جدید"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        فرمت‌های PNG، JPG، WebP (بهینه‌سازی خودکار انجام می‌شود)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isCompressingBanner}
                        onChange={handleBannerFileUpload}
                        className="hidden"
                      />
                    </label>

                    {bannerUploadError && (
                      <p className="text-[11px] text-rose-500 font-medium">
                        {bannerUploadError}
                      </p>
                    )}
                  </div>

                  {/* Direct Image URL */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      یا آدرس اینترنتی تصویر مستقیم (URL):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={bannerConfig.imageUrl || ""}
                      onChange={(e) =>
                        setBannerConfig((prev) => ({ ...prev, imageUrl: e.target.value }))
                      }
                      placeholder="/promo-banner.webp یا https://..."
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary"
                    />
                  </div>

                  {/* Destination Link */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      لینک مقصد هنگام کلیک کاربر روی بنر (اختیاری):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={bannerConfig.linkUrl || ""}
                      onChange={(e) =>
                        setBannerConfig((prev) => ({ ...prev, linkUrl: e.target.value }))
                      }
                      placeholder="مثلاً: /products یا https://t.me/..."
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary"
                    />
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      اگر خالی باشد، بنر فقط یک تصویر جذاب بدون تغییر صفحه خواهد بود.
                    </p>
                  </div>

                  {/* Alt text */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      متن جایگزین (SEO / Alt Text):
                    </label>
                    <input
                      type="text"
                      value={bannerConfig.altText || ""}
                      onChange={(e) =>
                        setBannerConfig((prev) => ({ ...prev, altText: e.target.value }))
                      }
                      placeholder="توضیح عکس برای موتورهای جستجو"
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary"
                    />
                  </div>

                  {/* Hero Slides Slider Manager */}
                  <div className="pt-4 border-t border-border/60 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs sm:text-sm font-black text-foreground">
                          مدیریت اسلایدهای بنر هیرو (اسلایدر سه‌بعدی صفحه اصلی)
                        </h4>
                        <p className="text-[11px] text-muted-foreground">
                          اسلایدها را ویرایش، جابه‌جا، فعال/غیرفعال یا اضافه کنید.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSlidesConfig((prev) => [
                            ...prev,
                            {
                              id: `slide-${Date.now()}`,
                              title: "پیشنهاد ویژه وایچ",
                              subtitle: "توضیحات کوتاه بنر تبلیغاتی",
                              badgeText: "جدید",
                              priceText: "تحویل فوری",
                              ctaLabel: "مشاهده و خرید",
                              imageUrl: "/hero-ai.webp",
                              linkUrl: "/products",
                              active: true,
                            },
                          ])
                        }
                        className="rounded-xl bg-primary/15 border border-primary/30 px-3 py-1.5 text-[11px] font-bold text-primary hover:bg-primary/25 transition-colors cursor-pointer"
                      >
                        + افزودن اسلاید
                      </button>
                    </div>

                    <div className="space-y-3">
                      {slidesConfig.map((slide, sIdx) => (
                        <div key={slide.id} className="rounded-2xl border border-border/80 bg-background/50 p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-foreground">
                              اسلاید {sIdx + 1}: {slide.title || "بدون عنوان"}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <label className="inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={slide.active !== false}
                                  onChange={(e) =>
                                    setSlidesConfig((prev) =>
                                      prev.map((s, i) => (i === sIdx ? { ...s, active: e.target.checked } : s)),
                                    )
                                  }
                                />
                                <span>فعال</span>
                              </label>
                              {sIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSlidesConfig((prev) => {
                                      const next = [...prev];
                                      [next[sIdx - 1], next[sIdx]] = [next[sIdx], next[sIdx - 1]];
                                      return next;
                                    })
                                  }
                                  className="rounded-lg border border-border px-2 py-0.5 text-[10px] hover:bg-secondary cursor-pointer"
                                >
                                  بالا
                                </button>
                              )}
                              {slidesConfig.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => setSlidesConfig((prev) => prev.filter((_, i) => i !== sIdx))}
                                  className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                                >
                                  حذف
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              value={slide.title}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, title: e.target.value } : s)),
                                )
                              }
                              placeholder="عنوان اسلاید"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                            <input
                              type="text"
                              value={slide.priceText || ""}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, priceText: e.target.value } : s)),
                                )
                              }
                              placeholder="قیمت / برچسب قیمت (مثلاً فقط ۲۹۹,۰۰۰ تومان)"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                            <input
                              type="text"
                              value={slide.subtitle || ""}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, subtitle: e.target.value } : s)),
                                )
                              }
                              placeholder="زیرعنوان"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary sm:col-span-2"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={slide.imageUrl}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, imageUrl: e.target.value } : s)),
                                )
                              }
                              placeholder="آدرس تصویر (/promo-banner.webp)"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                            <input
                              type="text"
                              dir="ltr"
                              value={slide.linkUrl || ""}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, linkUrl: e.target.value } : s)),
                                )
                              }
                              placeholder="لینک مقصد (/products/vaich-life-planner)"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                            <input
                              type="text"
                              value={slide.badgeText || ""}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, badgeText: e.target.value } : s)),
                                )
                              }
                              placeholder="متن نشان بالا (مثلاً پرفروش)"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                            <input
                              type="text"
                              value={slide.ctaLabel || ""}
                              onChange={(e) =>
                                setSlidesConfig((prev) =>
                                  prev.map((s, i) => (i === sIdx ? { ...s, ctaLabel: e.target.value } : s)),
                                )
                              }
                              placeholder="متن دکمه (مثلاً مشاهده و خرید)"
                              className="rounded-xl border border-border bg-background/70 px-3 py-2 text-xs outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* دکمه برجسته ذخیره پایین فرم مخصوص کاربران موبایل */}
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={isCloudSyncing}
                      onClick={handleSaveBanner}
                      className="neon-gradient w-full flex items-center justify-center gap-2 rounded-2xl py-3 text-xs font-black text-white shadow-lg transition-transform hover:scale-102 cursor-pointer disabled:opacity-50"
                    >
                      {isCloudSyncing ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>در حال ذخیره و انتشار سراسری در سرور...</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          <span>ذخیره و انتشار نهایی بنر در سایت</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ---------------- SECTION 2: IN-ARTICLE PROMO BANNER ---------------- */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-emerald-500" />
                    <span>تبلیغات درون مقاله‌ها (بنر نواری و پیشنهاد ویژه وبلاگ)</span>
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground leading-5">
                    این بنر به شکل یک کادر شکیل و استاندارد در میانه مقالات وبلاگ نمایش داده می‌شود و کاربران علاقه‌مند را به سمت خرید یا صفحات فرود هدایت می‌کند.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetInArticleBanner}
                    className="inline-flex items-center gap-1.5 rounded-2xl border border-border bg-secondary/50 px-4 py-2.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>بازنشانی به پیش‌فرض</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveInArticleBanner}
                    className="inline-flex items-center gap-1.5 rounded-2xl bg-linear-to-r from-emerald-500 to-teal-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    <span>ذخیره و انتشار بنر مقالات</span>
                  </button>
                </div>
              </div>

              {inArticleSaveMsg && (
                <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {inArticleSaveMsg}
                </div>
              )}

              {/* Status Switch */}
              <div className="mt-6 flex items-center justify-between p-4 rounded-2xl border border-border bg-secondary/20">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${inArticleConfig.enabled ? "bg-emerald-500 animate-pulse" : "bg-muted-foreground"}`} />
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      وضعیت نمایش بنر در مقالات وبلاگ
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {inArticleConfig.enabled
                        ? "فعال — در تمام مقالات وبلاگ بین پاراگراف‌ها نمایش داده می‌شود."
                        : "غیرفعال — بنر در مقالات مخفی است."}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setInArticleConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
                  }
                  className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    inArticleConfig.enabled ? "bg-emerald-500" : "bg-muted"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      inArticleConfig.enabled ? "translate-x-0" : "-translate-x-6"
                    }`}
                  />
                </button>
              </div>

              {/* In-Article Banner Live Preview and Controls */}
              <div className="mt-6 grid gap-6 lg:grid-cols-12">
                {/* Live Preview */}
                <div className="lg:col-span-7 flex flex-col justify-center">
                  <span className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5">
                    <Eye className="h-4 w-4 text-primary" />
                    <span>پیش‌نمایش زنده در متن مقاله:</span>
                  </span>

                  {/* The Preview Card */}
                  <div className="relative overflow-hidden rounded-2xl border border-border/80 border-r-4 border-r-emerald-500 bg-card/85 p-4 sm:p-5 shadow-sm transition-all">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                      {inArticleConfig.imageUrl && (
                        <div className="relative w-full sm:w-40 aspect-[4/3] shrink-0 overflow-hidden rounded-xl border border-border/60 bg-secondary/40">
                          <img
                            src={inArticleConfig.imageUrl}
                            alt={inArticleConfig.title}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div className="flex-1 space-y-2 text-right">
                        {inArticleConfig.badge && (
                          <span className="inline-block rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                            {inArticleConfig.badge}
                          </span>
                        )}
                        <h4 className="text-sm sm:text-base font-extrabold text-foreground leading-snug">
                          {inArticleConfig.title || "عنوان تبلیغات درون متنی"}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-6 line-clamp-2">
                          {inArticleConfig.description || "توضیحات معرفی محصول یا اشتراک"}
                        </p>
                        <div className="pt-1">
                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs">
                            <span>{inArticleConfig.buttonText || "مشاهده و خرید"}</span>
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Controls */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Upload Image */}
                  <div className="rounded-2xl border border-border/80 bg-secondary/20 p-4 space-y-3">
                    <span className="text-xs font-bold text-foreground block">
                      تصویر بنر مقاله (اختیاری):
                    </span>
                    <label className="cursor-pointer flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-emerald-500/50 bg-emerald-500/5 p-4 text-center hover:bg-emerald-500/10 transition-all">
                      <Upload className="h-5 w-5 text-emerald-500" />
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {isCompressingInArticle
                          ? "در حال بهینه‌سازی تصویر..."
                          : "آپلود تصویر جدید"}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        فرمت‌های PNG، JPG، WebP
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isCompressingInArticle}
                        onChange={handleInArticleFileUpload}
                        className="hidden"
                      />
                    </label>

                    {inArticleUploadError && (
                      <p className="text-[11px] text-rose-500 font-medium">
                        {inArticleUploadError}
                      </p>
                    )}
                  </div>

                  {/* Direct Image URL */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      آدرس اینترنتی تصویر مستقیم (URL):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={inArticleConfig.imageUrl || ""}
                      onChange={(e) =>
                        setInArticleConfig((prev) => ({ ...prev, imageUrl: e.target.value }))
                      }
                      placeholder="/blog/ai-models-comparison.webp یا https://..."
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Title */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      عنوان بنر تبلیغاتی:
                    </label>
                    <input
                      type="text"
                      value={inArticleConfig.title || ""}
                      onChange={(e) =>
                        setInArticleConfig((prev) => ({ ...prev, title: e.target.value }))
                      }
                      placeholder="مثلاً: خرید مستقیم اکانت‌های هوش مصنوعی با تحویل آنی"
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      متن توضیحات تبلیغ:
                    </label>
                    <textarea
                      rows={2}
                      value={inArticleConfig.description || ""}
                      onChange={(e) =>
                        setInArticleConfig((prev) => ({ ...prev, description: e.target.value }))
                      }
                      placeholder="توضیح کوتاه و ترغیب‌کننده..."
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Badge & Button Text */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        نشان برچسب (Badge):
                      </label>
                      <input
                        type="text"
                        value={inArticleConfig.badge || ""}
                        onChange={(e) =>
                          setInArticleConfig((prev) => ({ ...prev, badge: e.target.value }))
                        }
                        placeholder="مثلاً: پیشنهاد ویژه وایچ"
                        className="w-full rounded-2xl border border-border bg-background/60 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        متن دکمه:
                      </label>
                      <input
                        type="text"
                        value={inArticleConfig.buttonText || ""}
                        onChange={(e) =>
                          setInArticleConfig((prev) => ({ ...prev, buttonText: e.target.value }))
                        }
                        placeholder="مثلاً: مشاهده و خرید"
                        className="w-full rounded-2xl border border-border bg-background/60 px-3 py-2 text-xs outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Destination Link */}
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      لینک دکمه کلیک (مقصد):
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={inArticleConfig.linkUrl || ""}
                      onChange={(e) =>
                        setInArticleConfig((prev) => ({ ...prev, linkUrl: e.target.value }))
                      }
                      placeholder="مثلاً: /#pricing یا /product/chatgpt-plus"
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2 text-xs outline-none focus:border-emerald-500"
                    />
                  </div>

                  {/* Mobile save button */}
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={isCloudSyncing}
                      onClick={handleSaveInArticleBanner}
                      className="w-full flex items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-emerald-500 to-teal-600 py-3 text-xs font-black text-white shadow-lg transition-transform hover:scale-102 cursor-pointer disabled:opacity-50"
                    >
                      {isCloudSyncing ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>در حال ذخیره و انتشار...</span>
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4" />
                          <span>ذخیره و انتشار بنر مقالات</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB: REVIEWS & RATINGS MODERATION ---------------- */}
        {activeTab === "reviews" && (
          <div className="mt-6 space-y-6">
            {/* Stats Overview */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-3xl border border-border/80 bg-card p-4">
                <span className="text-xs text-muted-foreground">کل نظرات ثبت‌شده</span>
                <p className="mt-1 text-2xl font-black text-foreground">
                  {toPersianDigits(
                    products.reduce((acc, p) => acc + (p.reviews?.length || 0), 0)
                  )}
                </p>
              </div>

              <div className="rounded-3xl border border-border/80 bg-card p-4">
                <span className="text-xs text-muted-foreground">میانگین امتیاز فروشگاه</span>
                <p className="mt-1 text-2xl font-black text-amber-400 flex items-center gap-1">
                  <span>★</span>
                  <span>
                    {toPersianDigits(
                      (
                        products.reduce((acc, p) => acc + (p.rating || 5), 0) /
                        (products.length || 1)
                      ).toFixed(1)
                    )}
                  </span>
                </p>
              </div>

              <div className="rounded-3xl border border-border/80 bg-card p-4">
                <span className="text-xs text-muted-foreground">نظرات تأیید شده / در انتظار بررسی</span>
                <div className="mt-1 flex items-center gap-3">
                  <p className="text-2xl font-black text-emerald-400">
                    {toPersianDigits(
                      products.reduce(
                        (acc, p) =>
                          acc +
                          (p.reviews?.filter((r) => r.status !== "pending").length || 0),
                        0
                      )
                    )}
                  </p>
                  <span className="text-xs text-muted-foreground">/</span>
                  <p className="text-lg font-black text-amber-400">
                    {toPersianDigits(
                      products.reduce(
                        (acc, p) =>
                          acc +
                          (p.reviews?.filter((r) => r.status === "pending").length || 0),
                        0
                      )
                    )}{" "}
                    <span className="text-[11px] font-semibold">در انتظار</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setIsAddingReviewModal(true)}
                  className="neon-gradient flex h-full w-full items-center justify-center gap-2 rounded-3xl p-4 text-sm font-extrabold text-white shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                >
                  <Plus className="h-5 w-5" />
                  <span>افزودن نظر خریدار (تأیید شده)</span>
                </button>
              </div>
            </div>

            {/* Filter by Product & List Container */}
            <div className="rounded-3xl border border-border/80 bg-card overflow-hidden shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 p-4 sm:px-6">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    نظرات و بازخوردهای خریداران
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    می‌توانید نظرات را تأیید، لغو تأیید، یا حذف نمایید. همچنین می‌توانید نظر رسمی به عنوان خریدار ثبت کنید.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => syncFromCloud()}
                    className="rounded-xl border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                  >
                    بروزرسانی لیست نظرات ↻
                  </button>
                  <select
                    aria-label="فیلتر وضعیت نظر"
                    value={selectedReviewStatusFilter}
                    onChange={(e) => setSelectedReviewStatusFilter(e.target.value as any)}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="all">همه وضعیت‌ها</option>
                    <option value="pending">فقط در انتظار بررسی ⏳</option>
                    <option value="approved">فقط تأیید شده ✓</option>
                  </select>
                  <label htmlFor="filter-prod-rev" className="text-xs text-muted-foreground shrink-0">
                    محصول:
                  </label>
                  <select
                    id="filter-prod-rev"
                    value={selectedReviewFilter}
                    onChange={(e) => setSelectedReviewFilter(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                  >
                    <option value="all">همه محصولات ({toPersianDigits(products.reduce((acc, p) => acc + (p.reviews?.length || 0), 0))})</option>
                    {products.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name} ({toPersianDigits(p.reviews?.length || 0)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Reviews List */}
              <div className="divide-y divide-border/60">
                {products
                  .flatMap((p) =>
                    (p.reviews || []).map((r) => ({
                      ...r,
                      productSlug: p.slug,
                      productName: p.name,
                    }))
                  )
                  .filter((r) =>
                    selectedReviewFilter === "all" ? true : r.productSlug === selectedReviewFilter
                  )
                  .filter((r) => {
                    if (selectedReviewStatusFilter === "pending") return r.status === "pending";
                    if (selectedReviewStatusFilter === "approved") return r.status !== "pending";
                    return true;
                  })
                  .sort((a, b) => (a.status === "pending" ? -1 : 0) - (b.status === "pending" ? -1 : 0))
                  .map((rev) => {
                    const isApproved = rev.status !== "pending";
                    const revKey = `${rev.productSlug}:${rev.id}`;
                    const isReplying = replyingReviewKey === revKey;
                    const isEditingRev = editingReviewKey === revKey;
                    return (
                      <div
                        key={rev.id}
                        className="flex flex-col gap-3 p-4 sm:p-5 hover:bg-secondary/15 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-foreground">
                              {rev.author}
                            </span>
                            <span className="rounded-lg bg-secondary/80 px-2 py-0.5 text-[10px] font-medium text-muted-foreground border border-border/60">
                              {rev.productName}
                            </span>
                            {rev.verified && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-400 border border-emerald-500/20">
                                <CheckCircle2 className="h-3 w-3" />
                                خریدار تأیید شده
                              </span>
                            )}
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold border ${
                                isApproved
                                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                  : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                              }`}
                            >
                              {isApproved ? "تأیید شده ✓" : "در انتظار بررسی ⏳"}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="flex text-amber-400 text-xs">
                              {"★".repeat(Math.round(rev.rating))}
                              {"☆".repeat(Math.max(0, 5 - Math.round(rev.rating)))}
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {rev.createdAt.split("T")[0]}
                            </span>
                          </div>
                        </div>

                        {isEditingRev ? (
                          <div className="space-y-2.5 rounded-2xl border border-primary/30 bg-background/60 p-3.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={editReviewAuthor}
                                onChange={(e) => setEditReviewAuthor(e.target.value)}
                                placeholder="نام نویسنده"
                                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                              />
                              <select
                                value={editReviewRating}
                                onChange={(e) => setEditReviewRating(Number(e.target.value))}
                                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                              >
                                {[5, 4, 3, 2, 1].map((n) => (
                                  <option key={n} value={n}>{toPersianDigits(n)} ستاره</option>
                                ))}
                              </select>
                            </div>
                            <textarea
                              rows={2}
                              value={editReviewComment}
                              onChange={(e) => setEditReviewComment(e.target.value)}
                              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary resize-none"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingReviewKey(null)}
                                className="rounded-xl border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-secondary cursor-pointer"
                              >
                                انصراف
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEditedReview(rev.productSlug, rev.id)}
                                className="rounded-xl bg-primary px-3 py-1 text-xs font-bold text-white hover:bg-primary/90 cursor-pointer"
                              >
                                ذخیره ویرایش
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs leading-6 text-muted-foreground break-words bg-background/40 p-3 rounded-2xl border border-border/50">
                            {rev.comment}
                          </p>
                        )}

                        {rev.adminReply && !isReplying && (
                          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-3 text-xs leading-6 text-foreground/90">
                            <span className="font-bold text-primary block mb-0.5 text-[11px]">
                              پاسخ پشتیبانی وایچ:
                            </span>
                            {rev.adminReply}
                          </div>
                        )}

                        {isReplying && (
                          <div className="space-y-2 rounded-2xl border border-primary/30 bg-primary/5 p-3">
                            <label className="block text-[11px] font-bold text-primary">
                              پاسخ رسمی پشتیبانی وایچ به این دیدگاه:
                            </label>
                            <textarea
                              rows={2}
                              value={replyDraftText}
                              onChange={(e) => setReplyDraftText(e.target.value)}
                              placeholder="پاسخ صمیمی و دقیق خود را بنویسید (با ثبت پاسخ، نظر نیز به‌صورت خودکار تأیید می‌شود)..."
                              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary resize-none"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyingReviewKey(null);
                                  setReplyDraftText("");
                                }}
                                className="rounded-xl border border-border px-3 py-1 text-xs text-muted-foreground hover:bg-secondary cursor-pointer"
                              >
                                بستن
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveReviewReply(rev.productSlug, rev.id)}
                                className="rounded-xl bg-primary px-3.5 py-1 text-xs font-bold text-white hover:bg-primary/90 cursor-pointer"
                              >
                                ثبت و انتشار پاسخ ✓
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewKey(null);
                              setReplyingReviewKey(isReplying ? null : revKey);
                              setReplyDraftText(rev.adminReply || "");
                            }}
                            className="rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                          >
                            {rev.adminReply ? "ویرایش پاسخ" : "پاسخ پشتیبانی ↩"}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setReplyingReviewKey(null);
                              setEditingReviewKey(isEditingRev ? null : revKey);
                              setEditReviewAuthor(rev.author);
                              setEditReviewRating(rev.rating);
                              setEditReviewComment(rev.comment);
                            }}
                            className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary transition-colors cursor-pointer"
                          >
                            ویرایش نظر
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleReviewStatus(rev.productSlug, rev.id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                              isApproved
                                ? "border-border bg-card text-muted-foreground hover:bg-secondary"
                                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                            }`}
                          >
                            {isApproved ? "لغو تأیید" : "تأیید و انتشار ✓"}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev.productSlug, rev.id)}
                            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition-colors inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {activeTab === "coupons" && <CartCoupons />}

        {/* ---------------- TAB: BLOG / ARTICLES MANAGEMENT ---------------- */}
        {activeTab === "blog" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-border/80 bg-card p-6 shadow-sm">
              <div>
                <h2 className="text-xl font-black text-foreground flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <span>مدیریت مقالات و وبلاگ تخصصی</span>
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                  مشاهده، ویرایش محتوا، افزودن مقاله جدید و همگام‌سازی مستقیم با سرور ابری سایت
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddBlog}
                className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-primary/20 hover:bg-primary/90 transition-all cursor-pointer self-start sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>افزودن مقاله جدید</span>
              </button>
            </div>

            {blogSaveMsg && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs sm:text-sm font-bold text-emerald-400 flex items-center gap-2">
                <Check className="h-4 w-4" />
                <span>{blogSaveMsg}</span>
              </div>
            )}

            {/* Quick Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
                <span className="text-xs text-muted-foreground font-medium block">کل مقالات منتشرشده</span>
                <span className="text-xl font-black text-foreground mt-1 block">{toPersianDigits(blogPosts.length)} مقاله</span>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
                <span className="text-xs text-muted-foreground font-medium block">راهنماهای هوش مصنوعی</span>
                <span className="text-xl font-black text-purple-400 mt-1 block">
                  {toPersianDigits(blogPosts.filter(p => p.targetProductType === "ai").length)} مقاله تخصصی
                </span>
              </div>
              <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-2xs">
                <span className="text-xs text-muted-foreground font-medium block">پلنرهای دیجیتال و بهره‌وری</span>
                <span className="text-xl font-black text-emerald-400 mt-1 block">
                  {toPersianDigits(blogPosts.filter(p => p.targetProductType === "planner").length)} مقاله تخصصی
                </span>
              </div>
            </div>

            {/* Articles Table */}
            <div className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs sm:text-sm">
                  <thead className="border-b border-border/60 bg-muted/40 text-muted-foreground">
                    <tr>
                      <th className="py-3.5 px-4 font-bold">کاور</th>
                      <th className="py-3.5 px-4 font-bold">عنوان مقاله</th>
                      <th className="py-3.5 px-4 font-bold hidden md:table-cell">دسته‌بندی</th>
                      <th className="py-3.5 px-4 font-bold hidden sm:table-cell">زمان مطالعه</th>
                      <th className="py-3.5 px-4 font-bold hidden lg:table-cell">محصول هدف</th>
                      <th className="py-3.5 px-4 font-bold text-left">عملیات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {blogPosts.map((post) => (
                      <tr key={post.slug} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4">
                          <div className="h-12 w-16 sm:h-14 sm:w-20 overflow-hidden rounded-xl border border-border/80 bg-neutral-950 shrink-0">
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLElement).style.display = "none";
                              }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-foreground leading-snug max-w-xs sm:max-w-md line-clamp-2">
                            {post.title}
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5 font-mono dir-ltr text-right">
                            /blog/{post.slug}
                          </div>
                        </td>
                        <td className="py-3 px-4 hidden md:table-cell">
                          <span className="rounded-full bg-primary/10 border border-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                            {post.category}
                          </span>
                        </td>
                        <td className="py-3 px-4 hidden sm:table-cell text-muted-foreground font-medium">
                          {post.readTime}
                        </td>
                        <td className="py-3 px-4 hidden lg:table-cell">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              post.targetProductType === "planner"
                                ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                            }`}
                          >
                            {post.targetProductType === "planner" ? "پلنر هوشمند" : "هوش مصنوعی"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-left">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`/blog/${post.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="grid h-8 w-8 place-items-center rounded-xl border border-border/70 bg-secondary/50 text-foreground hover:bg-secondary hover:text-primary transition-all cursor-pointer"
                              title="مشاهده در سایت"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleOpenEditBlog(post)}
                              className="grid h-8 w-8 place-items-center rounded-xl border border-border/70 bg-secondary/50 text-foreground hover:border-primary/50 hover:bg-secondary hover:text-primary transition-all cursor-pointer"
                              title="ویرایش مقاله"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setBlogDeleteSlug(post.slug)}
                              className="grid h-8 w-8 place-items-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-all cursor-pointer"
                              title="حذف مقاله"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TAB 5: SETTINGS ---------------- */}
        {activeTab === "settings" && (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Instagram Link Setting */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Instagram className="h-4 w-4 text-primary" />
                <span>پیج اینستاگرام سایت</span>
              </h2>
              <p className="text-xs text-muted-foreground leading-5">
                آدرس رسمی پیج اینستاگرام را وارد کنید. تمام دکمه‌ها و لینک‌های اینستاگرام سایت به این آدرس هدایت می‌شوند.
              </p>

              {instagramSaveMsg && (
                <div className="rounded-xl border border-primary/30 bg-primary/10 p-2.5 text-xs font-semibold text-primary">
                  {instagramSaveMsg}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  آدرس پیج اینستاگرام:
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={instagramInput}
                  onChange={(e) => setInstagramInput(e.target.value)}
                  placeholder="https://www.instagram.com/vaich_ir"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveInstagram}
                className="rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-primary/90 transition-all inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>ذخیره و انتشار پیج</span>
              </button>
            </div>

            {/* Change Master PIN */}
            <div className="rounded-3xl border border-border/80 bg-card p-6">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-primary" />
                <span>تغییر رمز عبور ورود به پنل</span>
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                وضعیت امنیت: <span className="text-emerald-500 font-bold">همگام‌سازی ابری فعال است ✓</span>
              </p>

              <form onSubmit={handleChangePin} className="mt-4 space-y-3">
                {pinChangeMsg && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs font-semibold text-emerald-500">
                    {pinChangeMsg}
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    رمز عبور جدید:
                  </label>
                  <input
                    type="password"
                    dir="ltr"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="رمز عبور جدید را وارد کنید"
                    className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-2xl bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-primary/90 transition-all inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>ذخیره و همگام‌سازی ابری رمز جدید</span>
                </button>
              </form>
            </div>

            {/* Reset Defaults */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-4">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <span>تنظیمات کارخانه</span>
              </h2>
              <p className="text-xs text-muted-foreground leading-5">
                در صورت نیاز می‌توانید محصولات و ردیف‌های سایت را به حالت پیش‌فرض اولیه بازگردانید.
              </p>

              <button
                type="button"
                onClick={handleResetToDefault}
                className="flex items-center justify-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-xs font-bold text-rose-500 hover:bg-rose-500 hover:text-white transition-all w-full cursor-pointer"
              >
                <AlertTriangle className="h-4 w-4" />
                <span>بازنشانی به محصولات و ردیف‌های پیش‌فرض VAICH</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ---------------- ADD / EDIT PRODUCT MODAL ---------------- */}
      {isEditing && editProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-lg font-bold text-foreground">
                {editProduct.slug && products.some((p) => p.slug === editProduct.slug)
                  ? `ویرایش و شخصی‌سازی: ${editProduct.name}`
                  : "افزودن محصول جدید"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setEditProduct(null);
                }}
                className="grid h-8 w-8 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-foreground">
                      نام محصول: *
                    </label>
                    <span className="text-[10px] font-mono text-muted-foreground">
                      {toPersianDigits(editProduct.name?.length || 0)} / ۶۰ کاراکتر
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={editProduct.name || ""}
                    onChange={(e) => setEditProduct({ ...editProduct, name: e.target.value })}
                    placeholder="مثلاً: ChatGPT Plus"
                    className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    شناسه انگلیسی (Slug یکتا): *
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={editProduct.slug || ""}
                    onChange={(e) => setEditProduct({ ...editProduct, slug: e.target.value })}
                    placeholder="مثلاً: chatgpt-plus"
                    className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Category Assignment */}
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  ردیف / دسته‌بندی نمایش در سایت:
                </label>
                <select
                  value={editProduct.categoryId || rows[0]?.id || "ai"}
                  onChange={(e) => setEditProduct({ ...editProduct, categoryId: e.target.value })}
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                >
                  {rows.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Pricing */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    قیمت فروش (تومان): *
                  </label>
                  <input
                    type="number"
                    required={editVariants.length === 0}
                    value={editProduct.price || ""}
                    onChange={(e) => setEditProduct({ ...editProduct, price: Number(e.target.value) })}
                    placeholder="5350000"
                    className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    قیمت خط خورده (قبل تخفیف):
                  </label>
                  <input
                    type="number"
                    value={editProduct.originalPrice || ""}
                    onChange={(e) =>
                      setEditProduct({
                        ...editProduct,
                        originalPrice: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    placeholder="اختیاری"
                    className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-foreground mb-1">
                    درصد تخفیف (%):
                  </label>
                  <input
                    type="number"
                    value={editProduct.discountPercent || ""}
                    onChange={(e) =>
                      setEditProduct({
                        ...editProduct,
                        discountPercent: e.target.value ? Number(e.target.value) : undefined,
                      })
                    }
                    placeholder="مثلاً: 25"
                    className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Product Access Type Selector: Lifetime vs Subscription */}
              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-3.5 space-y-3">
                <div>
                  <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <span>نوع فروش و دسترسی محصول:</span>
                  </label>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    مشخص کنید این محصول اشتراک اکانت هوش مصنوعی است یا خرید فایلی / دسترسی مادام‌العمر (مانند پلنر)
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditProduct({
                        ...editProduct,
                        isLifetime: false,
                        duration: editProduct.duration?.includes("دائمی") ? "۱ ماهه" : (editProduct.duration || "۱ ماهه"),
                      });
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold transition-all border ${
                      !editProduct.isLifetime
                        ? "border-primary bg-primary/15 text-primary shadow-sm ring-1 ring-primary/40"
                        : "border-border/70 bg-card/60 text-muted-foreground hover:bg-card hover:text-foreground"
                    }`}
                  >
                    <span>⏳</span>
                    <span>اشتراک مدت‌دار (اکانت هوش مصنوعی)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditProduct({
                        ...editProduct,
                        isLifetime: true,
                        duration: "دائمی (بدون اشتراک)",
                      });
                    }}
                    className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-bold transition-all border ${
                      editProduct.isLifetime
                        ? "border-emerald-500 bg-emerald-500/15 text-emerald-400 shadow-sm ring-1 ring-emerald-500/40"
                        : "border-border/70 bg-card/60 text-muted-foreground hover:bg-card hover:text-foreground"
                    }`}
                  >
                    <span>♾️</span>
                    <span>دسترسی دائمی (مادام‌العمر / فایلی)</span>
                  </button>
                </div>

                {editProduct.isLifetime ? (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-400 leading-5">
                    ✨ <strong>حالت دسترسی دائمی فعال است:</strong> در صفحه محصول و کارت‌ها عبارت «خرید دائمی»، «دسترسی مادام‌العمر» و تحویل مستقیم فایل درج می‌شود و کلمه «اشتراک» حذف می‌گردد.
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-foreground mb-1">
                      مدت اشتراک / اعتبار:
                    </label>
                    <input
                      type="text"
                      value={editProduct.duration || ""}
                      onChange={(e) => setEditProduct({ ...editProduct, duration: e.target.value })}
                      placeholder="مثلاً: ۱ ماهه، ۶۰ روزه، ۱۸ ماهه"
                      className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  متن برچسب (دلخواه):
                </label>
                <input
                  type="text"
                  value={editProduct.badge || ""}
                  onChange={(e) => setEditProduct({ ...editProduct, badge: e.target.value })}
                  placeholder="مثلاً: پیشنهاد ویژه 🔥 (یا خالی)"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* Badge Customizer & Color Picker */}
              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">رنگ و استایل برچسب:</span>
                  <button
                    type="button"
                    onClick={() => setEditProduct({ ...editProduct, badge: "", featured: false })}
                    className="text-[11px] text-rose-500 font-semibold hover:underline"
                  >
                    حذف برچسب (بدون برچسب)
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditProduct({ ...editProduct, badgeColor: "fire" })}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      editProduct.badgeColor === "fire"
                        ? "bg-linear-to-r from-rose-500 to-amber-500 text-white ring-2 ring-rose-400"
                        : "bg-card border border-border text-foreground hover:bg-secondary"
                    }`}
                  >
                    🔥 قرمز آتشین
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditProduct({ ...editProduct, badgeColor: "purple" })}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      editProduct.badgeColor === "purple"
                        ? "bg-linear-to-r from-primary to-accent text-white ring-2 ring-primary"
                        : "bg-card border border-border text-foreground hover:bg-secondary"
                    }`}
                  >
                    🟣 بنفش نئونی
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditProduct({ ...editProduct, badgeColor: "emerald" })}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      editProduct.badgeColor === "emerald"
                        ? "bg-emerald-600 text-white ring-2 ring-emerald-400"
                        : "bg-card border border-border text-foreground hover:bg-secondary"
                    }`}
                  >
                    🟢 سبز زمردی
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditProduct({ ...editProduct, badgeColor: "blue" })}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      editProduct.badgeColor === "blue"
                        ? "bg-blue-600 text-white ring-2 ring-blue-400"
                        : "bg-card border border-border text-foreground hover:bg-secondary"
                    }`}
                  >
                    🔵 آبی الکتریک
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditProduct({ ...editProduct, badgeColor: "amber" })}
                    className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                      editProduct.badgeColor === "amber"
                        ? "bg-amber-400 text-slate-950 font-black ring-2 ring-amber-300"
                        : "bg-card border border-border text-foreground hover:bg-secondary"
                    }`}
                  >
                    🟡 طلایی
                  </button>
                </div>
              </div>

              {/* Product Image & Upload Section (BodoCP-Style Rounded Square Visual) */}
              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-2">
                    <ImageIcon className="h-4 w-4 text-primary" />
                    <span>تصویر یا لوگوی محصول (کارت سبک BodoCP):</span>
                  </span>
                  {editProduct.iconUrl && (
                    <button
                      type="button"
                      onClick={() => setEditProduct({ ...editProduct, iconUrl: undefined })}
                      className="text-[11px] text-rose-500 font-semibold hover:underline"
                    >
                      حذف تصویر و بازگشت به پیش‌فرض
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Live Preview of the Image — Exact 1:1 Match with Storefront */}
                  <div
                    className={`relative h-24 w-24 sm:h-28 sm:w-28 shrink-0 rounded-2xl sm:rounded-3xl overflow-hidden border border-border/90 flex items-center justify-center shadow-md ${
                      editProduct.imageFit === "cover"
                        ? "p-0 bg-background/80"
                        : "p-1.5 sm:p-2 bg-linear-to-b from-secondary/80 to-secondary/50 shadow-[0_0_24px_-12px_var(--neon-blue)]"
                    }`}
                  >
                    {getProductLogo(editProduct.slug || "", editProduct.iconUrl) ? (
                      <div
                        className={`h-full w-full overflow-hidden flex items-center justify-center ${
                          editProduct.imageFit === "cover" ? "rounded-2xl sm:rounded-3xl" : "rounded-xl sm:rounded-2xl"
                        }`}
                      >
                        <img
                          src={getProductLogo(editProduct.slug || "", editProduct.iconUrl)}
                          alt="پیش‌نمایش تصویر"
                          className={
                            editProduct.imageFit === "cover"
                              ? "h-full w-full object-cover object-center"
                              : "h-full w-full object-contain object-center rounded-xl sm:rounded-2xl drop-shadow-sm"
                          }
                        />
                      </div>
                    ) : (
                      <span className="text-2xl font-black text-muted-foreground/60">
                        {editProduct.slug ? editProduct.slug.charAt(0).toUpperCase() : "AI"}
                      </span>
                    )}
                    {editProduct.badge && (
                      <span className="absolute right-1 top-1 rounded-full bg-primary/90 px-1.5 py-0.2 text-[8px] font-bold text-white">
                        {editProduct.badge}
                      </span>
                    )}
                  </div>

                  {/* Upload and Quick Selection controls */}
                  <div className="flex-1 space-y-2.5 w-full">
                    <div className="flex items-center gap-2">
                      <label className="flex-1 cursor-pointer inline-flex items-center justify-center gap-2 rounded-2xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-xs font-bold text-primary hover:bg-primary/20 transition-all shadow-xs">
                        <Upload className="h-4 w-4" />
                        <span>
                          {isCompressingImage
                            ? "در حال فشرده‌سازی و بهینه‌سازی تصویر..."
                            : "آپلود تصویر جدید از دستگاه (گوشی یا سیستم)"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isCompressingImage}
                          onChange={handleImageFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {imageUploadError && (
                      <p className="text-[11px] text-rose-500 font-medium">
                        {imageUploadError}
                      </p>
                    )}

                    {/* Quick Presets */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground">لوگوهای پرکاربرد:</span>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: PRESET_LOGOS["chatgpt"] })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors cursor-pointer"
                      >
                        ChatGPT
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: PRESET_LOGOS["gemini-pro"] })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors cursor-pointer"
                      >
                        Gemini
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: PRESET_LOGOS["claude"] })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors cursor-pointer"
                      >
                        Claude
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: PRESET_LOGOS["telegram-premium"] })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors cursor-pointer"
                      >
                        تلگرام پرمیوم
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: PRESET_LOGOS["telegram-stars"] })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors cursor-pointer"
                      >
                        استارز تلگرام
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: PRESET_LOGOS["canva-pro"] })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors cursor-pointer"
                      >
                        کانوا پرو
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditProduct({ ...editProduct, iconUrl: "/vaich-logo.webp" })}
                        className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:border-primary transition-colors text-primary font-bold cursor-pointer"
                      >
                        لوگوی VAICH (پلنر و سایر)
                      </button>
                    </div>

                    {/* Optional direct URL input */}
                    <div>
                      <input
                        type="text"
                        dir="ltr"
                        value={editProduct.iconUrl || ""}
                        onChange={(e) => setEditProduct({ ...editProduct, iconUrl: e.target.value })}
                        placeholder="آدرس اینترنتی تصویر مستقیم (اختیاری): https://..."
                        className="w-full rounded-xl border border-border bg-background/50 px-3 py-1.5 text-xs text-muted-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary"
                      />
                    </div>

                    {/* Image Display Mode Toggle */}
                    <div className="rounded-xl border border-border/70 bg-background/60 p-2.5 space-y-2">
                      <span className="text-[11px] font-bold text-foreground block">
                        حالت نمایش و اندازه تصویر در کارت محصول:
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setEditProduct({ ...editProduct, imageFit: "contain" })}
                          className={`rounded-xl py-2 px-2.5 text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1.5 ${
                            editProduct.imageFit !== "cover"
                              ? "bg-primary text-white border-primary shadow-xs"
                              : "bg-card border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span>غیرمتمرکز (مربعی قاب سه‌بعدی)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditProduct({ ...editProduct, imageFit: "cover" })}
                          className={`rounded-xl py-2 px-2.5 text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1.5 ${
                            editProduct.imageFit === "cover"
                              ? "bg-primary text-white border-primary shadow-xs"
                              : "bg-card border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span>متمرکز / بنری (تمام‌عرض پلنر)</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-muted-foreground leading-4">
                        💡 حالت «غیرمتمرکز» دقیقاً همان قاب مربعی گوشه‌گرد و نوار سه‌بعدی اکانت‌های جمنای و کلاد است؛ حالت «متمرکز / بنری» تصویر را تمام‌عرض (مشابه پلنرهای گوگل‌شیت) نمایش می‌دهد.
                      </p>
                    </div>

                    {/* Fullscreen Gallery Toggle */}
                    <div className="rounded-xl border border-border/70 bg-background/60 p-2.5 space-y-2">
                      <span className="text-[11px] font-bold text-foreground block">
                        حالت نمایش گالری تمام‌صفحه (مناسب پلنرها و محصولات بصری):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setEditProduct({ ...editProduct, enableFullscreenGallery: true })}
                          className={`rounded-xl py-2 px-2.5 text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1.5 ${
                            editProduct.enableFullscreenGallery
                              ? "bg-emerald-600 text-white border-emerald-500 shadow-xs"
                              : "bg-card border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span>فعال (نمایش تمام‌صفحه و اسلاید گالری تصاویر)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditProduct({ ...editProduct, enableFullscreenGallery: false })}
                          className={`rounded-xl py-2 px-2.5 text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1.5 ${
                            !editProduct.enableFullscreenGallery
                              ? "bg-primary text-white border-primary shadow-xs"
                              : "bg-card border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <span>غیرفعال (نمایش استاندارد محصولات عادی)</span>
                        </button>
                      </div>
                    </div>

                    {/* Multi-Image Gallery Manager */}
                    <div className="rounded-xl border border-border/70 bg-background/60 p-2.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-foreground">
                          گالری تصاویر محصول (برای اسلاید تمام‌صفحه):
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const current = Array.isArray(editProduct.gallery) ? editProduct.gallery : [];
                            setEditProduct({ ...editProduct, gallery: [...current, ""] });
                          }}
                          className="rounded-lg bg-primary/15 hover:bg-primary/25 text-primary px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          + افزودن تصویر به گالری
                        </button>
                      </div>
                      {Array.isArray(editProduct.gallery) && editProduct.gallery.length > 0 ? (
                        <div className="space-y-2">
                          {editProduct.gallery.map((gUrl, gIdx) => (
                            <div key={gIdx} className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold text-muted-foreground w-5 text-center shrink-0">
                                {gIdx + 1}
                              </span>
                              <input
                                type="text"
                                dir="ltr"
                                value={gUrl}
                                onChange={(e) => {
                                  const next = [...(editProduct.gallery || [])];
                                  next[gIdx] = e.target.value;
                                  setEditProduct({ ...editProduct, gallery: next });
                                }}
                                placeholder="/images/... یا https://..."
                                className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                              />
                              <button
                                type="button"
                                disabled={gIdx === 0}
                                title="انتقال به بالا"
                                onClick={() => {
                                  const next = [...(editProduct.gallery || [])];
                                  [next[gIdx - 1], next[gIdx]] = [next[gIdx], next[gIdx - 1]];
                                  setEditProduct({ ...editProduct, gallery: next });
                                }}
                                className="rounded-lg border border-border bg-card px-2 py-1 text-[10px] font-bold disabled:opacity-30 cursor-pointer"
                              >
                                ▲
                              </button>
                              <button
                                type="button"
                                disabled={gIdx === (editProduct.gallery?.length || 1) - 1}
                                title="انتقال به پایین"
                                onClick={() => {
                                  const next = [...(editProduct.gallery || [])];
                                  [next[gIdx], next[gIdx + 1]] = [next[gIdx + 1], next[gIdx]];
                                  setEditProduct({ ...editProduct, gallery: next });
                                }}
                                className="rounded-lg border border-border bg-card px-2 py-1 text-[10px] font-bold disabled:opacity-30 cursor-pointer"
                              >
                                ▼
                              </button>
                              <button
                                type="button"
                                title="حذف از گالری"
                                onClick={() => {
                                  const next = (editProduct.gallery || []).filter((_, i) => i !== gIdx);
                                  setEditProduct({ ...editProduct, gallery: next });
                                }}
                                className="rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 px-2 py-1 text-[10px] font-bold cursor-pointer"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[10px] text-muted-foreground">
                          در صورت خالی بودن، تصویر اصلی محصول نمایش داده می‌شود. برای چند تصویر (اسلاید)، دکمه بالا را بزنید.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Product Inventory / Stock Toggle */}
              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-foreground block">
                    وضعیت موجودی در انبار:
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    اگر ناموجود انتخاب شود، کارت محصول در سایت سیاه و سفید شده، نشان قرمز ناموجود می‌خورد و دکمه‌های خرید غیرفعال می‌شوند.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditProduct((prev) => prev ? ({ ...prev, inStock: prev.inStock === false ? true : false }) : null)}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition-all border cursor-pointer ${
                    editProduct.inStock !== false
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      : "bg-rose-500/20 text-rose-400 border-rose-500/40"
                  }`}
                >
                  {editProduct.inStock !== false ? "موجود در انبار ✓" : "ناموجود در انبار ✕"}
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-foreground">
                    توضیح کوتاه محصول (برای متای گوگل و کارت‌ها):
                  </label>
                  <span className={`text-[10px] font-mono ${(editProduct.description?.length || 0) > 160 ? "text-amber-500 font-bold" : "text-muted-foreground"}`}>
                    {toPersianDigits(editProduct.description?.length || 0)} / ۱۶۰ کاراکتر (بهینه ۱۲۰ تا ۱۶۰)
                  </span>
                </div>
                <input
                  type="text"
                  value={editProduct.description || ""}
                  onChange={(e) => setEditProduct({ ...editProduct, description: e.target.value })}
                  placeholder="توضیح کوتاه ۱ یا ۲ جمله‌ای (۱۲۰ الی ۱۶۰ کاراکتر)"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              {/* پیش‌نمایش زنده در گوگل */}
              <div className="rounded-2xl border border-border/80 bg-background/50 p-3.5 space-y-2 select-none">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>پیش‌نمایش اسنیپت محصول در گوگل (Google SERP Snippet)</span>
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono" dir="ltr">
                  https://vaich.ir/products/{editProduct.slug || "sample-product"}
                </div>
                <div className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 line-clamp-1">
                  خرید اشتراک {editProduct.name || "محصول"} ({editProduct.duration || "قانونی"}) | VAICH
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                  {editProduct.description || "خرید آنلاین و دسترسی مطمئن به این محصول در فروشگاه وایچ..."}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  ویژگی‌ها و امکانات (هر سطر یک مورد):
                </label>
                <textarea
                  rows={4}
                  value={featuresText}
                  onChange={(e) => setFeaturesText(e.target.value)}
                  placeholder="⚡ ویژگی اول&#10;💻 ویژگی دوم&#10;🚀 ویژگی سوم"
                  className="w-full rounded-2xl border border-border bg-background/60 p-3 text-xs leading-6 outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  نکات مهم خرید (هر سطر یک مورد):
                </label>
                <textarea
                  rows={3}
                  value={purchaseInfoText}
                  onChange={(e) => setPurchaseInfoText(e.target.value)}
                  placeholder="نکته اول خرید&#10;نکته دوم خرید"
                  className="w-full rounded-2xl border border-border bg-background/60 p-3 text-xs leading-6 outline-none focus:border-primary"
                />
              </div>

              {/* ---------------- VARIANT MANAGER (TWO-STAGE DROPDOWNS) ---------------- */}
              <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-1.5">
                      <Layers className="h-4 w-4 text-primary" />
                      <span>مدیریت متغیرها و پلن‌های کشویی ({toPersianDigits(editVariants.length)} ترکیب)</span>
                    </h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      به‌سادگی ترکیب‌های نوع اشتراک (کشوی اول) و مدت زمان/بسته (کشوی دوم)، قیمت، تخفیف و وضعیت موجودی را تعریف کنید.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddVariantRow}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-primary/90 transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>افزودن ترکیب جدید</span>
                  </button>
                </div>

                {/* Dropdown Titles & Customer Field Label */}
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-foreground mb-1">
                      عنوان کشوی اول:
                    </label>
                    <input
                      type="text"
                      value={editProduct.variantOption1Label || ""}
                      onChange={(e) => setEditProduct({ ...editProduct, variantOption1Label: e.target.value })}
                      placeholder="مثلاً: نوع اکانت / اشتراک"
                      className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-foreground mb-1">
                      عنوان کشوی دوم:
                    </label>
                    <input
                      type="text"
                      value={editProduct.variantOption2Label || ""}
                      onChange={(e) => setEditProduct({ ...editProduct, variantOption2Label: e.target.value })}
                      placeholder="مثلاً: مدت زمان / تعداد استارز"
                      className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-foreground mb-1">
                      عنوان فیلد مشتری در باکس خرید:
                    </label>
                    <input
                      type="text"
                      value={editProduct.requiredFieldLabel || ""}
                      onChange={(e) => setEditProduct({ ...editProduct, requiredFieldLabel: e.target.value })}
                      placeholder="مثلاً: آیدی تلگرام (@Username) یا ایمیل"
                      className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-xs outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {editVariants.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border/80 bg-background/40 p-3 text-center text-[11px] text-muted-foreground">
                    هنوز متغیری تعریف نشده است (محصول به‌صورت تک‌قیمتی با قیمت پایه نمایش داده می‌شود). برای ایجاد کشوی انتخاب پلن روی «افزودن ترکیب جدید» بزنید.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {editVariants.map((v, idx) => (
                      <div
                        key={v.id || idx}
                        className="rounded-2xl border border-border/80 bg-card/90 p-3 space-y-2.5 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-primary">
                            ترکیب #{toPersianDigits(idx + 1)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {/* Simple Stock Toggle Switch */}
                            <button
                              type="button"
                              onClick={() => handleUpdateVariantRow(idx, { inStock: v.inStock === false ? true : false })}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold border transition-colors cursor-pointer ${
                                v.inStock !== false
                                  ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/30"
                                  : "bg-rose-500/15 text-rose-500 border-rose-500/30"
                              }`}
                            >
                              {v.inStock !== false ? "موجود ✓" : "ناموجود ✕"}
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveVariantRow(idx, -1)}
                              className="rounded-lg border border-border p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                              title="انتقال به بالا"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === editVariants.length - 1}
                              onClick={() => handleMoveVariantRow(idx, 1)}
                              className="rounded-lg border border-border p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                              title="انتقال به پایین"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteVariantRow(idx)}
                              className="rounded-lg border border-rose-500/30 p-1 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                              title="حذف این ترکیب"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-4">
                          <div>
                            <label className="block text-[10px] text-muted-foreground mb-0.5">گزینه اول (نوع)</label>
                            <input
                              type="text"
                              value={v.option1}
                              onChange={(e) => handleUpdateVariantRow(idx, { option1: e.target.value })}
                              placeholder="مثلاً: فمیلی / اختصاصی"
                              className="w-full rounded-xl border border-border bg-background/70 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-muted-foreground mb-0.5">گزینه دوم (مدت / بسته)</label>
                            <input
                              type="text"
                              value={v.option2 || ""}
                              onChange={(e) => handleUpdateVariantRow(idx, { option2: e.target.value })}
                              placeholder="مثلاً: ۳ ماهه / ۵۰ استارز"
                              className="w-full rounded-xl border border-border bg-background/70 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-muted-foreground mb-0.5">قیمت (تومان)</label>
                            <input
                              type="number"
                              value={v.price || ""}
                              onChange={(e) => handleUpdateVariantRow(idx, { price: Number(e.target.value) })}
                              placeholder="150000"
                              className="w-full rounded-xl border border-border bg-background/70 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-muted-foreground mb-0.5">تخفیف اختصاصی (%)</label>
                            <input
                              type="number"
                              min={0}
                              max={99}
                              value={v.discountPercent || ""}
                              onChange={(e) =>
                                handleUpdateVariantRow(idx, {
                                  discountPercent: e.target.value ? Number(e.target.value) : 0,
                                })
                              }
                              placeholder="0"
                              className="w-full rounded-xl border border-border bg-background/70 px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[10px] text-muted-foreground mb-0.5">
                            توضیح کوتاه اختصاصی هنگام انتخاب این گزینه (نمایش بالای دکمه پرداخت):
                          </label>
                          <input
                            type="text"
                            value={v.shortNote || ""}
                            onChange={(e) => handleUpdateVariantRow(idx, { shortNote: e.target.value })}
                            placeholder="مثلاً: فعال‌سازی با گیفت رسمی صرفاً با آیدی تلگرام بدون نیاز به رمز..."
                            className="w-full rounded-xl border border-border bg-background/70 px-3 py-1.5 text-xs outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ---------------- DYNAMIC HORIZONTAL TABS MANAGER ---------------- */}
              <div className="rounded-2xl border border-border/80 bg-secondary/25 p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-primary" />
                      <span>مدیریت نوارها و تب‌های افقی صفحه محصول ({toPersianDigits(editCustomTabs.length)} تب)</span>
                    </h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      تب‌های پایین صفحه محصول (توضیحات، امکانات، گارانتی، سوالات متداول و...) را به‌دلخواه اضافه، ویرایش یا مرتب کنید.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {editCustomTabs.length === 0 && (
                      <button
                        type="button"
                        onClick={handleLoadDefaultTabs}
                        className="inline-flex items-center gap-1 rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary hover:bg-primary/20 transition-colors cursor-pointer"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>بارگذاری ۴ تب پیش‌فرض</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleAddCustomTab}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-primary/90 transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>افزودن نوار/تب جدید</span>
                    </button>
                  </div>
                </div>

                {editCustomTabs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border/80 bg-background/40 p-3 text-center text-[11px] text-muted-foreground">
                    تب اختصاصی تعریف نشده است (از قالب استاندارد سایت استفاده می‌شود). با زدن «بارگذاری ۴ تب پیش‌فرض» یا «افزودن نوار/تب جدید» می‌توانید تمام تب‌ها را شخصی‌سازی کنید.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {editCustomTabs.map((tab, idx) => (
                      <div
                        key={tab.id || idx}
                        className="rounded-2xl border border-border/80 bg-card/90 p-3 space-y-2 shadow-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-black text-primary">
                            تب #{toPersianDigits(idx + 1)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveCustomTab(idx, -1)}
                              className="rounded-lg border border-border p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                              title="انتقال به راست/بالا"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === editCustomTabs.length - 1}
                              onClick={() => handleMoveCustomTab(idx, 1)}
                              className="rounded-lg border border-border p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                              title="انتقال به چپ/پایین"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomTab(idx)}
                              className="rounded-lg border border-rose-500/30 p-1 text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                              title="حذف این تب"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={tab.title}
                          onChange={(e) => handleUpdateCustomTab(idx, { title: e.target.value })}
                          placeholder="عنوان تب (مثلاً: توضیحات محصول، امکانات و مقایسه، شرایط و گارانتی، سوالات متداول)"
                          className="w-full rounded-xl border border-border bg-background/70 px-3 py-2 text-xs font-bold outline-none focus:border-primary"
                        />

                        <textarea
                          rows={4}
                          value={tab.content}
                          onChange={(e) => handleUpdateCustomTab(idx, { content: e.target.value })}
                          placeholder="متن توضیحات این تب را بنویسید (برای بولت‌گذاری از «• » در ابتدای سطر استفاده کنید؛ در تب سوالات متداول، هر سوال و جواب را با یک سطر خالی جدا کنید)..."
                          className="w-full rounded-xl border border-border bg-background/70 p-3 text-xs leading-6 outline-none focus:border-primary resize-y"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditProduct(null);
                  }}
                  className="rounded-2xl border border-border px-5 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="neon-gradient rounded-2xl px-6 py-2.5 text-xs font-bold text-white shadow-md transition-transform hover:scale-[1.02]"
                >
                  ذخیره محصول
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- ADD / EDIT ROW MODAL ---------------- */}
      {isEditingRow && editRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-base font-bold text-foreground">
                {rows.some((r) => r.id === editRow.id) ? "ویرایش ردیف" : "افزودن ردیف جدید"}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsEditingRow(false);
                  setEditRow(null);
                }}
                className="grid h-8 w-8 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveRow} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  عنوان ردیف: *
                </label>
                <input
                  type="text"
                  required
                  value={editRow.title || ""}
                  onChange={(e) => setEditRow({ ...editRow, title: e.target.value })}
                  placeholder="مثلاً: پلنرها و فایل‌های کاربردی یا محصولات دیگر"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  زیرعنوان توضیحی (دلخواه):
                </label>
                <input
                  type="text"
                  value={editRow.subtitle || ""}
                  onChange={(e) => setEditRow({ ...editRow, subtitle: e.target.value })}
                  placeholder="توضیح کوتاه زیر عنوان ردیف"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingRow(false);
                    setEditRow(null);
                  }}
                  className="rounded-2xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-secondary"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="neon-gradient rounded-2xl px-5 py-2 text-xs font-bold text-white shadow-md transition-transform hover:scale-105"
                >
                  ذخیره ردیف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- ADD / EDIT ADMIN USER MODAL ---------------- */}
      {isEditingAdmin && editAdminUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span>{editAdminUser.name ? `ویرایش مدیر: ${editAdminUser.name}` : "افزودن مدیر جدید"}</span>
              </h2>
              <button
                type="button"
                onClick={() => {
                  setIsEditingAdmin(false);
                  setEditAdminUser(null);
                }}
                className="grid h-8 w-8 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdminUser} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  نام و نام خانوادگی مدیر: *
                </label>
                <input
                  type="text"
                  required
                  value={editAdminUser.name || ""}
                  onChange={(e) => setEditAdminUser({ ...editAdminUser, name: e.target.value })}
                  placeholder="مثلاً: علی رضایی"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  ایمیل اختصاصی ورود: *
                </label>
                <input
                  type="email"
                  required
                  dir="ltr"
                  disabled={editAdminUser.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()}
                  value={editAdminUser.email || ""}
                  onChange={(e) => setEditAdminUser({ ...editAdminUser, email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  رمز عبور اختصاصی مدیر: *
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={editAdminUser.pin || ""}
                  onChange={(e) => setEditAdminUser({ ...editAdminUser, pin: e.target.value })}
                  placeholder="حداقل ۴ کاراکتر"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  نقش و سطح دسترسی:
                </label>
                <select
                  disabled={editAdminUser.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()}
                  value={editAdminUser.role || "admin"}
                  onChange={(e) => setEditAdminUser({ ...editAdminUser, role: e.target.value as any })}
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60"
                >
                  <option value="superadmin">مدیر ارشد (دسترسی کامل)</option>
                  <option value="admin">مدیر فروشگاه (مدیریت سفارش‌ها و محصولات)</option>
                  <option value="editor">ویرایشگر (ویرایش محصولات)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingAdmin(false);
                    setEditAdminUser(null);
                  }}
                  className="rounded-2xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-secondary"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="neon-gradient rounded-2xl px-5 py-2 text-xs font-bold text-white shadow-md transition-transform hover:scale-105"
                >
                  ذخیره اطلاعات مدیر
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Verified Review from Admin */}
      {isAddingReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                <span>افزودن نظر خریدار جدید</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsAddingReviewModal(false)}
                className="grid h-8 w-8 place-items-center rounded-xl bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAdminReview} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  انتخاب محصول: *
                </label>
                <select
                  value={newReviewTargetSlug || (products[0]?.slug ?? "")}
                  onChange={(e) => setNewReviewTargetSlug(e.target.value)}
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary"
                >
                  {products.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  نام خریدار: *
                </label>
                <input
                  type="text"
                  required
                  value={newReviewAuthor}
                  onChange={(e) => setNewReviewAuthor(e.target.value)}
                  placeholder="مثال: پویا صالحی"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  امتیاز ستاره (از ۱ تا ۵): *
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setNewReviewRating(star)}
                      className="p-1 text-xl transition-transform hover:scale-125 focus:outline-none"
                    >
                      <span className={newReviewRating >= star ? "text-amber-400 font-bold" : "text-muted/40"}>
                        ★
                      </span>
                    </button>
                  ))}
                  <span className="text-xs text-muted-foreground">
                    ({toPersianDigits(newReviewRating)} از ۵)
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-foreground mb-1">
                  متن دیدگاه خریدار: *
                </label>
                <textarea
                  required
                  rows={3}
                  value={newReviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder="تجربه کاربر از کیفیت، سرعت تحویل و ارزش خرید..."
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-2.5 text-xs outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="chk-verified"
                  checked={newReviewVerified}
                  onChange={(e) => setNewReviewVerified(e.target.checked)}
                  className="h-4 w-4 rounded accent-primary cursor-pointer"
                />
                <label htmlFor="chk-verified" className="text-xs text-foreground cursor-pointer select-none">
                  نمایش نشان «خریدار تأیید شده ✓» کنار نظر
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={() => setIsAddingReviewModal(false)}
                  className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-secondary cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-primary px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-primary/90 cursor-pointer"
                >
                  ثبت و انتشار نظر
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- HISTORY & ROLLBACK MODAL ---------------- */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md p-4 overflow-y-auto">
          <div className="relative w-full max-w-4xl rounded-3xl border border-border/80 bg-card p-5 sm:p-7 shadow-2xl max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border/70 pb-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/10 border border-primary/20 text-primary">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-foreground">
                    تاریخچه تغییرات و بازگردانی هوشمند (Undo / Rollback)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    هر نسخه‌ای از قبل را انتخاب کنید، تفاوت‌ها را پیش‌نمایش ببینید و با ۱ کلیک برگردانید.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="mt-4 flex-1 grid grid-cols-1 md:grid-cols-12 gap-5 overflow-hidden">
              {/* Snapshot List (5 cols) */}
              <div className="md:col-span-5 flex flex-col space-y-2 overflow-y-auto max-h-[55vh] pr-1">
                <div className="flex items-center justify-between pb-1 text-xs font-bold text-muted-foreground">
                  <span>نسخه‌های پیشین فروشگاه</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("آیا می‌خواهید همه تنظیمات به حالت اولیه کارخانه بازگردد؟")) {
                        handleResetToDefault();
                        setIsHistoryOpen(false);
                      }
                    }}
                    className="text-[11px] text-amber-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>تنظیمات کارخانه</span>
                  </button>
                </div>

                {isLoadingHistory ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-primary mb-2" />
                    <span>در حال بارگذاری تاریخچه تغییرات...</span>
                  </div>
                ) : snapshots.length === 0 ? (
                  <div className="rounded-2xl border border-border p-6 text-center text-xs text-muted-foreground">
                    تاریخچه‌ای یافت نشد.
                  </div>
                ) : (
                  snapshots.map((snap) => {
                    const isSelected = selectedSnapshot?.id === snap.id;
                    const dateObj = new Date(snap.timestamp);
                    const jalaliDate = dateObj.toLocaleDateString("fa-IR");
                    const jalaliTime = dateObj.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });

                    return (
                      <button
                        key={snap.id}
                        type="button"
                        onClick={() => handleSelectSnapshot(snap)}
                        className={`w-full text-right p-3 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? "border-primary bg-primary/10 shadow-sm"
                            : "border-border/70 bg-card hover:bg-secondary/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-foreground">
                            {jalaliDate} — ساعت {jalaliTime}
                          </span>
                          {isSelected && <CheckCircle2 className="h-4 w-4 text-primary" />}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground truncate">
                          {snap.label || "تغییرات ذخیره‌شده ادمین"}
                        </p>
                      </button>
                    );
                  })
                )}
              </div>

              {/* Snapshot Preview & Confirm (7 cols) */}
              <div className="md:col-span-7 rounded-2xl border border-border/80 bg-secondary/20 p-4 flex flex-col justify-between overflow-y-auto max-h-[55vh]">
                {isLoadingPreview ? (
                  <div className="py-20 text-center text-xs text-muted-foreground">
                    <RefreshCw className="h-7 w-7 animate-spin mx-auto text-primary mb-2" />
                    <span>در حال آماده‌سازی پیش‌نمایش نسخه...</span>
                  </div>
                ) : !selectedSnapshot ? (
                  <div className="py-20 text-center text-xs text-muted-foreground">
                    <Eye className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
                    <p className="font-bold text-foreground">یک نسخه را از لیست سمت راست انتخاب کنید</p>
                    <p className="mt-1 text-[11px]">تا جزئیات محصولات و قیمت‌ها در آن تاریخ به شما نمایش داده شود.</p>
                  </div>
                ) : !previewConfig ? (
                  <div className="py-20 text-center text-xs text-rose-500 font-bold">
                    اطلاعات این نسخه در دسترس نیست.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <div>
                        <span className="text-xs font-bold text-foreground">
                          پیش‌نمایش محصولات در نسخه انتخابی:
                        </span>
                        <span className="text-[11px] text-muted-foreground mr-2">
                          ({toPersianDigits(previewConfig.products?.length || 0)} محصول)
                        </span>
                      </div>
                      <span className="rounded-md bg-primary/10 text-primary text-[10px] font-bold px-2 py-0.5">
                        نسخه تاریخ: {new Date(selectedSnapshot.timestamp).toLocaleTimeString("fa-IR")}
                      </span>
                    </div>

                    <div className="space-y-2 overflow-y-auto max-h-[35vh] pr-1">
                      {previewConfig.products?.map((p) => {
                        const currentMatch = products.find((cp) => cp.slug === p.slug);
                        const isPriceDifferent = currentMatch && currentMatch.price !== p.price;
                        const isDurationDifferent = currentMatch && currentMatch.duration !== p.duration;

                        return (
                          <div
                            key={p.slug}
                            className={`rounded-xl border p-2.5 text-xs transition-colors ${
                              isPriceDifferent || isDurationDifferent
                                ? "border-amber-500/50 bg-amber-500/10"
                                : "border-border/60 bg-card"
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold text-foreground">
                              <span>{p.name}</span>
                              <span className="text-primary">{formatPrice(p.price)}</span>
                            </div>
                            <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                              <span>مدت: {p.duration || "—"}</span>
                              {p.discountPercent ? (
                                <span className="text-rose-500">تخفیف: {toPersianDigits(p.discountPercent)}٪</span>
                              ) : null}
                            </div>
                            {isPriceDifferent && (
                              <div className="mt-1 text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
                                ⚠️ قیمت در سایت فعلی: {formatPrice(currentMatch.price)} (با این بازگردانی به {formatPrice(p.price)} تغییر خواهد کرد)
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Confirm Action Button */}
                {selectedSnapshot && previewConfig && (
                  <div className="pt-4 border-t border-border/60 mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsHistoryOpen(false)}
                      className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-secondary cursor-pointer"
                    >
                      انصراف
                    </button>
                    <button
                      type="button"
                      disabled={isRestoring}
                      onClick={handleConfirmRestore}
                      className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 text-xs font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className={`h-3.5 w-3.5 ${isRestoring ? "animate-spin" : ""}`} />
                      <span>{isRestoring ? "در حال بازگردانی..." : "تایید و بازگردانی به این نسخه ✓"}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Blog Edit / Add Modal */}
      {isEditingBlog && editingBlogPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-base sm:text-lg font-black text-foreground flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                <span>{editingBlogPost.slug ? "ویرایش مقاله" : "افزودن مقاله جدید"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsEditingBlog(false)}
                className="rounded-xl p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto px-1">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-foreground">
                    عنوان مقاله *
                  </label>
                  <span className={`text-[11px] font-mono ${(editingBlogPost.title?.length || 0) > 60 ? "text-amber-500 font-bold" : "text-muted-foreground"}`}>
                    {toPersianDigits(editingBlogPost.title?.length || 0)} / ۶۰ کاراکتر
                  </span>
                </div>
                <input
                  type="text"
                  value={editingBlogPost.title || ""}
                  onChange={(e) => setEditingBlogPost({ ...editingBlogPost, title: e.target.value })}
                  className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none"
                  placeholder="مثال: راهنمای غلبه بر اهمال‌کاری با پلنر هوشمند"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    نامک یکتا (Slug انگلیسی) *
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={editingBlogPost.slug || ""}
                    onChange={(e) => setEditingBlogPost({ ...editingBlogPost, slug: e.target.value })}
                    className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none font-mono"
                    placeholder="defeat-procrastination-guide"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    دسته‌بندی مقاله *
                  </label>
                  <input
                    type="text"
                    value={editingBlogPost.category || ""}
                    onChange={(e) => setEditingBlogPost({ ...editingBlogPost, category: e.target.value })}
                    className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none"
                    placeholder="مثال: روانشناسی و برنامه‌ریزی"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    زمان مطالعه
                  </label>
                  <input
                    type="text"
                    value={editingBlogPost.readTime || ""}
                    onChange={(e) => setEditingBlogPost({ ...editingBlogPost, readTime: e.target.value })}
                    className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none"
                    placeholder="۷ دقیقه"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    تاریخ انتشار
                  </label>
                  <input
                    type="text"
                    value={editingBlogPost.date || ""}
                    onChange={(e) => setEditingBlogPost({ ...editingBlogPost, date: e.target.value })}
                    className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none"
                    placeholder="۱۴ آبان ۱۴۰۳"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1.5">
                    محصول بنر انتهای مقاله
                  </label>
                  <select
                    value={editingBlogPost.targetProductType || "planner"}
                    onChange={(e) => setEditingBlogPost({ ...editingBlogPost, targetProductType: e.target.value as any })}
                    className="w-full rounded-2xl border border-border/80 bg-background px-3 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none cursor-pointer"
                  >
                    <option value="planner">پلنر دیجیتال گوگل‌شیت</option>
                    <option value="ai">اشتراک‌های هوش مصنوعی</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1.5">
                  آدرس تصویر کاور (لوکال یا وب)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={editingBlogPost.coverImage || ""}
                  onChange={(e) => setEditingBlogPost({ ...editingBlogPost, coverImage: e.target.value })}
                  className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none font-mono"
                  placeholder="/blog/planner-procrastination.webp"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  پیشنهاد: از تصاویر سبک فولدر /blog/ مانند /blog/planner-procrastination.webp استفاده کنید.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-foreground">
                    خلاصه کوتاه مقاله (Excerpt برای کارت‌ها و متای سئو)
                  </label>
                  <span className={`text-[11px] font-mono ${(editingBlogPost.excerpt?.length || 0) > 160 ? "text-amber-500 font-bold" : "text-muted-foreground"}`}>
                    {toPersianDigits(editingBlogPost.excerpt?.length || 0)} / ۱۶۰ کاراکتر (ایده‌آل: ۱۲۰ تا ۱۶۰)
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={editingBlogPost.excerpt || ""}
                  onChange={(e) => setEditingBlogPost({ ...editingBlogPost, excerpt: e.target.value })}
                  className="w-full rounded-2xl border border-border/80 bg-background px-4 py-2.5 text-xs sm:text-sm text-foreground focus:border-primary focus:outline-none leading-relaxed"
                  placeholder="توضیح کوتاه ۱ الی ۲ خطی برای پیش‌نمایش در صفحه اصلی و متاتگ‌های گوگل (در صورت خالی بودن خودکار از متن استخراج می‌شود)..."
                />
              </div>

              {/* پیش‌نمایش زنده در گوگل و شبکه‌های اجتماعی */}
              <div className="rounded-2xl border border-border/80 bg-background/50 p-3.5 space-y-2 select-none">
                <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>پیش‌نمایش اسنیپت در موتور جستجوی گوگل (Google SERP Snippet)</span>
                </div>
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-mono" dir="ltr">
                  https://vaich.ir/blog/{editingBlogPost.slug || "sample-slug"}
                </div>
                <div className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline line-clamp-1">
                  {editingBlogPost.title || "عنوان مقاله در جستجوی گوگل"} | مجله وایچ
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                  {editingBlogPost.excerpt || "توضیحات و متای سئو در این قسمت در نتایج گوگل به کاربران نمایش داده خواهد شد..."}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={() => setIsEditingBlog(false)}
                className="rounded-2xl border border-border/80 bg-secondary/50 px-4 py-2.5 text-xs sm:text-sm font-bold text-foreground hover:bg-secondary cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleSaveBlog}
                className="rounded-2xl bg-primary px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md shadow-primary/20 hover:bg-primary/90 transition-all cursor-pointer"
              >
                ذخیره و همگام‌سازی ابری
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Blog Delete Confirmation Modal */}
      {blogDeleteSlug && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
          <div className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-foreground">حذف مقاله</h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              آیا از حذف مقاله با نامک <span className="font-mono text-foreground font-bold">{blogDeleteSlug}</span> اطمینان دارید؟ این عمل پس از همگام‌سازی ابری اعمال خواهد شد.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBlogDeleteSlug(null)}
                className="rounded-2xl border border-border/80 bg-secondary/50 px-4 py-2 text-xs sm:text-sm font-bold text-foreground hover:bg-secondary cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => handleDeleteBlog(blogDeleteSlug)}
                className="rounded-2xl bg-red-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-red-500 cursor-pointer shadow-md shadow-red-600/20"
              >
                بله، حذف کن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Status Notification for Mobile / Scrolled View */}
      {cloudSyncMsg && (
        <div className="fixed bottom-5 left-4 right-4 z-50 mx-auto max-w-md pointer-events-none">
          <div
            className={`rounded-2xl border p-3.5 text-xs font-bold shadow-2xl backdrop-blur-xl text-center transition-all ${
              cloudSyncMsg.startsWith("❌")
                ? "border-red-500/50 bg-red-950/90 text-red-200"
                : cloudSyncMsg.startsWith("✅")
                ? "border-emerald-500/50 bg-emerald-950/90 text-emerald-200"
                : "border-purple-500/50 bg-purple-950/90 text-purple-200 animate-pulse"
            }`}
          >
            {cloudSyncMsg}
          </div>
        </div>
      )}
    </div>
  );
}
