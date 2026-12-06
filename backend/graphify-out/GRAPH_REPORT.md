# Graph Report - backend  (2026-12-02)

## Corpus Check
- 103 files · ~59,177 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 3, .example 1)

## Summary
- 695 nodes · 1443 edges · 54 communities (34 shown, 20 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 48 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2711ae0c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ref_node_crypto
- collections
- marketing.routes.ts
- auth.ts
- Onboarding API
- inventory.service.ts
- app.ts
- zod
- delivery.routes.ts
- onboarding.routes.ts
- connectDb
- ai-replies.service.ts
- scripts
- meta.service.ts
- db.ts
- openai-provider.ts
- messaging.routes.ts
- billing.routes.ts
- package.json
- payments.routes.ts
- compilerOptions
- ai-replies.routes.ts
- dependencies
- matchImageToProduct
- image-vectors.test.mjs
- Meta Platform Integration API
- analytics.routes.ts
- commands.routes.ts
- Migration verification — 2026-10-02
- Backend: Fastify + TypeScript + MongoDB
- system.routes.ts
- Health API
- API Docs Rule
- devDependencies
- System API
- MongoDB persistence migration
- mongodb-memory-server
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

## God Nodes (most connected - your core abstractions)
1. `connectDb()` - 56 edges
2. `collections()` - 49 edges
3. `buildApp()` - 34 edges
4. `zod` - 29 edges
5. `fastify` - 28 edges
6. `transaction()` - 28 edges
7. `scripts` - 21 edges
8. `config` - 19 edges
9. `mongodb` - 15 edges
10. `registerAuthRoutes()` - 14 edges

## Surprising Connections (you probably didn't know these)
- ``GET /api/v1/orders/:shopId`` --references--> `fingerprint()`  [INFERRED]
  docs/api/orders.md → src/modules/inventory/inventory.service.ts
- `AI Reply Automation & Inbox API` --references--> `conversations()`  [INFERRED]
  docs/api/ai-replies.md → src/modules/ai-replies/ai-replies.service.ts
- `AI Reply Automation & Inbox API` --references--> `messages()`  [INFERRED]
  docs/api/ai-replies.md → src/modules/ai-replies/ai-replies.service.ts
- `Customer Management API` --references--> `customers()`  [INFERRED]
  docs/api/customers.md → src/modules/customers/customers.service.ts
- `call()` --indirect_call--> `cookie()`  [INFERRED]
  test/customers.integration.mjs → src/modules/auth/auth.ts

## Import Cycles
- 2-file cycle: `src/modules/ai-replies/ai-provider.ts -> src/modules/ai-replies/openai-provider.ts -> src/modules/ai-replies/ai-provider.ts`

## Communities (54 total, 20 thin omitted)

### Community 0 - "ref_node_crypto"
Cohesion: 0.08
Nodes (14): errors, missing, required, cookie(), report, call(), call(), call() (+6 more)

### Community 1 - "collections"
Cohesion: 0.10
Nodes (35): audit(), launchChecklist(), normalizeSubdomain(), now(), OnboardingError, onboardingService, reservedSubdomains, suggestSubdomains() (+27 more)

### Community 2 - "marketing.routes.ts"
Cohesion: 0.06
Nodes (32): client, mongodb, docsDir, incomplete, missing, modulesDir, requiredSections, root (+24 more)

### Community 3 - "auth.ts"
Cohesion: 0.07
Nodes (31): actorContext, canAccess(), derive(), digest(), fastify, FastifyRequest, hashPassword(), PasswordResetOtp (+23 more)

### Community 4 - "Onboarding API"
Cohesion: 0.06
Nodes (32): `GET /:shopId`, `GET /templates`, Onboarding API, `PATCH /:shopId/ai-mode`, `PATCH /:shopId/shop`, Persistence failure, `POST /:shopId/channels/meta/skip`, `POST /:shopId/launch` (+24 more)

### Community 5 - "inventory.service.ts"
Cohesion: 0.10
Nodes (31): appendAuditEvent(), currentActor(), audit(), Balance, bcol(), conflict(), detail(), fingerprint() (+23 more)

### Community 6 - "app.ts"
Cohesion: 0.14
Nodes (23): fastify, buildApp(), registerAdsRoutes(), registerAiReplyRoutes(), registerAiStudioRoutes(), installAuth(), publicUser(), registerAuthRoutes() (+15 more)

### Community 7 - "zod"
Cohesion: 0.12
Nodes (20): Customer Management API, zod, append(), conflict(), Customer, CustomerError, CustomerEvent, customers() (+12 more)

### Community 8 - "delivery.routes.ts"
Cohesion: 0.11
Nodes (24): CapiEvent, dispatchPendingCapiEvents(), installCapiDispatcher(), queuePurchaseCapiEvent(), sha256(), Tracking, accountSchema, bookingSchema (+16 more)

### Community 9 - "onboarding.routes.ts"
Cohesion: 0.14
Nodes (19): handleError(), parse(), registerOnboardingRoutes(), aiModes, languages, addProductSchema, checkSubdomainSchema, chooseTemplateSchema (+11 more)

### Community 10 - "connectDb"
Cohesion: 0.16
Nodes (21): checkout, Coupon, digest(), discountFor(), line, Order, phone, publicOrder() (+13 more)

### Community 11 - "ai-replies.service.ts"
Cohesion: 0.12
Nodes (16): AI Reply Automation & Inbox API, Current handoff corrections (supersedes legacy contract descriptions above), AiDraftDocument, AiDraftStatus, banglaToEnglishTerms, ChannelType, ConversationAiStatus, conversations() (+8 more)

### Community 12 - "scripts"
Cohesion: 0.10
Nodes (21): scripts, build, check, check:api-docs, db:indexes, dev, images:reindex, preflight:production (+13 more)

### Community 13 - "meta.service.ts"
Cohesion: 0.10
Nodes (14): CommentRule, DataDeletionResponse, DeletionRequest, encryptionKey(), Incoming, IncomingComment, MetaConnection, MetaCustomer (+6 more)

### Community 14 - "db.ts"
Cohesion: 0.13
Nodes (13): input, params, Tracking, Draft, input, outputSchema, params, resultSchema (+5 more)

### Community 15 - "openai-provider.ts"
Cohesion: 0.22
Nodes (11): AiContextCustomer, AiContextInput, AiContextProduct, AiReplyOutput, AiReplyProvider, GroundedRuleAiProvider, createConfiguredAiProvider(), jsonSchema (+3 more)

### Community 16 - "messaging.routes.ts"
Cohesion: 0.18
Nodes (15): AiReplyError, aiReplyService, checkCustomer(), checkShop(), ConversationDocument, MessageDocument, buyerFor(), BuyerSession (+7 more)

### Community 17 - "billing.routes.ts"
Cohesion: 0.20
Nodes (13): catalog, Invoice, params, plan, PlanId, priceFor(), registerBillingRoutes(), requireOwner() (+5 more)

### Community 18 - "package.json"
Cohesion: 0.15
Nodes (12): name, private, type, version, @fastify/cors, @fastify/helmet, @fastify/rate-limit, @fastify/swagger (+4 more)

### Community 19 - "payments.routes.ts"
Cohesion: 0.15
Nodes (12): methods, money, OrderRecord, Payment, paymentInput, paymentParams, PaymentStatus, Settlement (+4 more)

### Community 20 - "compilerOptions"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, forceConsistentCasingInFileNames, module, moduleResolution, outDir, rootDir, skipLibCheck (+4 more)

### Community 21 - "ai-replies.routes.ts"
Cohesion: 0.32
Nodes (10): addMessageSchema, approveDraftSchema, createConversationSchema, editDraftSchema, generateDraftSchema, listConversationsSchema, paramsSchema, rejectDraftSchema (+2 more)

### Community 22 - "dependencies"
Cohesion: 0.18
Nodes (11): dependencies, fastify, @fastify/cors, @fastify/helmet, @fastify/rate-limit, @fastify/swagger, @fastify/swagger-ui, mongodb (+3 more)

### Community 23 - "matchImageToProduct"
Cohesion: 0.31
Nodes (9): matchImageToProduct(), matchMetaImage(), IMAGE_VECTOR_SIZE, imageVectorFromBuffer(), imageVectorFromDataUrl(), imageVectorsFromQueryBuffer(), vectorFromImage(), vectorFromPixels() (+1 more)

### Community 24 - "image-vectors.test.mjs"
Cohesion: 0.22
Nodes (5): sharp, bagSvg, dressSvg, screenshotScore, unrelatedScore

### Community 25 - "Meta Platform Integration API"
Cohesion: 0.29
Nodes (6): `GET /api/meta/pages/callback`, `GET /api/meta/webhook`, Meta Platform Integration API, `POST /api/meta/data-deletion`, `POST /api/meta/deauthorize`, `POST /api/meta/webhook`

### Community 26 - "analytics.routes.ts"
Cohesion: 0.33
Nodes (6): dateFloor(), Order, params, query, registerAnalyticsRoutes(), Shipment

### Community 27 - "commands.routes.ts"
Cohesion: 0.40
Nodes (5): Command, input, params, registerCommandRoutes(), view()

### Community 28 - "Migration verification — 2026-10-02"
Cohesion: 0.33
Nodes (5): Atlas verification — successful retry, Completed, Evidence, Migration verification — 2026-10-02, Remaining upstream limitations

### Community 29 - "Backend: Fastify + TypeScript + MongoDB"
Cohesion: 0.40
Nodes (4): Backend: Fastify + TypeScript + MongoDB, Development, Provider boundaries, Tests

### Community 30 - "system.routes.ts"
Cohesion: 0.50
Nodes (3): BackendModule, backendModules, ModuleStatus

### Community 31 - "Health API"
Cohesion: 0.50
Nodes (3): `GET /api/v1/health`, GET /api/v1/health/ready, Health API

### Community 32 - "API Docs Rule"
Cohesion: 0.50
Nodes (3): API Docs Rule, Check, Required Per API

### Community 33 - "devDependencies"
Cohesion: 0.50
Nodes (4): devDependencies, mongodb-memory-server, @types/node, typescript

## Knowledge Gaps
- **3 isolated node(s):** `pino`, `@types/node`, `typescript`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 337 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `zod` connect `zod` to `marketing.routes.ts`, `auth.ts`, `inventory.service.ts`, `app.ts`, `delivery.routes.ts`, `onboarding.routes.ts`, `connectDb`, `db.ts`, `openai-provider.ts`, `messaging.routes.ts`, `billing.routes.ts`, `package.json`, `payments.routes.ts`, `ai-replies.routes.ts`, `analytics.routes.ts`, `commands.routes.ts`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Are the 28 inferred relationships involving `buildApp()` (e.g. with `registerAdsRoutes()` and `registerAiReplyRoutes()`) actually correct?**
  _`buildApp()` has 28 INFERRED edges - model-reasoned connections that need verification._
- **What connects `pino`, `@types/node`, `typescript` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ref_node_crypto` be split into smaller, more focused modules?**
  _Cohesion score 0.07922077922077922 - nodes in this community are weakly interconnected._
- **Why does `collections()` connect `collections` to `marketing.routes.ts`, `auth.ts`, `inventory.service.ts`, `app.ts`, `delivery.routes.ts`, `onboarding.routes.ts`, `connectDb`, `meta.service.ts`, `db.ts`, `messaging.routes.ts`, `payments.routes.ts`, `commands.routes.ts`?**
  _High betweenness centrality (0.066) - this node is a cross-community bridge._
- **Should `collections` be split into smaller, more focused modules?**
  _Cohesion score 0.10180995475113122 - nodes in this community are weakly interconnected._
- **Why does `mongodb` connect `marketing.routes.ts` to `collections`, `auth.ts`, `inventory.service.ts`, `zod`, `delivery.routes.ts`, `connectDb`, `ai-replies.service.ts`, `db.ts`, `messaging.routes.ts`, `package.json`, `matchImageToProduct`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._