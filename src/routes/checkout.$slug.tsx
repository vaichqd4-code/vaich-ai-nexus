import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { trackGaEvent } from "@/lib/ga-events";
import { Bell, AlertTriangle, Bot } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ServiceIcon } from "@/components/brand/ServiceIcon";
import { Section } from "@/components/layout/Section";
import {
  NeonButton,
  neonButtonClass,
} from "@/components/ui/NeonButton";
import {
  CONTACT_PHONE,
  CONTACT_PHONE_PERSIAN,
  CONTACT_TELEGRAM_ID,
  CONTACT_TELEGRAM_URL,
  CONTACT_WHATSAPP_URL,
} from "@/components/brand/ContactLinks";
import { formatPrice, formatRtlSafeTitle, getProduct, isProductLifetime, type ProductVariant } from "@/lib/products";
import { getLiveSiteConfigFn } from "@/lib/site-config.server";
import {
  buildOrderMessage,
  CARD_HOLDER,
  CARD_NUMBER,
  CARD_NUMBER_GROUPED,
  type CustomerInfo,
} from "@/lib/payment";

export const Route = createFileRoute("/checkout/$slug")({
  validateSearch: (search: Record<string, unknown>): { variant?: string; account?: string } => ({
    ...(typeof search.variant === "string" && search.variant ? { variant: search.variant } : {}),
    ...(typeof search.account === "string" && search.account ? { account: search.account } : {}),
  }),
  loader: async ({ params }) => {
    const raw = (params.slug || "").toLowerCase();
    let decoded = "";
    try {
      decoded = decodeURIComponent(params.slug || "").trim().toLowerCase();
    } catch {
      decoded = raw;
    }
    if (
      decoded === "اشتراک chatgpt plus شخصی" ||
      decoded === "اشتراک-chatgpt-plus-شخصی" ||
      raw.includes("chatgpt plus شخصی") ||
      raw.includes("chatgptplus")
    ) {
      throw redirect({ to: "/checkout/chatgpt-plus", statusCode: 301 });
    }

    let product: any = undefined;

    try {
      const config = await getLiveSiteConfigFn();
      product = config.products?.find((p: any) => p.slug === params.slug);
    } catch {
      // fallback below
    }

    if (!product) {
      product = getProduct(params.slug);
    }

    if (!product) {
      throw notFound();
    }

    if (product.slug !== params.slug) {
      throw redirect({ to: `/checkout/${product.slug}`, statusCode: 301 });
    }

    return { product };
  },

  head: ({ loaderData }) => {
    if (!loaderData) {
      return {
        meta: [
          { title: "پرداخت کارت‌به‌کارت | VAICH" },
          { name: "robots", content: "noindex, nofollow" },
        ],
      };
    }

    const { product } = loaderData;
    const isLifetime = isProductLifetime(product);
    const checkoutPageUrl = `https://vaich.ir/checkout/${encodeURIComponent(product.slug)}`;
    const title = isLifetime
      ? `پرداخت و دریافت مستقیم ${product.name} | وایچ`
      : `پرداخت و خرید آنلاین اشتراک ${product.name} (${product.duration || "قانونی"}) | وایچ`;
    const description = isLifetime
      ? `صفحه پرداخت آنلاین و دریافت مستقیم ${product.name} با کارت‌به‌کارت، تحویل فوری و ضمانت اصالت در وایچ.`
      : `صفحه پرداخت مستقیم و فعال‌سازی فوری اشتراک قانونی ${product.name} با پشتیبانی ۲۴ ساعته در وایچ.`;

    const ogImg = product.iconUrl
      ? (product.iconUrl.startsWith("http") ? product.iconUrl : `https://vaich.ir${product.iconUrl.split("?")[0]}`)
      : "https://vaich.ir/vaich-logo.png";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "robots", content: "noindex, follow" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:url", content: checkoutPageUrl },
        { property: "og:type", content: "website" },
        { property: "og:image", content: ogImg },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: ogImg },
      ],
      links: [
        { rel: "canonical", href: checkoutPageUrl },
      ],
    };
  },

  component: Checkout,
});

