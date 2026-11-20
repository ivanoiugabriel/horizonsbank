import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto mt-8 flex max-w-md flex-col items-center justify-center rounded-xl border border-border bg-card p-8 text-center">
      <span className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <span className="absolute inset-0 rounded-full bg-muted blur-xl" aria-hidden />
        <Icon className="relative h-8 w-8 text-primary" />
      </span>
      <h3 className="font-serif text-lg text-foreground">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
