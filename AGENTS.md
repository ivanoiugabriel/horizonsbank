# Project architecture
- Keep Cronici data access and query keys in `src/lib/cronici.ts`, with pure contest eligibility/ranking rules next to their tests, so all surfaces share approved-and-opted-in filtering.
- Use the existing external Horizons client and owner-scoped browser queries; database RLS remains responsible for authorization, and contest votes/views use the existing atomic RPCs rather than client-side counters.
- Keep Cronici social interactions in the focused lightbox component and use the existing tickets table for post reports, avoiding a second reporting system.
