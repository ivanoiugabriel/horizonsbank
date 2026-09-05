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
            "group toast pointer-events-auto w-full rounded-xl border border-gold/30 bg-midnight-deep/95 p-4 pr-10 text-white shadow-2xl backdrop-blur-xl",
          title: "font-serif text-sm tracking-wide text-white",
          description: "mt-1 text-xs leading-relaxed text-white/70 break-words",
          icon: "text-gold",
          closeButton:
            "!left-auto !right-2 !top-2 !h-6 !w-6 !translate-x-0 !translate-y-0 !border-gold/40 !bg-midnight !text-gold hover:!bg-gold hover:!text-midnight",
          actionButton: "group-[.toast]:bg-gold group-[.toast]:text-midnight",
          cancelButton: "group-[.toast]:bg-white/10 group-[.toast]:text-white",
          success: "!border-emerald-400/40",
          error: "!border-red-500/50",
          warning: "!border-amber-400/50",
          info: "!border-sky-400/40",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
