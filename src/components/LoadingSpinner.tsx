import { Loader2 } from "lucide-react";

export function LoadingSpinner({ label = "Se încarcă..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <Loader2 className="h-8 w-8 animate-spin text-[#C6A357]" />
      <p className="text-sm text-white/50">{label}</p>
    </div>
  );
}
