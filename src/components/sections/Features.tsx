import { Section } from "@/components/layout/Section";
import { UserCheck, Lock, Layers, CheckCircle2 } from "lucide-react";

const features = [
  {
    title: "اکانت اختصاصی و تک‌کاربره",
    desc: "برخلاف سرویس‌های اشتراکی ارزان، تمام ظرفیت و تاریخچه اکانت منحصراً در اختیار شخص شماست.",
    icon: <UserCheck className="h-5 w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
  },
  {
    title: "پرداخت معتبر و کاهش ریسک بن",
    desc: "شارژ رسمی با روش‌های پرداخت بین‌المللی معتبر و ارائه راهنمای IP پایدار برای سلامت اکانت.",
    icon: <Lock className="h-5 w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
  },
  {
    title: "مالکیت دائمی پلنرهای گوگل‌شیت",
    desc: "یک‌بار پرداخت بدون اشتراک ماهانه، قابل کپی در گوگل درایو شخصی و استفاده در موبایل و لپ‌تاپ.",
    icon: <Layers className="h-5 w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
  },
  {
    title: "تست پیش از تحویل و پیگیری مداوم",
    desc: "تأیید عملی فعال‌سازی قبل از تحویل به مشتری و همراهی فنی واقعی تا آخرین روز اشتراک.",
    icon: <CheckCircle2 className="h-5 w-5 text-primary dark:text-indigo-300" strokeWidth={1.8} />,
  },
];

export function Features({ titleAs = "h2" }: { titleAs?: "h1" | "h2" }) {
  return (
    <Section
      id="why"
      title="چرا VAICH؟"
      titleAs={titleAs}
      subtitle="مزیت‌های فنی و استانداردهایی که تجربه خرید از وایچ را متمایز و مطمئن می‌کند."
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {features.map((f) => (
          <div
            key={f.title}
            className="group rounded-3xl border border-border/80 bg-card/70 p-3.5 sm:p-5.5 shadow-xs hover:border-primary/50 hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
          >
            <div>
              <span className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-secondary/80 border border-border/70 group-hover:scale-105 transition-transform mb-3">
                {f.icon}
              </span>
              <h3 className="text-xs sm:text-base font-black text-foreground leading-snug">
                {f.title}
              </h3>
              <p className="mt-1.5 text-[11px] sm:text-xs leading-5 sm:leading-6 text-muted-foreground/90 font-medium">
                {f.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
