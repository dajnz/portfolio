# Changelog

All notable changes to the OpenAPI specs that affect the public contract are
documented in this file, following [Keep a Changelog](https://keepachangelog.com/).
Each entry references the new `info.version` (see `docs/detailed-spec/openapi.md`
— Versioning & Deprecation).

Generated API types always match the latest version — there is no multi-version
runtime support.

## [Unreleased]

### Added

- **Resume three-column contacts layout (v1.0.45 inertia):** `ResumeLayout.contacts_layout`
  gained the `three_columns` value — a three-column contacts table with a
  reduced font size so three items fit on one line in the PDF. The classic
  template only supports `per_line` (normalized and disabled in the admin).
  `info.version` bumped to `1.0.45` in `inertia.yaml`.

- **Mail token configured indicator (v1.0.44 inertia):** `SettingsPageProps`
  gained `mail_api_token_configured` (boolean) — whether a mail API token is
  stored. The token itself stays masked to an empty string, so the admin Mail
  tab can tell "nothing saved yet" apart from "saved but hidden" without
  exposing the secret. `info.version` bumped to `1.0.44` in `inertia.yaml`.

- **Card thumbnails (v1.0.43 inertia + v1.0.10 REST):** a new
  `ThumbnailData` schema (`path`, `retina_path` — the 1x/2x RustFS paths)
  is exposed as a nullable `thumbnail` on `ProjectCardData.screenshots[]`,
  `cover_thumbnail` on `ProjectTableRowData` and `FeaturedProjectData`,
  `lead_image_thumbnail` on `ArticleCardData` and `ArticleTableRowData`,
  and the matching REST `ProjectItem.cover_thumbnail` /
  `ArticleItem.lead_image_thumbnail`. Null means the background generation
  has not finished yet — consumers fall back to the full image
  (ADR-0047). `info.version` bumped to `1.0.43` in `inertia.yaml` and
  `1.0.10` in `openapi.yaml`.

- **Skill group visibility (v1.0.41 inertia):** `SkillGroupEditData` gained
  `is_hidden` (boolean) — the admin skills list can mark a group as hidden,
  which removes the whole group from the landing page `skills` prop while
  keeping its skills available to projects, blog and resume. `info.version`
  bumped to `1.0.41` in `inertia.yaml`.

### Changed

- **Project preview image replaced by a derived screenshot cover (v1.0.42
  inertia + v1.0.9 REST):** `preview_image` / `preview_image_alt` were
  removed from `ProjectCardData`, `ProjectDetailData` and `ProjectEditData`,
  and the `projects` columns are dropped — screenshots are now the project's
  only media source (ADR-0046). `ProjectTableRowData`, `FeaturedProjectData`
  and the REST `ProjectItem` expose the read-only `cover_image`, derived from
  the first screenshot by `sort_order`; the same screenshot supplies the
  project `og:image`. `info.version` bumped to `1.0.42` in `inertia.yaml` and
  `1.0.9` in `openapi.yaml`.

- **Project screenshots dropped the separate alt text (v1.0.40 inertia):**
  `ScreenshotData.alt_text` was removed — the per-locale `title` now
  doubles as the image alt text (renderers fall back to a localized
  "Screenshot of a project" when a locale has no title). The
  `ProjectCardData.screenshots[]` rows swapped `alt_text` for the
  per-locale `title` map. `info.version` bumped to `1.0.40` in
  `inertia.yaml`.

- **Public shared props no longer expose the route table or the app version
  (v1.0.39 inertia):** `InertiaSharedProps` dropped `ziggy` (unused by the
  Vue frontend) and `version` is now shared only on authenticated admin
  responses — public pages no longer enumerate Horizon/storage/admin routes
  or the deployed commit SHA. `info.version` bumped to `1.0.39` in
  `inertia.yaml`.

- **Shared about timezone (v1.0.38 inertia):** `InertiaSharedProps` gained a
  required `about_timezone` string — the owner's IANA zone from the about
  section, resolved and validated server-side with a `UTC` fallback. Public
  publication dates and the public blog's `years` prop / `?year=` filter are
  bucketed in that zone; the admin list's year filter stays UTC.
  `info.version` bumped to `1.0.38` in `inertia.yaml`.

- **Experience rich descriptions and external project URL (v1.0.37 inertia):**
  `TimelineItemCardData.short_description` and `achievements[].description`
  now carry rendered safe HTML from the shared Markdown pipeline (the
  achievement form is inline HTML, always a single line).
  `achievements[].project_link` was removed from both the card and edit
  schemas — links belong in the achievement description Markdown.
  `TimelineItemCardData` gained nullable `project_url` (the external
  project link) and `TimelineItemEditData` gained nullable
  `external_project_url`. The legacy `portfolio.yaml` `TimelineItemData`
  was aligned with the same shape. `info.version` bumped to `1.0.37` in
  `inertia.yaml`.

- **Resume layout rendering options (v1.0.36 inertia):** `ResumeLayout`
  gained `skills_layout` (`per_line` | `inline`), `contacts_show_heading`
  (boolean), `contacts_layout` (`per_line` | `two_columns`) and
  `experience_show_skills` (boolean) — the PDF rendering options edited on
  `/admin/resume`. All four are required; layouts stored before the options
  existed are normalized to `per_line` / `true` / `per_line` / `true`. The
  compact template now follows the selected skills layout (previously always
  inline with proficiency labels). `info.version` bumped to `1.0.36` in
  `inertia.yaml`.

- **Footer version shared (v1.0.35 inertia):** `InertiaSharedProps` gained a
  `version` string — the deployed git tag (or short commit SHA) rendered on
  the left side of the admin footer. Production bakes the deployed ref into
  the image at build time (`APP_VERSION`); development reads the repository's
  git state. `info.version` bumped to `1.0.35` in `inertia.yaml`.

- **Footer copyright owner name shared (v1.0.34 inertia):** `InertiaSharedProps`
  gained a `copyright` object with the locale-resolved `owner_name` from the
  about section (`about_info_translations.name`, `en` fallback), so every
  public and admin footer can render the owner name after the copyright
  year/range without per-page props. No other schema changes; `info.version`
  bumped to `1.0.34` in `inertia.yaml`.

- **Blog tag search localized (v1.0.8 REST, v1.0.33 inertia):** the
  `/api/tags/search` and `/api/blog-tags/search` descriptions now state
  that the query matches every localized tag name and that the returned
  `name` resolves to the request locale (`locale` cookie /
  `Accept-Language`, `en` fallback); the `ArticleCardData` and
  `ArticleDetailData` `tags` descriptions note that article tags render
  as linked chips (`/blog?article_tags={id}`), the same chip as
  `skill_tags`. No schema or wire-shape changes.

- **`console_greeting` moved to the shared Inertia props (v1.0.32 inertia):**
  the console greeting data now ships with `InertiaSharedProps` instead of
  `LandingPageProps`, so the public layout renders `ConsoleGreeting` on every
  public page (not only the landing page). The `InertiaSharedProps`
  `featureFlags` object also gained `console_greeting` (it was missing).
  `console_greeting` removed from `LandingPageProps`. Wire shape of the object
  itself is unchanged; `info.version` bumped to `1.0.32` in `inertia.yaml`.

- **Analytics chart date windows + whole-time adaptive bucketing (v1.0.31 inertia):**
  the `series` endpoint now renders a dense calendar window ending at the current
  period — daily the last 30 days, weekly the last 12 weeks, monthly the last 12
  months (yearly the last 12 years) — with periods without stored rows rendered as
  `0`; the previous 90-row cap is gone. `span=all` returns the whole-time cumulative
  running total bucketed at the finest of day/week/month/year whose full history fits
  30 points, anchored on the metric-wide oldest day so all dimensions of the CTA
  multi-chart share one label sequence. `AnalyticsSeriesResponse`,
  `AnalyticsDefaultChart` and the `analyticsMetricSeries` descriptions updated. No
  schema or wire-shape changes; `info.version` bumped to `1.0.31` in `inertia.yaml`.

- **Analytics dashboard metric loading described (v1.0.29 inertia):**
  description-only change. The `/admin/analytics` page description now states
  that chart/ranking data for the non-default blocks loads from the
  `series`/`rankings` endpoints on selection (a block click or a tab switch),
  not only on click. No schema or wire-shape changes.

- **Description references cleaned (v1.0.7 REST, v1.0.28 inertia):**
  description-only change. Implementation-history narration (dates, step
  numbers, "was removed" / "user request" phrasing) and stale
  detailed-spec / mockup file references are removed from the spec
  descriptions. `ADR-XXXX` decision references are kept. No schema or
  wire-shape changes.

- **Decision references migrated to ADRs (v1.0.6 REST, v1.0.27 inertia):**
  description-only change. Inline implementation-plan assumption IDs
  (`A*`/`B*`/`C*`) in the spec descriptions are replaced with the
  corresponding `docs/adr/ADR-XXXX` references. No schema or wire-shape
  changes.

- **`POST /api/upload` image processing described (v1.0.5 REST, step 12.5):**
  JPEG/PNG/WebP/AVIF uploads are now converted to WebP before storage — EXIF
  auto-orientation, downscale to the `image_max_dimension` setting
  (default 2048), 85% quality encode with all metadata stripped; the returned
  `path` ends in `.webp` and `size` is the stored (processed) size. GIFs and
  PDFs pass through as-uploaded; undecodable files return 422. `shared.yaml`
  upload description + `UploadResponse` descriptions updated. No schema
  changes.

- **Projects `unique_views` block source fixed (v1.0.24, step 11.3):** the
  block previously described the sum of the per-project `unique_visitors`
  rows (a visitor on several project pages counted once per project); it now
  reads the `project_unique_visitors` whole-time metric — the distinct
  visitors across all project pages. `analytics.yaml` descriptions updated.
  No schema changes.

- **CTA `projects` target added (v1.0.23, step 11.3):** the landing hero's
  "View Projects" button now fires `cta_click_projects` — the CTA multi-chart
  covers seven targets (`github`, `demo`, `cv`, `feedback`, `projects`,
  `language`, `theme`); `analytics.yaml` descriptions updated. No schema
  changes.

### Removed

- **`ArticleEditData.is_featured` removed (v1.0.30 inertia):** the blog
  article `featured` flag was write-only — persisted and editable in the
  admin form but never read by any surface (no public featured section, no
  admin list column or filter). The `blog_articles.is_featured` column, the
  form toggle and the payload field are removed. Wire-shape change:
  `ArticleEditData` no longer carries `is_featured`, and the store/update
  payload no longer accepts it.

### Added

- **`SeoProps.article` blog-article Open Graph metadata (v1.0.26, step 13.8):**
  the `SeoProps` schema gains an optional `article` object
  (`published_time`, `author`, `tags[]`) emitted on blog-article detail pages
  as `article:published_time`, `article:author` and one `article:tag` per
  article tag/attached skill (seo.md:65). `shared.yaml` schema change; no REST
  schema changes.

- **`AboutEditPageProps` timezone picker options (v1.0.25, user request 2026-09-04):** the about edit page now receives the full `timezones` array (`DateTimeZone::listIdentifiers()` — the same IANA set the `timezone` validation rule accepts, sorted alphabetically) so the admin form can render a searchable timezone dropdown instead of the free-text input; option labels with the current UTC offset ("Europe/Moscow (UTC+3)") are formatted client-side. `portfolio.yaml` schema change; no REST schema changes.

- **Analytics dashboard props rework + `series`/`rankings` endpoints (v1.0.21, step 11.3.4, ADR-0017):** the `AnalyticsDashboardPageProps` no longer carry the periodic `reports` array — the dashboard now loads the whole-time **blocks** per tab (`overview_blocks`/`blog_blocks`/`projects_blocks` — `{key, value, min?, max?}`, the keys are stable identifiers the frontend maps to i18n labels AND to the fetch parameters; the mapping is documented on the `AnalyticsBlock` schema), the **default chart** (`default_chart` — `page_views` at day/week/month + the cumulative `all`, ADR-0017) and the **default rankings** (`default_rankings` — time-on-page top/bottom 10 with the joined per-page min/max). Two new JSON operations serve the block interactions: `analyticsMetricSeries` (`GET /admin/analytics/series?metric=&span=` — chronological `period_start` points, 90-row cap, `span=all` = the cumulative running total; the optional `dimension` parameter selects one `cta_clicks` target — the CTA multi-chart series, required for `cta_clicks` and rejected for other metrics) and `analyticsMetricRankings` (`GET /admin/analytics/rankings?metric=&variant=&scope=` — top/bottom/liked/disliked 10 lists of the `span='all'` dimension rows; `scope=page|article|project` disambiguates the `views`/`unique_visitors` dimension families, liked/disliked pair with `reactions_likes`/`reactions_dislikes`, rows join the EN titles and the min/max; both answer 422 on unknown/ill-paired parameters). The `analyticsGenerateReports` description now states the full rebuild (`RebuildReportsJob` with `recomputeMetrics = true`). The `generate-reports` path is also stitched into the root spec for the first time (an 11.1 omission). `info.version` bumped to `1.0.21` in `inertia.yaml`.

- **`AnalyticsEvent` page context (v1.0.4 REST, step 11.1, ADR-0017):** the
  tracked events now carry `page_type` (the public page kind — landing,
  blog_index, blog_article, projects_index, project_detail, experience;
  nullable) and `page_entity_id` (the entity id of the entity pages,
  nullable) — the frontend sends the page context with every event, so
  the backend report attribution no longer matches event URLs. The
  ingestion caps: `page_type` ≤ 50 chars, `page_entity_id` integer ≥ 1.
  `info.version` bumped to `1.0.4` in `openapi.yaml`.

- **`analyticsGenerateReports` operation (v1.0.20, step 11.1, ADR-0022):** the
  dashboard "Generate Now" button needs a backend endpoint that bypasses
  the scheduler's period boundary check (ADR-0017) — routes.md documents none,
  so `POST /admin/analytics/generate-reports` is added as a gap-fill:
  it dispatches `AggregateAnalyticsReportsJob` for the current period
  and answers `202` with `{"dispatched": true}` (the job runs async; the
  dashboard polls/reloads). Auth + admin gated like every `/admin/*`
  route. `info.version` bumped to `1.0.20` in `inertia.yaml`.

### Added

- **`ResumeEditPageProps` completion (v1.0.19, step 10.2):** the resume
  settings page now carries the three inclusion-summary counts
  (`included_skills_count`, `included_experience_count`,
  `included_contacts_count` — skills/contacts with
  `include_in_resume = true`, non-trashed experience items with the
  flag; admin-section-ui.md:290) and the previously untyped `layout`
  prop is documented as the `ResumeLayout` schema (template enum +
  the five `ResumeSectionConfig` entries with `visible` + `order`
  0–4). The counts come from query-builder reads in the Resume Infra
  layer (the ADR-0003 cross-feature pattern). `info.version` bumped to
  `1.0.19` in `inertia.yaml`.

- **`AboutEditPageProps.resume_mode` (v1.0.18, step 10.1):** the About
  edit page now carries the current resume generation mode
  (`auto`/`manual`) — the resume summary line's mode label
  (admin-section-components.md:793-794, about.html
  `data-dynamic="resume.mode"`), owned by the Resume feature. The value
  comes from a query-builder read in the Portfolio Infra layer (the ADR-0003
  cross-feature pattern). `info.version` bumped to `1.0.18` in
  `inertia.yaml`.

- **Blog public pages contract completion (v1.0.17 inertia + v1.0.3 REST, step 9.4, ADR-0004):** the public blog surface gains the fields the frontend contracts and the mockup require but the committed schemas lacked: `ArticleCardData.skill_tags` + `ArticleCardData.lead_image_alt` (per-locale map, nullable — the card's `<img>` alt), `ArticleDetailData.skill_tags` (the linked TechSkillTag chips, `{id, name, icon}` — new `SkillTagData` schema, the projects.yaml shape), and `has_projects` on both `BlogIndexPageProps` and `BlogArticlePageProps` (the ADR-0025 nav Projects-link condition — the v1.0.16 experience precedent). The REST `ArticleItem` gains the matching `lead_image_alt` (its `skill_tags` was already documented — a latent 8.2 under-delivery the step now fixes in the mapping). The backend `ArticleCardDto` carries `skillTags`/`leadImageAlt`, the public card selects gain `a.lead_image_alt`, and the list/related-card hydration uses the existing `skillTagsFor()` batch read. `info.version` bumped to `1.0.17` in `inertia.yaml` and `1.0.3` in `openapi.yaml`.

- **`projectSortDirection` query parameter + `projectSort` enum narrowed (v1.0.2, step 9.3 rework):** the projects list sort lost the `complexity` strategy (the "most complex" dropdown option was removed per the 2026-08-16 user decision) — `?sort=` now accepts `date` only — and gained the `?direction=asc|desc` parameter (default `desc`; `asc` = "newest last") on the `GET /projects` JSON variant (`listProjectsJson`). The backend's keyset cursor mirrors the direction (the strict seek and the `id` tiebreaker invert for `asc`). `info.version` bumped to `1.0.2` in `openapi.yaml`.

- **`ExperienceTimelinePageProps.has_projects` (v1.0.16, step 9.2):**
  the public experience timeline page now carries whether at least one
  published, non-trashed project exists — the header nav's Projects-link
  condition (ADR-0025; the committed page schema carried no published-project
  signal, a gap-fill per user decision 2026-08-15). The value comes from
  a query-builder read in `PublicExperienceController` (the ADR-0003
  cross-feature pattern). `info.version` bumped to `1.0.16` in
  `inertia.yaml`.

- **`BlogListPageProps.years` (v1.0.14, step 8.3):** the admin blog
  list now carries the distinct publication years of the published,
  non-trashed articles, newest first — the year filter's dropdown
  options (admin-section-ui.md:390 lists the year filter; the
  committed page schema had no options source, a gap-fill). The
  `years` prop comes from the list query repository's
  `yearsOfPublishedArticles()` (the public index's existing source,
  reused — no new query shape). `info.version` bumped to `1.0.14` in
  `inertia.yaml`.

- **`ArticleTableRowData.lead_image` + `related_count` (v1.0.15, step
  8.3):** the admin blog list row gains the RustFS `lead_image` path
  (the small preview rendered before the title in the Title cell —
  user request 2026-08-13) and the Related column is now the static
  `related_count` integer (the bidirectional `related_articles` row
  count; per-row related management lives on the form page only). The
  former `related` array of `{id, title}` rows is removed from the
  row shape — the edit form keeps its `ArticleEditData.related`. The
  backend now hydrates the count via the list query repository's
  `relatedCountFor()`. `info.version` bumped to `1.0.15` in
  `inertia.yaml`.

### Fixed

- **`analyticsMetricSeries` `span=all` now folds the `dimension` into
  the cumulative series (v1.0.22, step 11.3.4 review fix):** the
  endpoint previously ignored `dimension` at the `all` span — the CTA
  multi-chart's whole-time fetches returned `points: []` because the
  per-target `cta_clicks` rows are all dimension-keyed and the
  cumulative read only the dimension-NULL day rows. The cumulative
  series now filters the day rows to the requested dimension:
  `?metric=cta_clicks&span=all&dimension=github` returns the running
  total of the `github` day rows (the per-target whole-time dynamics
  of every chart). The description texts state the now-supported
  combination. `info.version` bumped to `1.0.22` in `inertia.yaml`.

### Changed

- **`ArticleDetailData.content` → `ArticleDetailData.content_html` +
  `views_count` + nullable `reactions` (v1.0.13, step 8.2):** the
  public article page serves the body rendered server-side by the
  shared content pipeline (safe-mode CommonMark + callouts + syntax
  highlighting with the `data-code-block`/`data-callout-type` markers,
  content-management.md:466-481, ADR-0008) — the raw Markdown is no longer
  exposed. The page additionally carries the pre-increment
  `article_views` counter (content-management.md:217) and the reaction
  state (`{user_reaction, likes, dislikes}`) is now nullable: `null`
  when the `social_reactions` feature flag is disabled (no widget
  rendered, public-section-components.md:1273) or on the signed
  preview (ADR-0004). `info.version` bumped to `1.0.13` in `inertia.yaml`.

### Added

- **`ArticleTableRowData.tags` + `ArticleTableRowData.related` (v1.0.12,
  step 8.1):** the admin blog list row now carries the unified tag
  chips (`{id, name, type: "tag"|"skill"}` — the Tags column renders
  them as non-removable badges, admin-section-components.md:1187-1188)
  and the related-article rows (`{id, title}` — the Related column
  chips plus the inline picker source, admin-section-components.md:
  1189-1194). `info.version` bumped to `1.0.12` in `inertia.yaml`.

- **`BlogFormPageProps.tags` + `BlogFormPageProps.articles` +
  `BlogFormPageProps.preview_url` (v1.0.12, step 8.1):** the form page
  now receives the tag picker options (all article tags), the
  published articles (`{id, slug, title}`) of the Related Articles
  multi-select (ADR-0004 pattern — only published articles can be linked,
  content-management.md:243) and the signed 1-hour preview URL
  (routes.md:155 — `URL::temporarySignedRoute` on the `blog.preview`
  route; null on the create form). `info.version` bumped to `1.0.12`
  in `inertia.yaml`.

- **`ArticleEditData.is_featured` + `ArticleEditData.skill_tags`
  (v1.0.12, step 8.1):** the edit form needs the featured flag (the
  Featured checkbox) and the attached tech skills (the unified tag
  picker's pills — the committed contract carried only the article
  tags). `info.version` bumped to `1.0.12` in `inertia.yaml`.

- **`TagListPageProps.meta` + `TagTableRowData` (v1.0.12, step 8.1):**
  the tag list is server-side paginated (admin-section-ui.md:317) —
  the page props now carry the cursor pagination `meta`; the rows are
  `TagTableRowData` (TagData + `articles_use_count` — the Article
  Count column and the delete-warning count, admin-section-ui.md:316).
  `info.version` bumped to `1.0.12` in `inertia.yaml`.

- **`TagFormPageProps.tag` → `TagEditData` (v1.0.12, step 8.1):** the
  tag form's LocaleTabs need the per-locale names map (`names`) in
  addition to the resolved display name. `info.version` bumped to
  `1.0.12` in `inertia.yaml`.

- **`ProjectTableRowData.preview_image` + `ProjectTableRowData.tech_tags`
  (v1.0.11, step 7.2):** the admin list row now carries the preview
  image path (the Preview column, admin-section-ui.md:332) and the
  resolved tech tags — the Tags column renders them as removable chips
  and the inline "+" picker attaches more (admin-section-ui.md:343);
  the committed contract previously exposed only `tech_tags_count`.
  `info.version` bumped to `1.0.11` in `inertia.yaml`.

- **`ProjectsListPageProps.featured_projects` (v1.0.11, step 7.2):** the
  list page now receives the featured projects of the live view ordered
  by `featured_sort_order` — the separate SortableList section reorders
  them via `POST /admin/projects/reorder-featured` (admin-section-ui.md:
  338). Empty in the trashed view. `info.version` bumped to `1.0.11` in
  `inertia.yaml`.

- **`ProjectFormPageProps.articles` (v1.0.11, step 7.2):** the form page
  now receives the published blog articles (`{id, slug, title}`) — the
  "Tech Writeup Article" select of the Relations section
  (admin-section-ui.md:356) needs option labels; only published articles
  can be linked (content-management.md:159). Empty when none are
  published. `info.version` bumped to `1.0.11` in `inertia.yaml`.

- **`ProjectDetailData.problem` + `ProjectDetailData.solution` (v1.0.10,
  step 7.1):** the public project detail page renders the Problem and
  Solution sections (public-section-ui.md:194-195) — the committed
  contract did not carry them. Both are nullable Markdown strings,
  rendered via the shared content pipeline (content-management.md:131,
  ADR-0008). `info.version` bumped to `1.0.10` in `inertia.yaml`.

- **`ProjectFormPageProps.preview_url` (v1.0.10, step 7.1):** the form
  page now receives the signed 1-hour temporary preview URL (routes.md:
  151 — `URL::temporarySignedRoute` on the `projects.preview` route);
  null on the create form. The preview button of the admin UI opens it
  in a new tab (content-management.md:151). `info.version` bumped to
  `1.0.10` in `inertia.yaml`.

- **`ProjectDetailData.tech_writeup` (v1.0.10, step 7.1):** the public
  project detail page now receives the linked tech-writeup article
  (`{id, slug, title}`) resolved against its CURRENT publication state —
  present only while the article is published, null when no link is set
  or the article is unpublished/trashed (content-management.md:133, the
  link visibility rule was previously unrepresentable in the contract).
  `info.version` bumped to `1.0.10` in `inertia.yaml`.

- **`ProjectEditData` restructured to per-locale maps (v1.0.10, step 7.1):**
  the translatable form fields (`title`, `brief_description`,
  `full_description`, `problem`, `solution`, `preview_image_alt`) are now
  documented as per-locale maps keyed by locale code — the admin form
  edits them under LocaleTabs and the 7.1 controller serves them as
  locale maps (`data-dynamic` keys `project.title.en` etc. in the
  `project-form.html` mockup). `ProjectEditData` no longer reuses
  `ProjectDetailData` (the public shape keeps locale-resolved strings).
  `detail_items` now reference the new `ProjectDetailItemEditData` schema
  with per-locale title/description maps + the reconcile-by-id `id` field
  (ADR-0005). `info.version` bumped to `1.0.10` in `inertia.yaml`.

- **`TimelineItemEditData` per-locale maps (v1.0.9, step 6.2):** the
  translatable form fields (`position`, `company_name`, `company_country`,
  `short_description`) are now documented as per-locale maps keyed by
  locale code — the admin form edits them under LocaleTabs and the 6.1
  controller already served them as locale maps (`data-dynamic` keys
  `item.position.en` etc. in the `experience-form.html` mockup). The
  `achievements[].description` field follows the same shape: a per-locale
  map containing only the locales that have a description (the backend
  persists only non-empty locale values to the jsonb column). `info.version`
  bumped to `1.0.9` in `inertia.yaml`.

- **`TimelineItemTableRowData.include_in_resume` (v1.0.8, step 6.1):** the
  admin experience list rows now carry `include_in_resume` (boolean) — the
  DataTable's "Include in Resume" column per `admin-section-components.md`
  (:1063) and the `experience.html` mockup was previously unrepresentable
  in the committed contract. `info.version` bumped to `1.0.8` in
  `inertia.yaml`.

- **Shared prop `supported_locales` (v1.0.7, step 5.2 rework):** the admin
  header's language selector and every per-locale editing surface
  (LocaleTabs) now receive the ACTIVE locales from the `supported_locales`
  setting via the new shared prop — locales disabled on the Settings page
  are no longer offered for translation anywhere in the admin, and their
  existing translations are preserved (the backend syncs stop reconciling
  inactive locales). `info.version` bumped to `1.0.7` in `inertia.yaml`.

### Changed

- **`LoginPageProps.github_oauth_enabled` → `github_login_available` (v1.0.6, step 4.3, ADR-0013):**
  the login page's GitHub button is now shown only when the `github_oauth`
  feature flag is ON **and** at least one admin account is linked with GitHub
  (`admins.github_id` set) — the OAuth login flow can only fail otherwise.
  The renamed prop carries the combined condition; `info.version` bumped to
  `1.0.6` in `inertia.yaml`.
### Added

- **Landing props `console_greeting` + `has_more` + `feedback_honeypot_name` (v1.0.5, step 4.1):**
  (1) new `console_greeting` object added to `LandingPageProps` (per
  `public-section-components.md:578-590` + ADR-0023 — the data arrives with
  the landing page): `greeting` (localized static text), `name` and
  `position` (locale-resolved about values), `contacts` as
  `{label, value}` pairs; the public layout renders `ConsoleGreeting`
  only when the prop is passed and the `console_greeting` feature flag
  is enabled. (2) new `has_more` boolean — whether more published
  projects exist beyond the featured ones on the page, controlling the
  "View all projects" link (`public-section-components.md:981-985`,
  `content-management.md:116-120`). (3) new `feedback_honeypot_name`
  (nullable string) — the session-derived randomized honeypot field
  name embedded in the page HTML per `authentication.md:345-351`
  (null when no session is active). `info.version` bumped to `1.0.5`
  in `inertia.yaml` (openapi.yaml unaffected). Note: `experience_items`
  (TimelineItemData[]) remains documented but is not provided by 4.1 —
  the landing layout (public-section-ui.md:56-101) defines no experience
  block; the prop is populated or removed by a later step.

- **`recovery_codes_remaining` profile prop (v1.0.4, step 3.6):** added to
  `ProfilePageProps.admin` — count of unused recovery codes (0 when TOTP is
  disabled), rendered by the `TOTPSetup` component
  (`admin-section-components.md:1477-1489`). Optional property; required-set
  unchanged. `info.version` bumped to `1.0.4` in `inertia.yaml`
  (openapi.yaml unaffected).

- **`SeoProps` shared schema (v1.0.3, step 3.5):** new `SeoProps` schema in
  `inertia/shared.yaml` (per `seo.md:18-31`, field names snake_case per the
  Inertia convention) and a `seo` prop added to the six public page schemas:
  `LandingPageProps`, `BlogIndexPageProps`, `BlogArticlePageProps`,
  `ProjectsIndexPageProps`, `ProjectDetailPageProps`, `ExperienceTimelinePageProps`.
  Required set: `title` + `description` (localized server-side). Optional:
  `og_title`, `og_description`, `og_image` (falls back to
  `/images/og-default.png`), `og_image_width` (1200) / `og_image_height` (630),
  `og_url`, `og_type` (website|article), `canonical_url`, `robots`, and
  `json_ld` (server-localized JSON-LD blocks rendered with the CSP nonce by the
  Blade layout and replaced client-side by `useSeoUpdater`). `info.version`
  bumped to `1.0.3` in `inertia.yaml` (openapi.yaml unaffected). Existing
  documented props are unchanged.

- **Inertia shared props (v1.0.2):** `InertiaSharedProps` documents the
  `request_id` UUID prop (per `error-handling.md:266-273`); `AdminUser`
  documents `name` and `is_oauth_primary` (per ADR-0004/ADR-0013). Both additions
  are optional properties — the required-set is unchanged. `info.version`
  bumped to `1.0.2` in `inertia.yaml` (openapi.yaml unaffected).

### Changed

- **Docs-only completeness pass (v1.0.1):** `info.contact` added to both root
  specs; `info.version` bumped to `1.0.1`. `GET /api/tags/search` and
  `GET /api/blog-tags/search` now document a `429` (rate limit) response (no
  schema changes — reuses `ErrorResponse`). Inertia page operations gained
  `description` fields and admin pages document a `419` (session/CSRF expiry)
  response via `InertiaErrorProps`; the inertia root now defines `servers`
  (placeholder), global `tags`, and the `cookieAuth` security scheme inline.
  The `cookieAuth` scheme moved from `components/security.yaml` into
  `openapi.yaml` (stitched `securitySchemes` maps are not resolvable by
  Spectral).
- **Dual-response filter parameters:** `GET /blog` now documents `article_tags`,
  `skill_tags`, and `year` query parameters; `GET /projects` documents `tags`
  (AND/intersection semantics). The obsolete `tag` (`tagFilter`) parameter was
  removed from `components/parameters.yaml`.
- **Inertia page schemas restructured:** all page schemas now extend the
  `InertiaPage` wrapper (`{ component, props, url?, version? }`) with shared
  props nested inside `props`, matching the Inertia protocol payload shape.
- **Component namespaces corrected:** every Inertia component uses
  `{Feature}/Public/Pages/...` or `{Feature}/Admin/Pages/...` (no `UI` namespace).
- **Create/edit form pages merged** into single form components per feature:
  `BlogFormPage`, `ProjectFormPage`, `ExperienceFormPage` (matching `routes.md`).
- **Preview routes moved** to `/admin/preview/blog/{article}` and
  `/admin/preview/projects/{project}` (signed URLs), rendering the public pages.
- **Analytics report types** enum corrected to `[overall, blog, projects, feedback]`;
  **backup status** enum extended with `processing`.
- **Field renames (snake_case):** `featuredProjects` → `featured_projects`,
  `experienceItems` → `experience_items`, `skillTags` → `skill_tags`,
  `hasMore`/`nextCursor` → `has_more`/`next_cursor`, `detailItems` → `detail_items`,
  `githubOAuthEnabled` → `github_oauth_enabled`, `userReaction` → `user_reaction`,
  `encryptionKeyPrompt` → `encryption_key_prompt`.
- **Schema corrections vs. the database spec:** removed unbacked fields
  (`meta_description`, `AboutData.content`, `ContactData.type`); added
  `AboutData.name` + `relocation_readiness`; `ProjectDetailData.content` →
  `full_description`; `tech_writeup` → `tech_writeup_article_id` (integer);
  achievements `project_url` → `project_link`; added
  `sort_order`/`include_in_resume` to `TimelineItemEditData` and
  `skills[].include_in_resume` to `SkillGroupEditData`.
- **Auth pages:** removed the standalone `GET /admin/profile/totp-enable` page
  (TOTP enrollment lives on the profile page); added
  `GET /admin/profile/github-link/totp` (GitHub link TOTP confirmation).
- **New pages documented:** `ResumeEditPage` (`inertia/resume.yaml`),
  `SkillsListPage` (`inertia/techskills.yaml`), `FeedbackDetailPage`,
  `TagFormPage` (create/edit tag pages).
- **Feature flags endpoint added:** `PATCH /admin/settings/feature-flags`
  in `inertia/settings.yaml`.
- **Inertia error responses** are now proper Response Objects
  (description + content) referencing `InertiaErrorProps`; error component is
  `Shared/CrossSurface/Pages/ErrorPage`.

### Added

- `docs/openapi/inertia/techskills.yaml`, `docs/openapi/inertia/resume.yaml`.
- This changelog.

### Removed

- `components/parameters.yaml` `tagFilter` parameter (replaced by
  `article_tags`/`skill_tags`/`tags`).
- Inertia `PreviewPage`/`ProjectPreviewPage` page schemas and the
  `/admin/{feature}/{id}/preview` paths (replaced by signed-URL preview paths).
