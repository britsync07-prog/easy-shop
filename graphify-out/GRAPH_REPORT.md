# Graph Report - Easy-Shop  (2026-12-06)

## Corpus Check
- 352 files · ~2,270,178 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 340 file(s) not represented in the graph (top: .pak 223, .hyb 52, .css 29)

## Summary
- 1904 nodes · 4155 edges · 138 communities (110 shown, 28 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 97 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3bc8bb73`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- topbar.tsx
- backend_dist_shared_db
- app.ts
- services/auth.ts
- inventory-workspace.tsx
- Onboarding API
- types/commerce.ts
- Button
- auth/auth.ts
- onboarding.service.ts
- meta.service.ts
- inbox-workspace.tsx
- component-gallery.tsx
- storefront-experience.tsx
- customers.service.ts
- customer-workspace.tsx
- website-editor.tsx
- ComponentGallery
- zod
- image-matcher-lab.tsx
- ai-replies.service.ts
- production-readiness/README.md
- @playwright/test
- delivery.routes.ts
- models.ts
- onboarding-experience.tsx
- scripts
- compilerOptions
- display.tsx
- marketing-workspace.tsx
- 11-traceability-matrix.md
- storefront-themes.ts
- connectDb
- Per-module frontend acceptance and exclusions
- package.json
- sectors/README.md
- inventory.service.ts
- marketing.routes.ts
- OnboardingExperience
- adapters/commerce.ts
- billing.routes.ts
- analytics-workspace.tsx
- ai-primitives.tsx
- lucide-react
- ai-studio-workspace.tsx
- compilerOptions
- rememberedShop
- seed-demo-account.mjs
- dependencies
- devDependencies
- ads-workspace.tsx
- Executive production roadmap
- payments.routes.ts
- apiRequest
- rememberedShop
- dependencies
- check-api-docs.mjs
- Design system foundation
- Product map and frontend contract
- scripts
- Easy Shop social-commerce platform
- product-errors.ts
- Combined phase — 3 October 2026
- Foundation elevation review
- Meta Platform Integration API
- Inventory and motion phase
- inventory-import.ts
- app/layout.tsx
- Target architecture
- Migration verification — 2026-10-02
- proxy.ts
- Store Design verification
- Backend: Fastify + TypeScript + MongoDB
- product-scenes.tsx
- MEIPreload/manifest.json
- DeliveryWorkspace
- next
- Phase 1 — Public website
- ref_node_fs
- Health API
- API Docs Rule
- End-to-end product flows
- Handoff audit — in progress
- Three-area UI report
- Verification and handoff
- Easy Shop public redesign and Phase 2 auth UI
- System API
- MongoDB persistence migration
- commerce/[...path]/route.ts
- Domain lifecycle and invariants
- Integration contracts
- UX and content specification
- AGENTS.md
- ads.md
- ai-studio.md
- analytics.md
- auth.md
- billing.md
- commands.md
- dashboard.md
- delivery.md
- inventory.md
- marketing.md
- payments.md
- security.md
- team.md
- architecture.md
- atlas-verification.md
- environment-audit.md
- test-environment.md
- settings-reviews-update.md
- storefront-browse-update.md
- postcss.config.mjs
- Test, quality, and release plan
- Operations and observability
- Sector delivery backlog
- IwaKeyDistribution/manifest.json
- 00 — Platform core
- 02 — Storefront and buyer checkout
- lib/storefront-url.ts
- 03 — Inventory
- commerce-ui.ts
- 04 — AI inbox
- 05 — Comment automation and lead capture
- 06 — Social order confirmation
- 08 — Courier and delivery
- 10 — CRM and marketing
- 11 — Meta catalog, CAPI, and ads
- 12 — AI creative
- 13 — AI command center
- 14 — Analytics
- devDependencies
- PrivacySandboxAttestationsPreloaded/manifest.json
- hyphen-data/manifest.json

## God Nodes (most connected - your core abstractions)
1. `react` - 69 edges
2. `Button()` - 67 edges
3. `connectDb()` - 56 edges
4. `collections()` - 49 edges
5. `lucide-react` - 47 edges
6. `ComponentGallery()` - 45 edges
7. `next` - 39 edges
8. `rememberedShop()` - 35 edges
9. `buildApp()` - 34 edges
10. `apiRequest()` - 34 edges

## Surprising Connections (you probably didn't know these)
- `Authentication boundary` --references--> `AuthService`  [INFERRED]
  docs/public-redesign-auth.md → types/auth.ts
- `API and data` --references--> `customers()`  [INFERRED]
  docs/customer-motion-phase.md → backend/src/modules/customers/customers.service.ts
- `AdsWorkspace()` --indirect_call--> `rememberedShop()`  [INFERRED]
  components/ads/ads-workspace.tsx → adapters/commerce.ts
- `AiStudioWorkspace()` --indirect_call--> `rememberedShop()`  [INFERRED]
  components/ai/ai-studio-workspace.tsx → adapters/commerce.ts
- `AnalyticsWorkspace()` --indirect_call--> `rememberedShop()`  [INFERRED]
  components/analytics/analytics-workspace.tsx → adapters/commerce.ts

## Import Cycles
- 2-file cycle: `backend/src/modules/ai-replies/ai-provider.ts -> backend/src/modules/ai-replies/openai-provider.ts -> backend/src/modules/ai-replies/ai-provider.ts`

## Communities (138 total, 28 thin omitted)

### Community 0 - "topbar.tsx"
Cohesion: 0.20
Nodes (13): rememberedShopName(), AppShell(), Topbar(), signOut(), Sidebar(), Message, Avatar(), Drawer() (+5 more)

### Community 1 - "backend_dist_shared_db"
Cohesion: 0.06
Nodes (17): errors, metaEnabled, cookie(), report, call(), bagSvg, dressSvg, screenshotScore (+9 more)

### Community 2 - "app.ts"
Cohesion: 0.07
Nodes (39): @types/node, typescript, name, private, type, version, buildApp(), registerAdsRoutes() (+31 more)

### Community 3 - "services/auth.ts"
Cohesion: 0.07
Nodes (27): LoginPage(), metadata, metadata, OnboardingPage(), metadata, RegisterPage(), Layout(), AuthExperience() (+19 more)

### Community 4 - "inventory-workspace.tsx"
Cohesion: 0.08
Nodes (37): formatMoney(), blankProduct(), blankVariant(), editProduct(), stockPreview(), metadata, Page(), AnimatedValue() (+29 more)

### Community 5 - "Onboarding API"
Cohesion: 0.05
Nodes (40): `GET /:shopId`, `GET /templates`, Onboarding API, `PATCH /:shopId/ai-mode`, `PATCH /:shopId/shop`, Persistence failure, `POST /:shopId/channels/meta/skip`, `POST /:shopId/launch` (+32 more)

### Community 6 - "types/commerce.ts"
Cohesion: 0.11
Nodes (21): storefrontService, AiMode, aiModes, AuditEvent, ChannelConnection, FirstProduct, languages, OnboardingData (+13 more)

### Community 7 - "Button"
Cohesion: 0.07
Nodes (26): rememberShop(), metadata, Page(), BillingPanel(), checkout(), portal(), MetaConnectionPanel(), connect() (+18 more)

### Community 8 - "auth/auth.ts"
Cohesion: 0.08
Nodes (35): actorContext, canAccess(), derive(), digest(), fastify, FastifyRequest, hashPassword(), installAuth() (+27 more)

### Community 9 - "onboarding.service.ts"
Cohesion: 0.08
Nodes (39): handleError(), parse(), registerOnboardingRoutes(), audit(), launchChecklist(), normalizeSubdomain(), now(), OnboardingError (+31 more)

### Community 10 - "meta.service.ts"
Cohesion: 0.07
Nodes (30): AiReplyError, ConversationDocument, ImageProductMatch, matchImageToProduct(), MessageDocument, CommentRule, DataDeletionResponse, DeletionRequest (+22 more)

### Community 11 - "inbox-workspace.tsx"
Cohesion: 0.13
Nodes (27): aiStatusLabels, aiStatusTone(), channelLabels, draftStatusLabels, formatMessageTime(), formatTimeAgo(), metadata, Page() (+19 more)

### Community 12 - "component-gallery.tsx"
Cohesion: 0.13
Nodes (19): Template(), DataTable(), TableColumn, PageTransition(), IconButton(), layouts, sampleOrders, sections (+11 more)

### Community 13 - "storefront-experience.tsx"
Cohesion: 0.13
Nodes (12): productPath(), StorePage(), ProductPage(), StorefrontCollections(), StorefrontCatalog(), StorefrontChat(), CartItem, ProductVisual() (+4 more)

### Community 14 - "customers.service.ts"
Cohesion: 0.09
Nodes (26): Customer Management API, append(), conflict(), Customer, CustomerError, CustomerEvent, customers(), customerService (+18 more)

### Community 15 - "customer-workspace.tsx"
Cohesion: 0.14
Nodes (22): blankCustomer(), customerDate(), customerDraft(), eventLabels, initials(), languageLabels, metadata, Page() (+14 more)

### Community 16 - "website-editor.tsx"
Cohesion: 0.10
Nodes (29): metadata, Page(), draft(), ProductContact(), subscribe(), BrandImage(), StorefrontDetails(), StorefrontHero() (+21 more)

### Community 17 - "ComponentGallery"
Cohesion: 0.18
Nodes (15): metadata, Page(), AIActionReview(), HumanHandoff(), CommerceFact(), ConnectionStatus(), OperationalNotice(), anchor() (+7 more)

### Community 18 - "zod"
Cohesion: 0.16
Nodes (15): inventoryService, AdjustmentInput, adjustmentSchema, createSchema, image, listSchema, money, paramsSchema (+7 more)

### Community 19 - "image-matcher-lab.tsx"
Cohesion: 0.13
Nodes (21): ImageMatcherSandboxPage(), metadata, catalogVectorsFor(), ChatMessage, demos, formatPrice(), ImageMatcherLab(), addProduct() (+13 more)

### Community 20 - "ai-replies.service.ts"
Cohesion: 0.06
Nodes (46): AI Reply Automation & Inbox API, Current handoff corrections (supersedes legacy contract descriptions above), AiContextCustomer, AiContextInput, AiContextProduct, AiReplyOutput, AiReplyProvider, GroundedRuleAiProvider (+38 more)

### Community 21 - "production-readiness/README.md"
Cohesion: 0.13
Nodes (12): Commerce and financial controls, Data protection, Identity and authorization, Security, privacy, and compliance requirements, Security verification gates, Social, marketing, and AI controls, Verified remediation register, Current decision (+4 more)

### Community 22 - "@playwright/test"
Cohesion: 0.12
Nodes (6): @axe-core/playwright, @playwright/test, routes, product, shop, widths

### Community 23 - "delivery.routes.ts"
Cohesion: 0.12
Nodes (23): queuePurchaseCapiEvent(), sha256(), accountSchema, bookingSchema, canTransitionShipment(), CourierAccount, eventSchema, header() (+15 more)

### Community 24 - "models.ts"
Cohesion: 0.12
Nodes (23): input, params, Tracking, CapiEvent, dispatchPendingCapiEvents(), installCapiDispatcher(), Tracking, resolveTemplateId() (+15 more)

### Community 25 - "onboarding-experience.tsx"
Cohesion: 0.22
Nodes (11): initial, steps, COUNTRIES, CountryData, CURRENCIES, CurrencyData, findCountry(), getCountryDefaults() (+3 more)

### Community 26 - "scripts"
Cohesion: 0.09
Nodes (22): scripts, build, check, check:api-docs, db:indexes, dev, images:reindex, preflight:production (+14 more)

### Community 27 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 28 - "display.tsx"
Cohesion: 0.17
Nodes (14): ErrorPage(), Loading(), ModuleShell(), PageDescription(), PageHeader(), PageTitle(), PageVariant, Badge() (+6 more)

### Community 29 - "marketing-workspace.tsx"
Cohesion: 0.16
Nodes (13): metadata, Page(), empty, failure(), MarketingWorkspace(), run(), Campaign, CommentRule (+5 more)

### Community 30 - "11-traceability-matrix.md"
Cohesion: 0.17
Nodes (9): Product requirement traceability, 01 — Signup and store onboarding, Acceptance, Build requirements, User outcome, 07 — Orders operations, Acceptance, Build requirements (+1 more)

### Community 31 - "storefront-themes.ts"
Cohesion: 0.17
Nodes (11): ModuleSlug, navigation, releaseNavigation, storefrontThemeIds, samples, defaultDesign, emptyStorefrontContent, StorefrontContent (+3 more)

### Community 32 - "connectDb"
Cohesion: 0.11
Nodes (22): registerStorefrontEditorRoutes(), checkout, Coupon, digest(), discountFor(), line, Order, phone (+14 more)

### Community 33 - "Per-module frontend acceptance and exclusions"
Cohesion: 0.12
Nodes (17): 00-Platform-Overview-Roadmap, 01-Onboarding-Store-Setup, 02-Website-Builder-Themes-Storefront, 03-Products-Inventory-Management, 04-AI-Inbox-Messenger-Instagram, 05-Comment-Automation-Lead-Capture, 06-AI-Order-Confirmation-Checkout-Forms, 07-Orders-Management-Dashboard (+9 more)

### Community 34 - "package.json"
Cohesion: 0.12
Nodes (15): @types/node, typescript, name, private, version, clsx, eslint, eslint-config-next (+7 more)

### Community 35 - "sectors/README.md"
Cohesion: 0.17
Nodes (9): 09 — Payments and COD, Acceptance, Build requirements, User outcome, 15 — Teams, security, and billing, Acceptance, Build requirements, User outcome (+1 more)

### Community 36 - "inventory.service.ts"
Cohesion: 0.12
Nodes (25): appendAuditEvent(), Draft, input, outputSchema, params, registerAiStudioRoutes(), resultSchema, currentActor() (+17 more)

### Community 37 - "marketing.routes.ts"
Cohesion: 0.14
Nodes (15): Campaign, campaignInput, code, CommentRule, Coupon, couponInput, couponParams, CustomerLead (+7 more)

### Community 38 - "OnboardingExperience"
Cohesion: 0.20
Nodes (16): OnboardingExperience(), accept(), addressPreview(), applyCountryChange(), change(), checkAddress(), field(), handleCountrySelect() (+8 more)

### Community 39 - "adapters/commerce.ts"
Cohesion: 0.39
Nodes (7): GuestCartItem, memory, parse(), read(), reconcile(), subscribe(), useGuestCart()

### Community 40 - "billing.routes.ts"
Cohesion: 0.11
Nodes (23): dateFloor(), lastEventAt(), Order, params, query, registerAnalyticsRoutes(), Shipment, catalog (+15 more)

### Community 41 - "analytics-workspace.tsx"
Cohesion: 0.24
Nodes (9): metadata, Page(), AnalyticsWorkspace(), compact, day(), endOfDay(), startOfDay(), Analytics (+1 more)

### Community 42 - "ai-primitives.tsx"
Cohesion: 0.27
Nodes (13): confidenceRationale(), draftStatusTone(), AIAccent(), AIConfidence(), AIContent(), AILabel(), AIPresentationState, AISource() (+5 more)

### Community 43 - "lucide-react"
Cohesion: 0.16
Nodes (23): StockSignal(), ClosingScene(), ConnectedHero(), ConnectedStory(), ShopEnvironment(), stages, InventoryMotionScene(), useScene() (+15 more)

### Community 44 - "ai-studio-workspace.tsx"
Cohesion: 0.26
Nodes (8): metadata, Page(), AiStudioWorkspace(), submit(), message(), copyMessage(), AiStudioDraft, aiStudioService

### Community 45 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, outDir, rootDir, skipLibCheck (+4 more)

### Community 46 - "rememberedShop"
Cohesion: 0.29
Nodes (6): metadata, Page(), PaymentsWorkspace(), Payment, PaymentDashboard, paymentsService

### Community 47 - "seed-demo-account.mjs"
Cohesion: 0.16
Nodes (7): client, derive(), __dirname, envPath, hashPassword(), seed(), loadEnvFile()

### Community 48 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, fastify, @fastify/cors, @fastify/helmet, @fastify/rate-limit, @fastify/swagger, @fastify/swagger-ui, mongodb (+3 more)

### Community 49 - "devDependencies"
Cohesion: 0.17
Nodes (12): devDependencies, @axe-core/playwright, eslint, eslint-config-next, @playwright/test, prettier, tailwindcss, @tailwindcss/postcss (+4 more)

### Community 50 - "ads-workspace.tsx"
Cohesion: 0.25
Nodes (6): metadata, Page(), AdsWorkspace(), testEvent(), AdsDashboard, adsService

### Community 51 - "Executive production roadmap"
Cohesion: 0.20
Nodes (9): Delivery sequence, Executive production roadmap, Outcome, Phase 0 — stabilize, Phase 1 — platform foundation, Phase 2 — seller activation, Phase 3 — commerce core, Phase 4–6 — channel and operations build-out (+1 more)

### Community 52 - "payments.routes.ts"
Cohesion: 0.14
Nodes (15): canTransition(), methods, money, OrderRecord, Payment, paymentInput, paymentParams, PaymentStatus (+7 more)

### Community 53 - "apiRequest"
Cohesion: 0.13
Nodes (16): labels, next, Order, OrderList(), update(), SellerOrders(), SecurityPanel(), revoke() (+8 more)

### Community 54 - "rememberedShop"
Cohesion: 0.09
Nodes (26): draftKey, rememberedShop(), subscribeShop(), Dashboard(), metadata, metadata, Page(), CommandDialog() (+18 more)

### Community 55 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, clsx, framer-motion, geist, lucide-react, next, radix-ui, react (+2 more)

### Community 56 - "check-api-docs.mjs"
Cohesion: 0.22
Nodes (8): docsDir, incomplete, missing, modulesDir, requiredSections, root, routeFiles, walk()

### Community 57 - "Design system foundation"
Cohesion: 0.22
Nodes (8): Components, Design system foundation, Direction, Elevation pass, Future patterns, Responsive rules, State contracts, Tokens

### Community 58 - "Product map and frontend contract"
Cohesion: 0.22
Nodes (9): AI state contract, Conflicts and open boundaries, Dependencies, Priority and route map, Product map and frontend contract, Responsive and language contract, Scope decisions, Shared patterns (+1 more)

### Community 59 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, format, format:check, lint, start, test:e2e (+1 more)

### Community 60 - "Easy Shop social-commerce platform"
Cohesion: 0.22
Nodes (8): Current handoff verification, Current phase and next step, Design system, Easy Shop social-commerce platform, Production launch, Run locally, Scope and demonstration behavior, Structure

### Community 61 - "product-errors.ts"
Cohesion: 0.27
Nodes (8): save(), humanizeProductError(), mapBackendIssuesToErrors(), PRODUCT_SECTIONS, ProductFieldError, ProductValidationResult, sanitizePath(), validateProductDraft()

### Community 62 - "Combined phase — 3 October 2026"
Cohesion: 0.25
Nodes (8): API status, Combined phase — 3 October 2026, Image provenance, Implementation map, Remaining backend gaps, Run, Verification, Visual changes

### Community 63 - "Foundation elevation review"
Cohesion: 0.25
Nodes (7): Boundaries and remaining weaknesses, Changes, Design review, Foundation elevation review, Motion, Responsive contract, Verification and visual handoff

### Community 64 - "Meta Platform Integration API"
Cohesion: 0.29
Nodes (6): `GET /api/meta/pages/callback`, `GET /api/meta/webhook`, Meta Platform Integration API, `POST /api/meta/data-deletion`, `POST /api/meta/deauthorize`, `POST /api/meta/webhook`

### Community 65 - "Inventory and motion phase"
Cohesion: 0.20
Nodes (7): Backend/API, Boundaries and dependencies, Inventory and motion phase, Inventory experience, Key files and commands, Motion design, Verification and review artifacts

### Community 66 - "inventory-import.ts"
Cohesion: 0.29
Nodes (4): ImportRowIssue, ImportStage, inventoryImportAvailability, InventoryImportService

### Community 68 - "Target architecture"
Cohesion: 0.25
Nodes (7): Core modules and ownership, Design principles, Logical components, Minimum data infrastructure, Multi-tenancy contract, Required boundaries, Target architecture

### Community 69 - "Migration verification — 2026-10-02"
Cohesion: 0.33
Nodes (5): Atlas verification — successful retry, Completed, Evidence, Migration verification — 2026-10-02, Remaining upstream limitations

### Community 70 - "proxy.ts"
Cohesion: 0.53
Nodes (5): config, hostname(), proxy(), reservedHosts, shopSubdomain()

### Community 71 - "Store Design verification"
Cohesion: 0.33
Nodes (5): Delivered, Limits and remaining test maintenance, Passing checks, Repeating the checks, Store Design verification

### Community 72 - "Backend: Fastify + TypeScript + MongoDB"
Cohesion: 0.40
Nodes (4): Backend: Fastify + TypeScript + MongoDB, Development, Provider boundaries, Tests

### Community 73 - "product-scenes.tsx"
Cohesion: 0.13
Nodes (18): Home(), metadata, CommerceLaunch(), ConnectedWorkflow(), flow, context, CustomerScene(), InventoryScene() (+10 more)

### Community 74 - "MEIPreload/manifest.json"
Cohesion: 0.29
Nodes (6): description, icons, manifest_version, name, update_url, version

### Community 75 - "DeliveryWorkspace"
Cohesion: 0.40
Nodes (5): metadata, Page(), DeliveryWorkspace(), rotateWebhookSecret(), saveAccount()

### Community 76 - "next"
Cohesion: 0.11
Nodes (8): GET, POST, metadata, Page(), commerceUi, config, next, PublicProduct

### Community 77 - "Phase 1 — Public website"
Cohesion: 0.29
Nodes (5): Current phase status, Delivered, Final quality gate, Phase 1 — Public website, Review files

### Community 78 - "ref_node_fs"
Cohesion: 0.10
Nodes (11): sharp, results, observations, video, observations, video, observations, video (+3 more)

### Community 79 - "Health API"
Cohesion: 0.50
Nodes (3): `GET /api/v1/health`, GET /api/v1/health/ready, Health API

### Community 80 - "API Docs Rule"
Cohesion: 0.50
Nodes (3): API Docs Rule, Check, Required Per API

### Community 81 - "End-to-end product flows"
Cohesion: 0.29
Nodes (6): 1. Seller signup to launched store, 2. Buyer checkout to delivery and payment, 3. Social comment or message to order, 4. Operator exception flow, 5. Team and billing flow, End-to-end product flows

### Community 82 - "Handoff audit — in progress"
Cohesion: 0.50
Nodes (3): Completion gate, Confirmed findings before implementation, Handoff audit — in progress

### Community 83 - "Three-area UI report"
Cohesion: 0.50
Nodes (3): Main files, Reproduce, Three-area UI report

### Community 84 - "Verification and handoff"
Cohesion: 0.50
Nodes (3): Original foundation validation, Verification and handoff, Visual elevation — final validation

### Community 86 - "Easy Shop public redesign and Phase 2 auth UI"
Cohesion: 0.25
Nodes (8): Authentication boundary, Easy Shop public redesign and Phase 2 auth UI, Main files, Motion and responsiveness, Next step, Public experience, Scope and status, Verified in this revision

### Community 89 - "commerce/[...path]/route.ts"
Cohesion: 0.33
Nodes (6): DELETE, forward(), GET, PATCH, permitted(), POST

### Community 90 - "Domain lifecycle and invariants"
Cohesion: 0.29
Nodes (6): Conversation and consent, Domain lifecycle and invariants, Inventory state machine, Order state machine, Payment and settlement state machine, Shipment state machine

### Community 91 - "Integration contracts"
Cohesion: 0.29
Nodes (6): Courier adapters, Email, CAPI, catalog, AI, billing, Integration contracts, Meta: Facebook and Instagram, Payment and COD, Universal provider adapter

### Community 92 - "UX and content specification"
Cohesion: 0.29
Nodes (6): Accessibility and localization, Inbox and social UX, Onboarding experience, Operational UI rules, Product standard, UX and content specification

### Community 115 - "Test, quality, and release plan"
Cohesion: 0.29
Nodes (6): Mandatory E2E journeys, Release gates, Required environments, Rollback, Test layers, Test, quality, and release plan

### Community 116 - "Operations and observability"
Cohesion: 0.29
Nodes (6): Alerts and ownership, Business and technical dashboards, Operations and observability, Resilience, Support operations, Telemetry baseline

### Community 117 - "Sector delivery backlog"
Cohesion: 0.29
Nodes (6): Definition of done for every backlog item, P0 work packages, P1 work packages, P2 work packages, Priority model, Sector delivery backlog

### Community 118 - "IwaKeyDistribution/manifest.json"
Cohesion: 0.40
Nodes (4): is_preloaded, manifest_version, name, version

### Community 119 - "00 — Platform core"
Cohesion: 0.40
Nodes (4): 00 — Platform core, Acceptance, Build requirements, User outcome

### Community 120 - "02 — Storefront and buyer checkout"
Cohesion: 0.40
Nodes (4): 02 — Storefront and buyer checkout, Acceptance, Build requirements, User outcome

### Community 121 - "lib/storefront-url.ts"
Cohesion: 0.60
Nodes (4): encodedSubdomain(), rootDomain(), storefrontDisplayUrl(), StorefrontUrlOptions

### Community 122 - "03 — Inventory"
Cohesion: 0.40
Nodes (4): 03 — Inventory, Acceptance, Build requirements, User outcome

### Community 123 - "commerce-ui.ts"
Cohesion: 0.50
Nodes (3): failures, report, themes

### Community 126 - "04 — AI inbox"
Cohesion: 0.40
Nodes (4): 04 — AI inbox, Acceptance, Build requirements, User outcome

### Community 127 - "05 — Comment automation and lead capture"
Cohesion: 0.40
Nodes (4): 05 — Comment automation and lead capture, Acceptance, Build requirements, User outcome

### Community 128 - "06 — Social order confirmation"
Cohesion: 0.40
Nodes (4): 06 — Social order confirmation, Acceptance, Build requirements, User outcome

### Community 129 - "08 — Courier and delivery"
Cohesion: 0.40
Nodes (4): 08 — Courier and delivery, Acceptance, Build requirements, User outcome

### Community 130 - "10 — CRM and marketing"
Cohesion: 0.40
Nodes (4): 10 — CRM and marketing, Acceptance, Build requirements, User outcome

### Community 131 - "11 — Meta catalog, CAPI, and ads"
Cohesion: 0.40
Nodes (4): 11 — Meta catalog, CAPI, and ads, Acceptance, Build requirements, User outcome

### Community 132 - "12 — AI creative"
Cohesion: 0.40
Nodes (4): 12 — AI creative, Acceptance, Build requirements, User outcome

### Community 133 - "13 — AI command center"
Cohesion: 0.40
Nodes (4): 13 — AI command center, Acceptance, Build requirements, User outcome

### Community 134 - "14 — Analytics"
Cohesion: 0.40
Nodes (4): 14 — Analytics, Acceptance, Build requirements, User outcome

### Community 135 - "devDependencies"
Cohesion: 0.50
Nodes (4): devDependencies, mongodb-memory-server, @types/node, typescript

### Community 137 - "PrivacySandboxAttestationsPreloaded/manifest.json"
Cohesion: 0.40
Nodes (4): manifest_version, name, pre_installed, version

### Community 139 - "hyphen-data/manifest.json"
Cohesion: 0.50
Nodes (3): manifest_version, name, version

## Knowledge Gaps
- **11 isolated node(s):** `pino`, `@types/node`, `typescript`, `react-dom`, `@tailwindcss/postcss` (+6 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 868 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PaymentsWorkspace()` connect `rememberedShop` to `models.ts`, `rememberedShop`, `customer-workspace.tsx`?**
  _High betweenness centrality (0.169) - this node is a cross-community bridge._
- **What connects `pino`, `@types/node`, `typescript` to the rest of the system?**
  _11 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `backend_dist_shared_db` be split into smaller, more focused modules?**
  _Cohesion score 0.06223358908780904 - nodes in this community are weakly interconnected._
- **Why does `amount()` connect `models.ts` to `connectDb`, `inventory.service.ts`, `onboarding.service.ts`, `meta.service.ts`, `ai-replies.service.ts`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Should `app.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06802721088435375 - nodes in this community are weakly interconnected._
- **Why does `submit()` connect `models.ts` to `rememberedShop`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Should `services/auth.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06693877551020408 - nodes in this community are weakly interconnected._