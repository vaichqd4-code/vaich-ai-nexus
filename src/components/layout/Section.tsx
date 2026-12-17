import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  id,
  title,
  titleAs = "h2",
  subtitle,
  children,
  className,
}: {
  id?: string;
  title?: string;
  titleAs?: "h1" | "h2";
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  const HeadingTag = titleAs;
  const headingId = useId();
  return (
    <section id={id} aria-labelledby={title ? headingId : undefined} className={cn("mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20", className)}>
      {title ? (
        <header className="mb-10 max-w-2xl">
          <HeadingTag id={headingId} className="text-2xl font-extrabold sm:text-3xl">{title}</HeadingTag>
          {subtitle ? (
            <p className="mt-3 text-sm leading-8 text-muted-foreground sm:text-base">{subtitle}</p>
          ) : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
