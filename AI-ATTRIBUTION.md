# AI attribution

## 2026-11-25: AGENTS.md (new file), AI-ATTRIBUTION.md (new file), CLAUDE.md, README.md, docs/README.md

Tool: Claude Code
Model: Claude Opus 5.5
Task: Create AGENTS.md on a new branch, moving the CLAUDE.md content into it and pointing CLAUDE.md at it. Add AI attribution rules, including the header line for TypeScript files.

## 2026-11-25: AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Add a rule that git commits end with '[agent-assisted]'.

## 2026-11-25: apps/web/vitest.config.ts, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, delete the Vitest poolOptions setting, which Vitest 4 removed, instead of restoring the two-worker cap.

## 2026-11-25: apps/backend/package.json, pnpm-workspace.yaml, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, remove the unused backend dependencies multer, @types/multer and @aws-sdk/client-rds, plus the leftover multer override.

## 2026-11-25: apps/web/src/pages/__tests__/ErrorPage.test.tsx (new file), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, add a test for ErrorPage, the only top-level page without one.

## 2026-11-25: apps/web/src/store/auth.ts, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, derive the auth store's User type from the shared UserRead type instead of duplicating it.

## 2026-11-25: AGENTS.md, AI-ATTRIBUTION.md, README.md, docs/WEB_DESIGN_V2.md, apps/web/tsconfig.json, apps/web/vite.config.ts, apps/web/vitest.config.ts, and these files moved from apps/web/src/ to apps/web/tests/: setup.ts, app.test.tsx; components/ (EnrollmentCard, ExitReasonBadge, FilterBar, Layout, OverdueBadge, PhotoGallery, PhotoUpload, ProgramRosterTable, ProtectedRoute, RedirectRoute, ResourceRow, RoleGate, SearchBar, StatStrip, SubjectPicker, SubjectTypeBadge, Tabs, TrainingPicker, VisitForm, VisitQuestionsPanel, WeightDelta, ZScoreBadge).test.tsx; components/ui/ (ConfirmDialog, FormField, FormSelect, LoadingAndEmptyState, PageHeader, PhoneInput, StatCard).test.tsx; hooks/parseZodErrors.test.ts; pages/ (DashboardPage, ErrorPage, LanguagePage, UnenrolledPage).test.tsx; pages/admin/ (AdminBirthingAssistantsPage, AdminLookupsPage, AdminPage, AdminProgramsPage, AdminQuestionSetsPage, AdminSitesPage, AdminUsersPage).test.tsx; pages/auth/LoginPage.test.tsx; pages/children/ (AddChildPage, ChildDetailPage, ChildrenPage, EditChildPage).test.tsx; pages/enrollments/ (EnrollPage, EnrollmentDetailPage, ExitEnrollmentPage).test.tsx; pages/events/ (AddEventPage, EventDetailPage, EventsPage).test.tsx; pages/families/ (AddFamilyPage, EditFamilyPage, FamiliesPage, FamilyDetailPage).test.tsx; pages/mothers/ (AddMotherPage, EditMotherPage, MotherDetailPage, MothersPage).test.tsx; pages/people/ (AddPersonPage, EditPersonPage, PeoplePage, PersonDetailPage).test.tsx; pages/programs/ (ProgramRosterPage, ProgramsPage).test.tsx; pages/reports/ (NutritionReportColors, ReportDetailPage, ReportsPage).test.tsx; pages/visits/ (EditVisitPage, RecordVisitPage, VisitDetailPage, VisitsPage).test.tsx; utils/ (datetime, guatemalanHolidays).test.ts
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, move the web tests into an apps/web/tests folder that mirrors src, with an @/ import alias. The user approved a one-off script for the path rewrites and header lines.

## 2026-11-25: apps/web/tests/app.test.tsx (deleted), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Delete the placeholder app.test.tsx, which tested no app code.

## 2026-11-25: apps/web/tests/components/ZScoreBadge.test.tsx, apps/web/tests/components/RoleGate.test.tsx, apps/web/tests/components/ExitReasonBadge.test.tsx, apps/web/tests/components/SubjectTypeBadge.test.tsx, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, convert four repetitive web test files to it.each tables.

## 2026-11-25: .github/workflows/pipeline.yml, turbo.json, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, speed up CI by running lint, tests and build in parallel and giving each job its own Turborepo cache key. Pushes to main always run the tests fresh.