const fieldClass =
  "mt-2 w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm outline-none transition-colors focus:border-neon-blue/70";

function Checkout() {
  const { product } = Route.useLoaderData();
  const search = Route.useSearch();

  const selectedVariant: ProductVariant | undefined = useMemo(() => {
    const variants: ProductVariant[] = product.variants || [];
    if (variants.length === 0) return undefined;
    if (search.variant) {
      const matched = variants.find((v) => v.id === search.variant);
      if (matched) return matched;
    }
    return variants.find((v) => v.inStock !== false) || variants[0];
  }, [product.variants, search.variant]);

  const effectivePrice =
    selectedVariant && selectedVariant.inStock !== false && selectedVariant.price > 0
      ? selectedVariant.price
      : product.price;

  const effectiveVariantLabel = selectedVariant
    ? [selectedVariant.option1, selectedVariant.option2].filter(Boolean).join(" — ")
    : undefined;

  const isEffectiveOutOfStock =
    product.inStock === false || (selectedVariant ? selectedVariant.inStock === false : false);

  const [copied, setCopied] = useState(false);
  const [msgCopied, setMsgCopied] = useState(false);

  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);

  // پیام‌های اعلان بالای صفحه (Top Banner Notification)
  const [topNotification, setTopNotification] = useState<{
    visible: boolean;
    title: string;
    text: string;
    pulse?: boolean;
  }>({
    visible: false,
    title: "",
    text: "",
    pulse: false,
  });

  const initialAccount = (search.account || "").trim();
  const initialIsEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(initialAccount);

  const [customer, setCustomer] = useState<CustomerInfo>({
    fullName: "",
    email: initialIsEmail ? initialAccount : "",
    phone: "",
    note: initialAccount && !initialIsEmail ? `آیدی / اطلاعات تحویل: ${initialAccount}` : "",
  });

  const paymentCardRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const hasTriggeredPaymentNotice = useRef(false);

  const isLifetime = isProductLifetime(product);

  useEffect(() => {
    trackGaEvent("begin_checkout", {
      currency: "IRR",
      value: Math.round((effectivePrice || 0) * 10),
      items: [{ item_id: product.slug, item_name: product.name }],
    });
  }, [product.slug, product.name, effectivePrice]);
  const orderMessage = buildOrderMessage(product, customer, {
    variantLabel: effectiveVariantLabel,
    priceOverride: effectivePrice,
  });

  const nameError =
    attempted && customer.fullName.trim().length === 0
      ? "نام و نام خانوادگی خود را وارد کنید"
      : null;

  const phoneError =
    attempted && customer.phone.trim().length === 0
      ? "شماره تماس خود را وارد کنید"
      : null;

  const emailError =
    attempted && customer.email.trim().length === 0
      ? "ایمیل خود را وارد کنید"
      : null;

  const isReady =
    customer.fullName.trim().length > 0 &&
    customer.phone.trim().length > 0 &&
    customer.email.trim().length > 0;

  const setField =
    (key: keyof CustomerInfo) =>
    (value: string) => {
      setCustomer((current) => ({
        ...current,
        [key]: value,
      }));
    };

  const vibrate = (pattern: number | number[] = 200) => {
    if ("vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {}
    }
  };

  const showTopNotice = (title: string, text: string, duration = 6500, pulse = false) => {
    setTopNotification({
      visible: true,
      title,
      text,
      pulse,
    });

    if (duration > 0) {
      setTimeout(() => {
        setTopNotification((prev) => ({ ...prev, visible: false }));
      }, duration);
    }
  };

  // بررسی هوشمند اسکرول: وقتی کاربر به بخش شماره کارت می‌رسد
  useEffect(() => {
    const handleScroll = () => {
      if (hasTriggeredPaymentNotice.current || !paymentCardRef.current) return;

      const rect = paymentCardRef.current.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.75) {
        hasTriggeredPaymentNotice.current = true;
        vibrate([150, 80, 150]);
        showTopNotice(
          "توجه بسیار مهم پیش از پرداخت:",
          "حتماً تصویر رسید و فیش واریزی خود را تا پایان تحویل سفارش نزد خود نگه دارید.",
          7000
        );
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const goToField = (element: HTMLElement | null) => {
    if (!element) return;

    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    setTimeout(() => {
      element.focus();
    }, 350);
  };

  const validateBeforeSend = () => {
    setAttempted(true);
    setSubmitted(false);

    if (customer.fullName.trim().length === 0) {
      vibrate(200);
      goToField(nameRef.current);
      return false;
    }

    if (customer.phone.trim().length === 0) {
      vibrate(200);
      goToField(phoneRef.current);
      return false;
    }

    if (customer.email.trim().length === 0) {
      vibrate(200);
      goToField(emailRef.current);
      return false;
    }

    return true;
  };

  const copyCard = async () => {
    try {
      await navigator.clipboard.writeText(CARD_NUMBER);
      setCopied(true);
      vibrate(100);
      showTopNotice(
        "شماره کارت کپی شد ✓",
        "مبلغ دقیق را واریز فرمایید و حتماً از تصویر رسید پرداختی اسکرین‌شات یا عکس بگیرید.",
        6000
      );
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(orderMessage);
      setMsgCopied(true);
      vibrate(100);
      showTopNotice(
        "متن فاکتور کپی شد ✓",
        "پس از باز شدن ربات، دکمه Start را بزنید و سپس این متن را در چت Paste و ارسال کنید.",
        8000,
        true
      );
      setTimeout(() => setMsgCopied(false), 2500);
    } catch {
      setMsgCopied(false);
    }
  };

  return (
    <>
      {/* پیام اعلان قرمز شناور، نرم و چشم‌گیر بالای سایت */}
      <div
        className={`fixed left-0 right-0 top-0 z-[9999] transition-all duration-500 ease-out px-4 py-3 ${
          topNotification.visible
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div
          className={`mx-auto max-w-2xl rounded-2xl border-2 border-red-500 bg-red-600/95 text-white shadow-2xl backdrop-blur-md px-5 py-4 flex items-center justify-between gap-4 ${
            topNotification.pulse ? "animate-pulse ring-4 ring-red-400/40" : ""
          }`}
          dir="rtl"
        >
          <div className="flex items-start gap-3 min-w-0">
            <Bell className="w-6 h-6 shrink-0 mt-0.5 text-white" />
            <div>
              <p className="text-sm font-black text-white">{topNotification.title}</p>
              <p className="mt-1 text-xs md:text-sm font-medium leading-6 text-red-50">
                {topNotification.text}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setTopNotification((p) => ({ ...p, visible: false }))}
            className="rounded-xl bg-black/20 hover:bg-black/40 px-3 py-1.5 text-xs font-bold text-white transition-colors"
          >
            متوجه شدم
          </button>
        </div>
      </div>

      <Section
        className="aurora overflow-x-hidden"
        title="پرداخت و ارسال رسید"
        subtitle={isLifetime ? `تکمیل خرید ${product.name}` : `تکمیل سفارش ${product.name}`}
      >
        {isEffectiveOutOfStock && (
          <div className="mb-6 rounded-2xl border border-rose-500/40 bg-rose-500/15 p-4 text-center">
            <p className="text-sm font-bold text-rose-400 flex items-center justify-center gap-1.5"><AlertTriangle className="w-4 h-4" /><span>این محصول یا پلن انتخابی در حال حاضر ناموجود است</span></p>
            <p className="mt-1 text-xs text-muted-foreground">ظرفیت این سرویس تکمیل شده است و امکان ثبت سفارش یا واریز وجود ندارد. جهت اطلاعات بیشتر با پشتیبانی در ارتباط باشید.</p>
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] overflow-hidden">
          <div className="space-y-5 min-w-0">
            <div className="glass-panel rounded-3xl p-4 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <ServiceIcon
                    slug={product.slug}
                    iconUrl={product.iconUrl}
                    imageFit={product.imageFit}
                    className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 aspect-square rounded-2xl sm:rounded-3xl border border-border/80 bg-secondary/60 shadow-md"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">{isLifetime ? "محصول دیجیتال (دائمی)" : "محصول / اشتراک"}</p>
                    <h1 dir="rtl" style={{ unicodeBidi: "isolate" }} className="text-lg sm:text-xl font-bold text-foreground break-words">
                      {formatRtlSafeTitle(product.name)}
                    </h1>
                    {effectiveVariantLabel ? (
                      <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-2.5 py-0.5 text-xs font-bold text-primary">
                        {effectiveVariantLabel}
                      </p>
                    ) : product.duration ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {isLifetime ? "دسترسی دائمی و مادام‌العمر (بدون اشتراک)" : product.duration}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:flex-col sm:items-end border-t border-border/50 pt-3 sm:border-0 sm:pt-0">
                  <p className="text-xs text-muted-foreground">مبلغ قابل پرداخت:</p>
                  <p className="text-lg sm:text-xl font-black text-primary">
                    {isEffectiveOutOfStock ? "ناموجود" : formatPrice(effectivePrice)}
                  </p>
                </div>
              </div>
            </div>

            {/* اطلاعات مشتری - حفظ کامل فیلدها و استایل‌ها */}
            <div className="glass-panel rounded-3xl p-4 sm:p-6">
              <h2 className="text-lg font-bold">اطلاعات مشتری</h2>

              <div className="mt-5 space-y-4">
                <div>
                  <label htmlFor="fullName" className="text-sm font-medium">
                    نام و نام خانوادگی
                  </label>
                  <input
                    ref={nameRef}
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    value={customer.fullName}
                    onChange={(e) => setField("fullName")(e.target.value)}
                    className={`${fieldClass} ${nameError ? "border-red-500 focus:border-red-500" : ""}`}
                    placeholder="نام و نام خانوادگی"
                  />
                  {nameError ? <p className="mt-2 text-xs text-red-500">{nameError}</p> : null}
                </div>

                <div>
                  <label htmlFor="phone" className="text-sm font-medium">
                    شماره تماس
                  </label>
                  <input
                    ref={phoneRef}
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={customer.phone}
                    onChange={(e) => setField("phone")(e.target.value)}
                    className={`${fieldClass} ${phoneError ? "border-red-500 focus:border-red-500" : ""}`}
                    placeholder="0912..."
                    dir="ltr"
                  />
                  {phoneError ? <p className="mt-2 text-xs text-red-500">{phoneError}</p> : null}
                </div>

                <div>
                  <label htmlFor="email" className="text-sm font-medium">
                    ایمیل
                  </label>
                  <input
                    ref={emailRef}
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={customer.email}
                    onChange={(e) => setField("email")(e.target.value)}
                    className={`${fieldClass} ${emailError ? "border-red-500 focus:border-red-500" : ""}`}
                    placeholder="example@email.com"
                    dir="ltr"
                  />
                  {emailError ? <p className="mt-2 text-xs text-red-500">{emailError}</p> : null}
                </div>

                <div>
                  <label htmlFor="note" className="text-sm font-medium">
                    توضیحات <span className="mr-1 text-xs text-muted-foreground">(اختیاری)</span>
                  </label>
                  <textarea
                    id="note"
                    value={customer.note}
                    onChange={(e) => setField("note")(e.target.value)}
                    className={`${fieldClass} min-h-24 resize-y`}
                    placeholder="اگر توضیحی دارید بنویسید..."
                  />
                </div>
              </div>
            </div>

            {/* اطلاعات پرداخت و شماره کارت */}
            <aside ref={paymentCardRef} className="h-fit space-y-4 rounded-3xl border border-border bg-card/70 p-6">
              <h2 className="text-base font-bold">اطلاعات پرداخت</h2>

              <div className="rounded-2xl border border-border bg-background/50 p-4">
                <p className="text-xs text-muted-foreground">مبلغ قابل پرداخت</p>
                <p className="mt-2 text-2xl font-bold text-neon-blue">
                  {isEffectiveOutOfStock ? "ناموجود" : formatPrice(effectivePrice)}
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-background/50 p-4">
                <p className="text-xs text-muted-foreground">شماره کارت</p>
                <p className="mt-2 text-lg font-bold tracking-wider" dir="ltr">
                  {CARD_NUMBER_GROUPED}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">به نام {CARD_HOLDER}</p>
                <NeonButton variant="outline" size="sm" className="mt-4 w-full" onClick={copyCard}>
                  {copied ? "شماره کارت کپی شد ✓" : "کپی شماره کارت"}
                </NeonButton>
              </div>

              <div className="rounded-2xl border border-border bg-background/50 p-4">
                <p className="text-xs text-muted-foreground">متن فاکتور سفارش</p>
                <pre className="mt-3 whitespace-pre-wrap text-xs leading-6 text-muted-foreground">
                  {orderMessage}
                </pre>
                <NeonButton variant="outline" size="sm" className="mt-4 w-full" onClick={copyMessage}>
                  {msgCopied ? "متن سفارش کپی شد ✓" : "کپی متن کامل سفارش"}
                </NeonButton>
              </div>
            </aside>

            {/* بخش ارسال در ربات تلگرام (بخش آپلود تصویر به کلی حذف شد) */}
            <div className="glass-panel rounded-3xl p-6">
              <h2 className="text-lg font-bold">اتمام سفارش و ارسال به ربات</h2>

              <p className="mt-2 text-sm text-muted-foreground">
                پس از واریز مبلغ، دکمه زیر را بزنید تا متن سفارش کپی شود و مستقیم به ربات متصل شوید.
              </p>

              {!isReady ? (
                <p className="mt-4 rounded-2xl border border-border bg-background/50 p-4 text-xs leading-7 text-muted-foreground">
                  ابتدا نام، شماره تماس و ایمیل خود را در فرم بالا تکمیل کنید.
                </p>
              ) : null}

              <div className="mt-4">
                <button
                  type="button"
                  disabled={isSubmitting || isEffectiveOutOfStock}
                  onClick={async () => {
                    if (isEffectiveOutOfStock) return;
                    if (!validateBeforeSend()) return;
                    if (isSubmitting) return;

                    setIsSubmitting(true);
                    try {
                      // دو ضربه ویبره هماهنگ برای توجه کاربر
                      vibrate([120, 60, 220]);

                      // ۱. کپی قطعی متن فاکتور در کلیپ‌بورد گوشی کاربر
                      try {
                        await navigator.clipboard.writeText(orderMessage);
                      } catch {}

                      // ۲. نمایش نوار قرمز رنگ بزرگ در بالای صفحه با انیمیشن ملایم
                      showTopNotice(
                        "متن فاکتور کپی شد ✓",
                        "در ربات تلگرام ابتدا دکمه Start را بزنید، سپس متن فاکتور را Paste کرده و بفرستید. در پایان عکس فیش را ارسال کنید.",
                        10000,
                        true
                      );

                      // ۳. ثبت سفارش در بک‌اند سایت
                      let targetTelegramUrl = "https://t.me/vaich_new_receipt_bot";
                      try {
                        const orderRes = await fetch("/api/create-order", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            customerName: customer.fullName,
                            customerPhone: customer.phone,
                            customerEmail: customer.email,
                            notes: customer.note,
                            orderMessage,
                            product: {
                              slug: product.slug,
                              name: effectiveVariantLabel ? `${product.name} (${effectiveVariantLabel})` : product.name,
                              price: effectivePrice,
                            },
                          }),
                        });
                        if (orderRes.ok) {
                          const orderData = await orderRes.json();
                          if (orderData?.telegramUrl) {
                            targetTelegramUrl = orderData.telegramUrl;
                          }
                        }
                      } catch {
                        // fallback to base bot url
                      }

                      setSubmitted(true);
                      trackGaEvent("purchase", {
                        currency: "IRR",
                        value: Math.round((effectivePrice || 0) * 10),
                        items: [{ item_id: product.slug, item_name: product.name }],
                      });

                      // ۴. هدایت آرام کاربر به ربات جدید تلگرام پس از نمایش پیام
                      setTimeout(() => {
                        window.location.href = targetTelegramUrl;
                      }, 1800);
                    } catch (err) {
                      console.error("Order redirect error:", err);
                      window.location.href = "https://t.me/vaich_new_receipt_bot";
                    } finally {
                      setIsSubmitting(false);
                    }
                  }}
                  className={`${neonButtonClass(
                    "outline",
                    "xl",
                    "w-full border-transparent bg-purple-600 text-white hover:bg-purple-700 hover:text-white font-black",
                  )} ${isReady && !isSubmitting ? "" : "opacity-50"}`}
                >
                  {isSubmitting ? "در حال آماده‌سازی و انتقال..." : <span className="inline-flex items-center justify-center gap-2"><Bot className="w-5 h-5" /><span>ارسال رسید در ربات</span></span>}
                </button>
              </div>

              <p className="mt-4 rounded-2xl border border-border bg-background/50 p-4 text-xs leading-7 text-muted-foreground">
                با انتخاب این دکمه، متن سفارش کپی شده و ربات تلگرام VAICH برای شما باز خواهد شد.
                <span dir="ltr"> @{CONTACT_TELEGRAM_ID}</span>
              </p>

              <aside aria-label="راهنمای جایگزین ارسال رسید" className="mt-4 rounded-2xl border border-border bg-background/60 p-4 text-xs leading-7 text-foreground">
                <p className="font-bold">نتوانستید رسید را ارسال کنید؟</p>
                <p>با پشتیبانی وایچ تماس بگیرید. اگر قبلاً پرداخت کرده‌اید، دوباره واریز نکنید؛ ابتدا دربارهٔ روش ارسال رسید راهنمایی بگیرید.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { channel: "phone", href: `tel:${CONTACT_PHONE}`, label: "تماس با پشتیبانی" },
                    { channel: "telegram", href: CONTACT_TELEGRAM_URL, label: "پشتیبانی تلگرام" },
                    { channel: "whatsapp", href: CONTACT_WHATSAPP_URL, label: "پشتیبانی واتساپ" },
                  ].map(({ channel, href, label }) => (
                    <a
                      key={channel}
                      href={href}
                      {...(channel === "phone" ? {} : { target: "_blank", rel: "noopener noreferrer", referrerPolicy: "no-referrer" as const })}
                      onClick={() => trackGaEvent("checkout_support_click", { channel, item_id: product.slug })}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-primary/30 px-3 font-bold text-primary hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {label}
                      {channel === "phone" && <bdi dir="ltr">{CONTACT_PHONE_PERSIAN}</bdi>}
                    </a>
                  ))}
                </div>
              </aside>

              {/* High-Trust CRO Strip */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl border border-border/70 bg-secondary/30 p-3 text-[11px] font-bold text-foreground/90">
                <span>✓ دارای اینماد رسمی</span>
                <span>✓ تاییدشده در ترب</span>
                <span>{isLifetime ? "✓ تحویل لینک فایل پس از تأیید رسید" : "✓ پیگیری وضعیت تحویل از طریق پشتیبانی"}</span>
                <span>✓ پشتیبانی آنلاین و تلفنی</span>
              </div>

              {/* Smart Checkout Cross-Sell */}
              <div className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-primary">محصول مرتبط</div>
                  <div className="text-xs font-extrabold text-foreground truncate">
                    {product.slug === "vaich-study-planner" ? "پلنر لایف‌استایل وایچ" : "پلنر تحصیلی وایچ"}
                  </div>
                </div>
                <Link
                  to={product.slug === "vaich-study-planner" ? "/products/vaich-life-planner" : "/products/vaich-study-planner"}
                  className="shrink-0 rounded-xl bg-primary/15 hover:bg-primary/25 text-primary px-3 py-1.5 text-[11px] font-bold transition-colors"
                >
                  مشاهده
                </Link>
              </div>

              {submitted ? (
                <p
                  role="status"
                  className="mt-5 rounded-2xl border border-neon-blue/50 bg-background/60 p-4 text-sm leading-8 text-neon-blue"
                >
                  اطلاعات آماده شد و صفحه ربات تلگرام در حال باز شدن است...
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </Section>
    </>
  );
      }
