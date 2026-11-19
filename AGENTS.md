# Project architecture
- Keep Cronici data access and query keys in `src/lib/cronici.ts`, with pure contest eligibility/ranking rules next to their tests, so all surfaces share approved-and-opted-in filtering.
- Keep external Horizons Auth identity on authClient and Gamification on its sessionless anon client; explicit owner IDs scope requests but never authorize them, so database RLS and verified server identity remain responsible for authorization. Keep contest votes/views atomic via RPCs.
- Keep Cronici social interactions in the focused lightbox component and use the existing tickets table for post reports, avoiding a second reporting system.
