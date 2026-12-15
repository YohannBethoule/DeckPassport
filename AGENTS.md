# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev              # Start dev server on http://localhost:3000
pnpm build            # Run migrations + seed + nuxt build
pnpm lint             # ESLint
pnpm typecheck        # Vue/TS type checking

pnpm db:generate      # Generate new Drizzle migration from schema changes
pnpm db:migrate       # Apply pending migrations
pnpm db:seed          # Seed brackets, archetypes, and player titles
pnpm db:backfill-commanders     # Refresh EDHREC ranks and fill missing Universes Beyond flags
pnpm db:backfill-player-titles  # Recalculate titles for all existing players
```

## Architecture

**Nuxt 4** full-stack app. Frontend in `app/`, server in `server/`, shared Zod schemas in `shared/`.

### Data flow

The central type is `InsertDeckWithCommander` (from `shared/schemas/deck.ts`). It is:
- **Input**: the form schema submitted from the frontend
- **Transformed by Zod** at the API boundary into `{ commander, partner, background, archetypes, deck, ...printUris }`
- **Reconstructed** from DB data by `toDeckView()` in `app/composables/useDeckView.ts` for display and editing

Commanders, partners, and backgrounds are deduplicated in the DB: `findOrCreateCommander` / `findOrCreateBackground` in `server/utils/deck.ts` upsert by name. The default image URL stored on the commander/background row is the canonical Scryfall art; alternative prints chosen by the user are stored separately in `decks_to_commander_prints` / `decks_to_background_prints` and only written when the print URI differs from the default.

### Database (Drizzle + Neon)

Schema files in `server/database/schema/`. `server/database/index.ts` exports the pooled `db` instance and `DbTransaction` type using `drizzle-orm/neon-serverless`.

Neon has two branches:
- `main` → production
- `dev` → local dev and preview deployments

The app is hosted on a Hetzner VPS, deployments managed via Coolify.

Set `DATABASE_URL` in `.env` to the `dev` branch connection string for local work.

### Auth (better-auth)

Configured in `server/utils/auth.ts`. Supports Google OAuth and email/password. Session is fetched server-side via `auth.api.getSession({ headers: event.headers })`. Guests can create decks with a null `userId`. Editing, favoriting, and deleting a deck require authentication and an ownership check via `checkDeckOwnership` in `server/utils/deck.ts`.

### Scryfall integration

The deck form uses `app/composables/useScryfall.ts` for interactive card searches and print selection. `DeckView` proxies images through `/api/image-proxy` so `modern-screenshot` can capture them.

On deck creation and edits, `findOrCreateCommander` in `server/utils/deck.ts` looks up each commander and partner whose `is_universes_beyond` is null. `server/utils/scryfall.ts` searches prints by exact name, falls back to Oracle ID, and checks the earliest printing for the `universesbeyond` promo type. The selected artwork has no effect on classification. Failed lookups leave the flag null for a later attempt. A 429 pauses server lookups for at least five minutes and honors longer `Retry-After` values.

For existing rows, `server/database/scryfallBulk.ts` streams Scryfall’s Default Cards export and groups prints by Oracle ID. To use a local copy, run `pnpm db:backfill-commanders "path/to/default-cards.jsonl.gz"`. Both paths share the printing check and persist changes through `server/utils/commanderMetadata.ts`.

### EDHREC commander ranks

`server/utils/edhrec.ts` caches EDHREC’s **Past 2 Years** top 100 in memory for 24 hours per process. Concurrent callers share one refresh. On failure it keeps the last successful list and waits five minutes before another attempt. Use `getCommanderRank` for both persistence and scoring. It handles front faces, repeated names, meld results, and partner pairs in either order. Pair ranks apply only to the pair.

A successful lookup stores ranks 1–100 in `commanders.edhrec_rank` and clears the rank for commanders outside the list. If no list is available, stored ranks are preserved. Scoring then awards a top-100 point only to a solo commander with a stored rank.

### Player titles

Wrap deck creates, edits, favorite changes, and deletes in `withPlayerTitleUpdate` from `server/utils/playerTitle.ts`. It locks the signed-in player's row and saves the deck change and title assignment in one transaction. Guest decks skip title assignment. `player_titles_to_user` stores at most one title per player. The profile reads `playerTitle` and `playerTitleLabel` from `/api/user/[id]` for the title and its tooltip.

`determinePlayerTitle` in `server/utils/playerTitleScore.ts` scores all of a player's decks, including private decks. Each deck adds one point to each matching slug.

- Combine commander, partner, and background colors, ignoring `C`. Count each distinct color once and award `mono-colored` for exactly one color.
- Brackets 5 and 6 count toward `competitive`.
- Use the cached leaderboard for `top-100` or `not-top-100`. Partner decks use the pair's rank.
- Award `ub` or `not-ub` only for a known origin. Partners must agree.

The highest positive score wins. Ties go to the first matching slug in `slugsInPriorityOrder` in `server/utils/playerTitle.ts`. This array defines the `PlayerTitleSlug` type. When adding a title, update the array, the scoring rule, and `playerTitlesData` in `server/database/seed.ts`. A player with no positive score has their assignment cleared.

For an existing database, run migrations and seed first, then backfill commanders before player titles. After changing scoring or tie priority, rerun `pnpm db:backfill-player-titles` to update existing profiles immediately.

### Card export

`DeckViewExport` wraps `DeckView` in an element ref. `useDownloadCard` uses `modern-screenshot`'s `domToPng` at 3× scale to render it as a PNG download. Elements with class `no-export` are excluded.

### Shared schemas

`shared/schemas/` contains Zod schemas used on both client and server. Nuxt aliases `#shared/schemas/*` for imports. The `insertDeckWithCommanderSchema` includes a `.transform()` that reshapes the flat form payload into the structured server-side shape.
