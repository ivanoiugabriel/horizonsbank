import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep the requested English URL compatible with the existing Romanian bank route.
export const Route = createFileRoute("/bank")({
  beforeLoad: () => { throw redirect({ to: "/banca", replace: true }); },
});