## 2026-11-25: apps/backend/src/middleware/soft-delete.ts, apps/backend/tests/soft-delete.test.ts (new file), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, make the soft-delete middleware filter findFirstOrThrow, findUniqueOrThrow, aggregate and groupBy, with tests.

## 2026-11-25: apps/backend/package.json, apps/web/package.json, packages/shared/package.json, pnpm-workspace.yaml, pnpm-lock.yaml, packages/shared/src/schemas/ (birthing-assistant, family, photo, program, question, report, visit).ts, packages/shared/src/schemas/__tests__/update-schemas.test.ts (new file), apps/backend/src/app.ts, apps/backend/tests/children.test.ts, apps/web/src/hooks/useFieldErrors.ts, apps/web/src/pages/auth/LoginPage.tsx, apps/web/tests/pages/auth/LoginPage.test.tsx, apps/web/tests/pages/events/AddEventPage.test.tsx, CLAUDE.local.md (not committed), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: On a new branch, fix the known dependency vulnerabilities, including the moves to Zod 4, React Router 7 and @hono/node-server 2. Also add a local rule to explain long commands before running them.

## 2026-11-25: apps/backend/package.json, apps/backend/src/routes/auth.ts, packages/shared/package.json, packages/shared/tsconfig.json, packages/shared/tsconfig.build.json (new file), packages/shared/vitest.config.ts (new file), AGENTS.md, .claude/skills/naru-backend/SKILL.md, AI-ATTRIBUTION.md, apps/backend/tests/config-validation.test.ts, and these moved test files: apps/backend/tests/routes/ (admin, auth, birthing-assistants, children, dashboard, enrollments, events, families, files, health, mothers, people, photos, programs, questions, reports, search, users, visits).test.ts; apps/backend/tests/middleware/ (auth, rate-limit, soft-delete).test.ts; apps/backend/tests/storage/local.test.ts; packages/shared/tests/health/zscore.test.ts; packages/shared/tests/schemas/ (phone, update-schemas).test.ts
Tool: Claude Code
Model: Claude Opus 5.5
Task: Moved the backend and shared tests into folders that mirror src, so every package follows the web layout, and limited the deploy bundle to the files production needs, because it was shipping tests. The user approved a one-off script for the import paths and header lines.

## 2026-11-25: AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Changed the attribution rule to record what was done and why, so entries explain the change rather than the process, and added a rule to keep AGENTS.md current and report discrepancies, so it doesn't drift from the code.

## 2026-11-25: CLAUDE.md, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Merged dev into the infra/ pull request and resolved the CLAUDE.md conflict by moving its infra/ line to AGENTS.md, because the project instructions now live there.

## 2026-11-25: .github/dependabot.yml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Grouped Dependabot's weekly minor and patch updates into one pull request, and its GitHub Actions updates into another, because separate pull requests for each package were piling up.

## 2026-11-25: AGENTS.md, .claude/skills/naru-backend/SKILL.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Corrected statements in AGENTS.md and the backend skill that no longer matched the code, such as which models have deletedAt, how tests are set up and what list endpoints return, because following them would produce wrong code.

## 2026-11-25: apps/web/src/api/families.ts, apps/web/tests/pages/UnenrolledPage.test.tsx, apps/web/tests/pages/children/ (AddChildPage, EditChildPage).test.tsx, apps/web/tests/pages/families/FamiliesPage.test.tsx, apps/web/tests/pages/mothers/ (AddMotherPage, EditMotherPage).test.tsx, apps/web/tests/pages/programs/ProgramRosterPage.test.tsx, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Removed skip and limit from the families list response type and its test fixtures, because the API does not return them.

## 2026-11-25: apps/backend/src/db.ts, apps/backend/src/middleware/soft-delete.ts, apps/backend/src/services/ (admin, birthing-assistant, child, dashboard, enrollment, event, family, mother, person, photo-attachment, program, question, question-set, search, site, user, visit).service.ts, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Gave the Prisma client its real type and replaced every any in the backend source, because the client was declared any, which turned off type-checking for every database query.

