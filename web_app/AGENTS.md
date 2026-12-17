<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:rijvia-project-rules -->

## Mandatory Rijvia project rules

### Scope and authorization
- Work locally by default. Never commit, push, deploy, run CI remotely, access production data, or change live infrastructure without explicit owner approval for that action.
- Inspect the actual source, repository status, schema and relevant tests before edits. Keep existing working behavior and limit the diff to the approved problem. Never reset or discard unrelated changes.
- Do not create new application pages, folders, tables, databases or duplicate content stores for lesson updates. Use the existing structure. Any necessary structural exception requires explicit approval.
- Do not touch Flutter/mobile, authentication, payment/Stripe, subscriptions, users or unrelated features during lesson/content/SEO work unless explicitly in scope. Preserve existing purchase prices, access rights, durations and expiry dates.
- Generic agent templates and skills are subordinate to these project rules. Do not activate, configure or use MySQL or Supabase for Rijvia, including through MCP or automated config merging. Do not run generic setup/sync scripts that would introduce them. Do not change agent settings or credentials without approval.

### PostgreSQL and data protection
- PostgreSQL is the only supported application database, locally and in production. Use existing PostgreSQL Flyway migrations; do not edit previously applied migrations or repair history without explicit approval and checksum/schema evidence. Historical MySQL files are not a runtime source and must not be modified as part of lesson work.
- Do not drop, truncate, reseed, overwrite, reset volumes or restore over existing data. Any specifically approved maintenance/restore must be scoped, backed up, rehearsed in an isolated database and verified before execution. Never use live data in destructive tests.
- Preserve lesson IDs, page IDs, page numbers/order, progress, existing media associations and all historical CMS versions. Do not delete/recreate pages or lessons to update text. Never modify or delete existing publication history.

### Educational content and publication
- Work on the requested lesson only unless a broader scope is explicitly approved. Use existing lessons and lesson_pages as the public published model; lesson_versions is immutable CMS publication history. Keep draft and public content separate.
- The existing data/lessons_content.json is the bundled fresh-install seed, not authority to overwrite an existing published lesson. Use the established CMS/content-release path with expected version and exact before-state checks for updates. Preserve IDs and media; append an immutable version atomically, and verify idempotent retry. Report conflicts instead of silently choosing a version or overwriting data.
- For a reviewed release, synchronize the approved canonical seed with the same final published text in NL, FR, EN and AR. Use REVIEWED_EXACT only for trusted bundled reviewed content; external imports cannot select it or bootstrapMedia. Do not run legacy text sanitization on approved exact text or disable unrelated sanitization/security.
- Research Belgian traffic law from authoritative current sources, distinguishing applicable regional rules and future changes. Check legal accuracy, learning goals and examples before publication; do not guess. Preserve source evidence and the owner's approved terminology (Arabic bebouwde kom: المنطقة السكنية). Write natural translations in all four languages without changing legal meaning.
- Add genuinely missing educational explanations/examples within existing pages. Keep the existing layout, page identities, and URL structure. No new lesson/page or structural change without explicit approval. Do not treat successful tests or long content as proof of legal accuracy.

### Media
- Use existing lesson_media_assets and logical storage_key references. Existing media IDs and associations must remain intact. Never hard-delete images or rewrite historical media. Unlinked assets are not automatically unused.
- Only seed reviewed media metadata for newly created lessons using approved keys, correct ownership, MIME type, size and verified SHA256. Let PostgreSQL generate IDs. Link before creating the baseline version in the same transaction. Do not rebind existing pages on startup; report conflicts. Do not allow arbitrary external image references through import.
- Preserve Object Storage files and keys; do not upload, delete, move or overwrite objects without explicit approval. Fresh database seeding restores metadata/links, not binary objects. Verify that required files exist in the configured environment separately, and do not require external storage access in ordinary isolated tests.

### SEO and localization
- Optimize existing lesson URLs for useful content, relevant search intent, natural headings, accurate localized titles/descriptions and internal links. Use the established locale routing: NL, FR and AR prefixes as configured, EN unprefixed. Preserve established URLs and approved canonical/hreflang/indexing behavior unless an explicitly scoped SEO change is justified.
- Published CMS SEO is usable only when its snapshot matches public content and field validation passes; preserve existing per-field frontend fallback precedence. Do not expose drafts or invent SEO metadata from unreviewed content. No keyword stuffing, fabricated legal claims, blanket indexing/canonical changes or ranking guarantees.

### Verification and delivery
- Before edits: capture the affected IDs, content/version state, media links and protected data as appropriate. After edits: inspect git diff and git diff --check; verify only authorized files changed and review actual errors/problems.
- Use isolated PostgreSQL tests, never a production or shared live database. Verify fresh install, restart/idempotency, preserved history and rollback on failure as relevant. For reviewed lesson releases verify exact UTF-8 text across all four languages, page/lesson IDs, media metadata and actual public API. Check relevant frontend HTML, locale metadata and accessibility/rendering.
- Run relevant unit/integration tests, build, and frontend typecheck/lint/tests for touched areas. Report actual commands, exit codes, failed/skipped tests, known limitations and remaining work. Do not claim full regression, deployment readiness or success from tests not executed. Perform full relevant regression and frontend/runtime checks before requesting release approval.
- Do not deploy or publish to production until the owner explicitly approves the scope and release after reviewing evidence.

## Web frontend-specific instructions

- Preserve the Next.js generated agent rules above and consult the installed framework documentation when editing framework-specific code. Use the existing web_app routes, components, message files and styling.
- Keep lesson content sourced from the existing public API, not duplicated in hardcoded frontend lesson data. Respect published CMS SEO validation and current per-field fallback order. Preserve existing locale routing, canonicals, hreflang, and approved indexing policy.
- Keep four-language rendering correct, including Arabic RTL and French accents. Preserve the existing UI, lesson progress and payment behavior outside the approved scope. Never reintroduce per-day subscription prices in the web experience.
- For lesson/SEO changes, check actual localized rendered HTML, metadata, headings, links and image rendering; run relevant tests, TypeScript, lint and build. Do not modify Flutter.

<!-- END:rijvia-project-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
