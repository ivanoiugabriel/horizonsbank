import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      className="toaster group"
      position="top-right"
      closeButton
      duration={Infinity}
      expand
      toastOptions={{
        classNames: {
          toast:
            "group toast pointer-events-auto w-full rounded-xl border border-border bg-surface-bar p-4 pr-10 text-foreground shadow-2xl backdrop-blur-xl",
          title: "font-sans text-sm tracking-wide text-foreground",
          description: "mt-1 text-xs leading-relaxed text-muted-foreground break-words",
          icon: "text-primary",
          closeButton:
            "!left-auto !right-2 !top-2 !h-6 !w-6 !translate-x-0 !translate-y-0 !border-border !bg-card !text-primary hover:!bg-primary hover:!text-primary-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-card group-[.toast]:text-foreground",
          success: "!border-border",
          error: "!border-border",
          warning: "!border-border",
          info: "!border-sky-400/40",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