## 2026-11-25: apps/backend/src/services/ (dashboard, family, site).service.ts, apps/backend/tests/routes/ (dashboard, families).test.ts, apps/backend/tests/routes/sites.test.ts (new file), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Excluded soft-deleted children, visits and enrollments from the families list and dashboard, because the soft-delete filter does not reach nested data, and let a site's boundary be cleared, because null was treated as no change.

## 2026-11-25: apps/backend/src/services/dashboard.service.ts, apps/backend/tests/routes/dashboard.test.ts, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Excluded visits on soft-deleted enrollments from the dashboard's recent visits and visit counts, because deleting an enrollment does not delete its visits.

## 2026-11-25: apps/backend/package.json, apps/backend/tsconfig.json, apps/backend/tsconfig.build.json (new file), apps/backend/tests/ (http, setup).ts, apps/backend/tests/middleware/soft-delete.test.ts, apps/backend/tests/storage/local.test.ts, apps/backend/tests/routes/ (admin, auth, birthing-assistants, children, dashboard, enrollments, events, families, files, health, mothers, people, photos, programs, questions, search, users, visits).test.ts, apps/web/src/pages/auth/LoginPage.tsx, apps/web/tests/components/ (PhotoUpload, ZScoreBadge).test.tsx, apps/web/tests/pages/auth/LoginPage.test.tsx, apps/web/tests/pages/families/AddFamilyPage.test.tsx, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Removed any from the tests and LoginPage and made lint type-check the backend tests, because they were not checked at all and mistakes in them went unnoticed. The user approved one-off scripts for the repeated patterns.

## 2026-11-25: apps/web/src/main.tsx, apps/web/src/utils/validationMessages.ts (new file), apps/web/tests/utils/validationMessages.test.ts (new file), apps/web/src/hooks/useFieldErrors.ts, apps/web/tests/hooks/firstFieldError.test.ts (new file), apps/web/src/components/VisitForm.tsx, apps/web/src/pages/enrollments/ (EnrollPage, EnrollmentDetailPage, ExitEnrollmentPage).tsx, packages/shared/src/i18n/ (en, es).ts, packages/shared/src/schemas/ (enums, phone).ts, packages/shared/src/schemas/message.ts (new file), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Replaced Zod's default messages in the web forms with plain English and Spanish sentences and showed form labels instead of internal field names, because a blank required field showed "Too small: expected string to have >=1 characters".

## 2026-11-28: package.json, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Bumped turbo from 2.11.10 to 2.11.13 to pick up the latest patch release.

## 2026-11-28: biome.json (new file), package.json, pnpm-lock.yaml, .github/workflows/pipeline.yml, AGENTS.md, AI-ATTRIBUTION.md, plus 295 .ts/.tsx/.js/.cjs/.json/.css files across apps/ and packages/ reformatted by Biome
Tool: Claude Code
Model: Claude Opus 5.5
Task: Added Biome so `pnpm format` formats code, sorts imports and deletes unused imports, and CI checks it, because the repo had no formatter or linter and unused imports were never removed. Ran it once over the codebase, which removed 58 unused imports.

## 2026-11-28: apps/web/package.json, pnpm-lock.yaml, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Upgraded react, react-dom and their types from 18 to 19 together, plus react-leaflet 4 to 5, because Dependabot split the React upgrade into two PRs that each failed on their own and react-leaflet 4 only supports React 18.

## 2026-11-28: apps/backend/package.json, apps/web/package.json, packages/shared/package.json, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Applied Dependabot's 15 minor and patch updates from #157, which conflicted with dev, and restored the ^ ranges on the React packages that the React 19 upgrade had pinned exactly.

## 2026-11-28: apps/web/package.json, pnpm-lock.yaml, apps/web/src/components/Tabs.tsx, apps/web/src/pages/events/EventsPage.tsx, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Upgraded jsdom from 26 to 31 and put real spaces in the tab label/count and the sr-only agenda dates, because jsdom 31 treats spans as inline and exposed that their accessible names ran together ("Exited3", "13/10/2026.1 linked visit").

