import { toast as sonnerToast, type ExternalToast } from "sonner";

/**
 * Turns anything (Error, Supabase/PostgREST error object, string) into a
 * human readable message instead of a bare code like "42703".
 */
export function describeError(input: unknown): string {
  if (!input) return "Eroare necunoscută.";
  if (typeof input === "string") return input;
  if (input instanceof Error) return input.message;

  const e = input as {
    message?: string;
    error_description?: string;
    error?: string;
    details?: string;
    hint?: string;
    code?: string;
  };

  const parts: string[] = [];
  const main = e.message || e.error_description || e.error;
  if (main) parts.push(main);
  if (e.details && e.details !== main) parts.push(e.details);
  if (e.hint) parts.push(`Sugestie: ${e.hint}`);
  if (!parts.length && e.code) parts.push(`Cod eroare: ${e.code}`);

  return parts.length ? parts.join(" — ") : "Eroare necunoscută.";
}

type Options = ExternalToast & { description?: unknown };

function normalize(options?: Options): ExternalToast | undefined {
  if (!options) return undefined;
  const { description, ...rest } = options;
  if (description === undefined || description === null) return rest;
  if (typeof description === "string" || typeof description === "number") {
    return { ...rest, description };
  }
  return { ...rest, description: describeError(description) };
}

/**
 * Drop-in replacement for sonner's `toast`, with richer error formatting.
 * Every notification stays on screen until the user closes it.
 */
export const toast = Object.assign(
  (message: unknown, options?: Options) =>
    sonnerToast(typeof message === "string" ? message : describeError(message), normalize(options)),
  sonnerToast,
  {
    success: (message: unknown, options?: Options) =>
      sonnerToast.success(
        typeof message === "string" ? message : describeError(message),
        normalize(options),
      ),
    info: (message: unknown, options?: Options) =>
      sonnerToast.info(
        typeof message === "string" ? message : describeError(message),
        normalize(options),
      ),
    warning: (message: unknown, options?: Options) =>
      sonnerToast.warning(
        typeof message === "string" ? message : describeError(message),
        normalize(options),
      ),
    error: (message: unknown, options?: Options) =>
      sonnerToast.error(describeError(message), normalize(options)),
  },
);