## 2026-11-28: apps/web/src/components/MapPicker.tsx (deleted), apps/web/src/components/index.ts, apps/web/src/pages/admin/AdminSitesPage.tsx, apps/web/tests/pages/admin/AdminSitesPage.test.tsx, apps/web/package.json, pnpm-lock.yaml, packages/shared/src/schemas/lookups.ts, packages/shared/src/i18n/en.ts, packages/shared/src/i18n/es.ts, apps/backend/prisma/schema.prisma, apps/backend/prisma/migrations/20261129014304_remove_site_location/migration.sql (new file), apps/backend/src/services/site.service.ts, apps/backend/tests/routes/sites.test.ts, apps/backend/scripts/seed-dev-data.ts, docs/ARCHITECTURE.md, docs/WEB_DESIGN_V2.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Removed the site map picker and site location (lat, lng, boundary) end to end, including the leaflet packages and a migration dropping the three columns, because nothing outside the sites admin screen used the location and the user chose to drop it.

## 2026-11-28: apps/web/package.json, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Upgraded @vitejs/plugin-react from 4 to 6, because version 4 only supports Vite up to 7 and caused deprecation and "Invalid input options" warnings under Vite 8.

## 2026-11-29: apps/backend/package.json, pnpm-lock.yaml, pnpm-workspace.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Upgraded bcrypt from 5 to 6 and removed the `tar` override, because bcrypt 6 ships prebuilt binaries instead of pulling in node-pre-gyp, which was the only thing that depended on tar. Left over from the abandoned PR #104.

## 2026-11-29: apps/web/package.json, pnpm-lock.yaml, apps/web/postcss.config.js, apps/web/tailwind.config.ts (deleted), apps/web/src/index.css, AGENTS.md, .claude/skills/naru-design/SKILL.md, AI-ATTRIBUTION.md, plus 46 .tsx files under apps/web/src/components and apps/web/src/pages whose class names the Tailwind upgrade tool renamed: EnrollmentCard, FilterBar, ProgramRosterTable, ResourceRow, SearchBar, SubjectPicker, Tabs, TrainingPicker, VisitForm, VisitQuestionsPanel, people/PeopleDirectory, ui/ConfirmDialog, ui/FormField, ui/FormSelect, UnenrolledPage, admin/AdminBirthingAssistantsPage, admin/AdminLookupsPage, admin/AdminPage, admin/AdminProgramsPage, admin/AdminQuestionSetsPage, admin/AdminSitesPage, admin/AdminUsersPage, auth/LoginPage, children/AddChildPage, children/ChildDetailPage, children/ChildrenPage, enrollments/EnrollPage, enrollments/EnrollmentDetailPage, enrollments/ExitEnrollmentPage, events/EventsPage, families/AddFamilyPage, families/FamiliesPage, families/FamiliesTable, families/FamilyDetailPage, mothers/AddMotherPage, mothers/MotherDetailPage, mothers/MothersPage, people/AddPersonPage, people/PeoplePage, people/PersonDetailPage, programs/ProgramRosterPage, programs/ProgramsPage, reports/ReportDetailPage, reports/ReportsPage, visits/VisitDetailPage, visits/VisitsPage
Tool: Claude Code
Model: Claude Opus 5.5
Task: Upgraded Tailwind CSS from 3 to 4 with the official upgrade tool, which moved the theme into an `@theme` block in index.css, switched PostCSS to `@tailwindcss/postcss`, removed autoprefixer and renamed utilities to their v4 names. Added base styles that keep v3's border color, button cursor and placeholder color so the app looks the same, and updated AGENTS.md and the design skill to point at `@theme`. Left over from the abandoned PR #104.

## 2026-11-29: apps/web/src/components/Tabs.tsx, apps/web/src/components/FilterBar.tsx, apps/web/src/components/EnrollmentCard.tsx, apps/web/src/components/OverdueBadge.tsx, apps/web/src/components/StatStrip.tsx, apps/web/src/components/SubjectPicker.tsx, apps/web/src/components/TrainingPicker.tsx, apps/web/src/components/WeightDelta.tsx, apps/web/src/pages/reports/ReportTable.tsx, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Removed the stray vertical scrollbar beside the tab row by drawing its baseline as an inset shadow instead of overlapping the tabs 1px onto a border. Also put a space before every `${` that followed a class name, because Tailwind 4 generates no CSS for a class written directly against `${`, which had dropped `md:items-end` from the report filter bar.

## 2026-11-29: AGENTS.md, .github/workflows/branch-policy.yml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Added a Branches section to AGENTS.md that names branches `<type>/<description>` with feat, fix, hotfix, chore, docs, refactor and test types, and a `Verify branch name` job in branch-policy.yml that fails PRs into dev or main from any other name, so branch names stay consistent. Also let branch-policy.yml accept PRs into main from `hotfix/*` branches, so urgent production fixes have a path that skips dev.

## 2026-12-07: apps/backend/prisma.config.ts (new file), apps/backend/package.json, apps/backend/tsconfig.json, apps/backend/prisma/schema.prisma, apps/backend/prisma/seed.ts, apps/backend/scripts/seed-dev-data.ts, apps/backend/src/db.ts, pnpm-lock.yaml, pnpm-workspace.yaml, .github/workflows/pipeline.yml, docs/GETTING_STARTED.md, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Upgraded Prisma from 6.19 to 7.10.1. All three Prisma packages are pinned and bumped together, because Dependabot's separate client and CLI PRs each failed CI on the mismatch. Moved the database URL and seed command into prisma.config.ts and connected the client through @prisma/adapter-pg, as Prisma 7 requires. Shipped the config in the production bundle, dropped the `--schema` flag Prisma 7 removed from the deploy's `db execute`, removed a now-unneeded security override, and documented that `migrate dev` no longer generates or seeds.

## 2026-12-07: .github/dependabot.yml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Added a Dependabot group that bumps `prisma` and every `@prisma/*` package together in one PR, majors included, because the client, CLI and adapter only work at the same version and separate PRs each failed CI. Also added major-only groups for react, vite/vitest and tailwind, whose packages break when bumped one major at a time.

## 2026-12-08: apps/backend/tests/routes/question-sets.test.ts (new file), apps/backend/tests/routes/questions.test.ts, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Moved the question-set route tests out of `questions.test.ts` into their own `question-sets.test.ts`, so each route's tests live in the file named after it as AGENTS.md specifies. No test was changed.

## 2026-12-08: apps/backend/src/db.ts, apps/backend/src/services/auth.service.ts, apps/backend/tests/routes/admin.test.ts, apps/backend/tests/routes/birthing-assistants.test.ts, apps/backend/tests/routes/dashboard.test.ts, infra/scripts/check-prisma-client-drift.cjs, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Removed the six unused variables Biome's lint flagged: an unused `BCRYPT_ROUNDS` constant (only `user.service.ts` hashes passwords), two unused `catch` bindings, and unused names in three backend tests. Fixtures whose rows a test depends on are still created; only their unused names are gone.

## 2026-12-08: apps/backend/src/db.ts, apps/backend/tests/db.test.ts (new file), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Fixed every production database query failing with a 500 after the Prisma 7 upgrade. node-postgres reads `sslmode` differently from Prisma 6's libpq-style engine, so in production the connection string now opts into pg's libpq mode and defaults to `sslmode=require`, restoring Prisma 6's TLS behaviour.

## 2026-12-08: infra/nginx/naru.conf, apps/web/public/.well-known/security.txt, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Replaced the instance's auto-assigned public IP with `naru.page` in both nginx `server_name` directives and in security.txt's `Canonical` URL, so both name the site's real hostname instead of an IP that changes on a stop/start.

## 2026-12-08: infra/nginx/naru.conf, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Pointed nginx's HTTPS block at the Let's Encrypt certificate for naru.page instead of the self-signed certificate, which was removed from the server and made `nginx -t` fail the deploy. The paths live in the repo because each deploy overwrites the server's copy of this file.

## 2026-12-08: .github/workflows/pipeline.yml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Made the deploy back up the live nginx config before installing the new one, and restore it when `nginx -t` fails or the release is rolled back. Before, a failed check left the invalid config on the server, so the next nginx restart failed.

## 2026-12-08: TODO.md (new file), AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Started a TODO list with the steps to make the production database connection verify Aurora's certificate, which it currently encrypts but doesn't check.

## 2026-12-08: TODO.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Added a TODO for automatic security updates on the EC2 host: `dnf-automatic` limited to security patches, email alerts through an SNS topic, and the restart and reboot checks automation leaves to a person.

## 2026-12-08: apps/web/src/pages/admin/AdminUsersPage.tsx, apps/web/src/pages/admin/users/userModel.ts (new file), apps/web/src/pages/admin/users/useAdminUsersPresenter.ts (new file), apps/web/src/pages/admin/users/AdminUsersView.tsx (new file), apps/web/tests/pages/admin/users/userModel.test.ts (new file), apps/web/tests/pages/admin/users/useAdminUsersPresenter.test.tsx (new file), AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Split the 950-line AdminUsersPage into model-view-presenter: a plain-function model, a presenter hook that owns state, queries and handlers, and a props-only view. It is the first page of a one-page-per-PR MVP migration. Behaviour is unchanged. Added unit tests for the model and presenter, and documented the pattern in AGENTS.md.

## 2026-12-08: apps/web/vite.config.ts, apps/web/postcss.config.js (deleted), apps/web/package.json, .github/dependabot.yml, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Switched Tailwind from the PostCSS plugin to `@tailwindcss/vite`, the integration Tailwind 4 recommends for Vite, which removes `postcss` and `@tailwindcss/postcss`. The built CSS is byte-identical to before.

## 2026-12-08: apps/backend/src/utils/env.ts (new file), apps/backend/src/config.ts, apps/backend/prisma.config.ts, apps/backend/prisma/seed.ts, apps/backend/scripts/seed-dev-data.ts, apps/backend/tests/setup.ts, apps/backend/tests/assert-test-database.ts, apps/backend/vitest.config.ts, .github/workflows/pipeline.yml, apps/backend/package.json, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Replaced `dotenv` with Node 24's built-in `process.loadEnvFile()`, which keeps the same rule that a variable already set is never overwritten, and treats a missing `.env` as fine. `prisma.config.ts` and the seed inline the call because the deployed release ships them without `src/`. Updated the comments that named dotenv.

## 2026-12-08: apps/backend/src/utils/jwt.ts (new file), apps/backend/src/middleware/auth.ts, apps/backend/src/services/auth.service.ts, apps/backend/tests/jwt.ts (new file), apps/backend/tests/http.ts, apps/backend/tests/setup.ts, apps/backend/tests/middleware/auth.test.ts, apps/backend/tests/routes/admin.test.ts, apps/backend/tests/routes/auth.test.ts, apps/backend/tests/routes/birthing-assistants.test.ts, apps/backend/tests/routes/children.test.ts, apps/backend/tests/routes/dashboard.test.ts, apps/backend/tests/routes/families.test.ts, apps/backend/tests/routes/health.test.ts, apps/backend/tests/routes/search.test.ts, apps/backend/tests/routes/users.test.ts, apps/backend/package.json, pnpm-lock.yaml, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Replaced `jsonwebtoken` with Hono's built-in `hono/jwt` to drop two dependencies, behind a small wrapper that pins HS256 and logs only the error name, because Hono's error messages contain the whole token. Tests sign tokens with a new synchronous HS256 helper instead, and a test checks that a rejected token is never logged.

## 2026-12-08: apps/backend/src/app.ts, apps/backend/package.json, pnpm-lock.yaml, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Removed `@hono/zod-openapi` and `@hono/swagger-ui`. No route was registered with OpenAPI, so the dev-only `/api/doc` and `/api/ui` endpoints only ever served an empty spec. The app is now a plain `Hono` instance.

## 2026-12-08: packages/shared/src/schemas/enrollment.ts, apps/backend/src/services/enrollment.service.ts, apps/backend/src/routes/enrollments.ts, apps/backend/tests/routes/enrollments.test.ts, apps/web/src/api/enrollments.ts, apps/web/src/pages/programs/ProgramRosterPage.tsx, apps/web/tests/pages/programs/ProgramRosterPage.test.tsx, apps/web/tests/pages/DashboardPage.test.tsx, apps/web/tests/pages/children/ChildDetailPage.test.tsx, apps/web/tests/pages/families/FamilyDetailPage.test.tsx, apps/web/tests/pages/mothers/MotherDetailPage.test.tsx, apps/web/tests/pages/people/PersonDetailPage.test.tsx, apps/web/tests/components/EnrollmentCard.test.tsx, AGENTS.md, AI-ATTRIBUTION.md
Tool: Claude Code
Model: Claude Opus 5.5
Task: Moved the program roster's filtering, search, paging and header counts from the browser to the server. `GET /enrollments` gained `search`, `nutritionalStatus` and `orderBy` and now returns each subject's birth date and community plus the latest visit's weight, gestation and status, and a new `GET /enrollments/summary` returns the counts. The roster now loads one page per request instead of downloading the whole program, which removes the 2,000-enrollment cap.
