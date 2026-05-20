The architectural and user flow for **ZuqoLab** is designed to synchronize high-performance data processing with a revenue-optimized frontend. By leveraging a decoupled **Laravel + Next.js** stack, the system maintains high SEO scores while handling complex data ingestion.

---

### 1. Data Ingestion & Enrichment Flow (The Backend)
The backend serves as the "Engine Room," where raw data and API feeds are transformed into monetizable content.

*   **Content Sourcing Strategy:**
    *   **Scraping (Jobs & Travel):** The **Laravel Scheduler** executes a Node.js/Playwright script to extract data from admin-defined career and travel URLs.
    *   **API Fetching (Blog):** Integration with **The Guardian Open Platform API** to pull high-quality journalism based on specific topic tags.
*   **Standardization Layer:** Laravel receives JSON payloads from both sources and uses a **Service Pattern** to map them to the PostgreSQL schema.
*   **Dynamic AI Enhancement:** Content is processed through an admin-managed AI provider (Groq, Zuqo AI, etc.) to ensure unique summaries for SEO and AdSense approval.
*   **Vector Indexing (Zuqo AI):** All content is stored in **PostgreSQL** using `pgvector` with embeddings generated exclusively via **Zuqo AI** for semantic search.

---

### 2. The User Interaction Flow (The Frontend)
Next.js handles the presentation layer, focusing on speed and ad visibility.

*   **Initial Entry:** A guest arrives via Google Search (SEO) onto a specific **Job** or **Blog** page.
*   **Global Layout Engine:** The `RootLayout` loads the AdSense scripts lazily and renders the 3-column "Money Shell."
*   **Content Retrieval:**
    *   **SSR (Server-Side Rendering):** Next.js fetches critical SEO metadata and primary content from the Laravel API.
    *   **Client-Side Hydration:** Filters and search results update dynamically as the user interacts with the sidebar.
*   **Feature Switching:**
    *   **Blog Flow:** Users consume long-form content with interstitial ads placed every 300 words.
    *   **Job Flow:** Users view listings. Clicking "Apply" either redirects to a scraped URL or opens an application form.
    *   **Travel Flow:** Users search for "Digital Nomad" destinations. The system pulls cost-of-living data from Postgres and displays it alongside travel affiliate links.

---

### 3. The Resume Generation Flow (Utility Hook)
This feature acts as a "Lead Magnet" to keep users returning and capture data for email marketing.

1.  **Form Submission:** The user inputs career history into a Next.js multi-step form.
2.  **Live Preview:** Tailwind CSS renders a real-time "Draft" of the resume on the screen.
3.  **PDF Generation:** On "Download," a request is sent to Laravel. The backend uses a library like **Browsershot** or **Snappy** to convert a hidden Blade template into a high-quality PDF.
4.  **Monetization Gate:** Before the download starts, a modal triggers an **Interstitial Ad** or offers a premium template for a small fee.

---

### 4. Revenue & Monetization Flow
Revenue is generated at multiple touchpoints throughout the session.

*   **Impression Revenue:** Standard AdSense units in the sidebar and header generate revenue simply by being viewed.
*   **Click-Through Revenue:** In-feed "Native Ads" blend with job listings to encourage clicks.
*   **Affiliate Revenue:** Travel and Blog pages include "Deep Links" to resume services, hosting providers, or travel insurance.
*   **Direct Revenue:** An "Employer Dashboard" allows companies to pay via **Stripe** or **Paystack** to pin their job to the top of the "Trending" list.

---

### 5. Deployment & DevOps Flow
The Dockerized environment ensures the project runs identically on your local machine and the production server.

*   **Version Control:** Code is pushed to a Git repository.
*   **Laravel PHP-FPM** image.
*   **Orchestration:** **Docker Compose** (or Kubernetes) spins up the containers.
*   **Reverse Proxy:** **Nginx** handles SSL termination and routes traffic:
    *   `[example.com/](https://example.com/)*` → Next.js Container.
    *   `[api.example.com/](https://api.example.com/)*` → Laravel/Nginx Container.

### Very Important
*   The frontend does not run inside docker. It runs on the host machine using Node.js and npm.

---

### 6. Coding Standards
To ensure system stability and predictable error handling, the following standards are mandatory:

*   **Controller Error Handling:** EVERY controller action logic MUST be wrapped in a `try...catch` block. 
    *   In the `catch` block, errors should be logged with context, and a standard JSON error response (for API) or a user-friendly error page (for Web) must be returned.
*   **Response Structure:** Use consistent JSON structures for API responses (e.g., `{ "data": [], "message": "" }` for success and `{ "error": "", "details": "" }` for failures).

---

## 6. Architectural Recommendations

### 6.1 Docker Compose — Eliminate Environment Variable Duplication
The `queue` and `scheduler` services currently duplicate all environment variables from `app`. This is fragile — a change in one block won't automatically propagate.

**Fix:** Use YAML anchors to define shared environment config once:
```yaml
x-app-env: &app-env
  APP_ENV: ${APP_ENV:-local}
  APP_DEBUG: "${APP_DEBUG:-true}"
  DB_CONNECTION: pgsql
  DB_HOST: postgres
  DB_PORT: 5432
  DB_DATABASE: ${DB_DATABASE}
  DB_USERNAME: ${DB_USERNAME}
  DB_PASSWORD: ${DB_PASSWORD}
  REDIS_HOST: redis
  REDIS_PORT: 6379
  QUEUE_CONNECTION: redis

services:
  app:
    environment:
      <<: *app-env
  queue:
    environment:
      <<: *app-env
      PUPPETEER_EXECUTABLE_PATH: /usr/bin/chromium
      PUPPETEER_SKIP_CHROMIUM_DOWNLOAD: "true"
  scheduler:
    environment:
      <<: *app-env
```

### 6.2 Frontend — Define the Route Structure Early
The `careerft/app/` directory is currently a bare scaffold (`layout.tsx`, `page.tsx` only). The 3 core revenue flows need a proper Next.js App Router structure from the start to avoid costly restructuring later.

**Recommended route layout:**
```
app/
  page.tsx            ← Main Landing Page (Aggregated content)
  (jobs)/
    page.tsx          ← Job listings index
    [slug]/
      page.tsx        ← Individual job detail (SSR for SEO)
  (blog)/
    page.tsx          ← Blog index
    [slug]/
      page.tsx        ← Blog post (SSR + interstitial ads)
  (travel)/
    page.tsx          ← Digital Nomad destination search
  resume/
    page.tsx          ← Multi-step resume builder
  layout.tsx          ← Global "Money Shell" (AdSense slots, 3-column grid)
```

AdSense slot placeholders should be baked into `layout.tsx` from day one so the UI does not reflow once AdSense is live.

---

### 6.4 Scraper — Architecture
The scraper will run as a **dedicated Docker service** — a standalone Node.js + Playwright container, independently scalable and cleanly separated from the Laravel application and queue workers.

**Flow:**
1.  Every 6 hours, the **Laravel Scheduler** dispatches a `TriggerScrape` job via Horizon.
2.  The job makes an internal HTTP call (or pushes to a shared queue channel) to the **scraper container**.
3.  The scraper (Node.js + Playwright) visits the target career pages and extracts job data.
4.  The scraped JSON payload is posted back to a dedicated Laravel API endpoint (e.g. `POST /api/internal/scrape/ingest`).
5.  Laravel's **Service Layer** standardizes the payload and persists it to PostgreSQL + pgvector.

**Add to `docker-compose.yml`:**
```yaml
scraper:
  build:
    context: ./scraper        # standalone Node.js service
    dockerfile: Dockerfile
  container_name: zuqolab_scraper
  restart: unless-stopped
  environment:
    LARAVEL_INGEST_URL: http://web/api/internal/scrape/ingest
    LARAVEL_INTERNAL_TOKEN: ${SCRAPER_INTERNAL_TOKEN}
  depends_on:
    web:
      condition: service_healthy
  networks:
    - default
```

---

### 6.5 Application Health Check
The current `app` container health check runs `php artisan help`, which only confirms PHP is working — not the database connection or the app itself.

**Fix:** Add a dedicated health route in Laravel:
```php
// routes/api.php
Route::get('/health', function () {
    DB::connection()->getPdo(); // throws if DB is down
    return response()->json(['status' => 'ok']);
});
```
Update the Compose health check to:
```yaml
test: ["CMD", "curl", "-f", "http://localhost/api/health"]
```

---

### 6.6 SEO Infrastructure — Set Up on Day One
AdSense approval requires demonstrable organic traffic and properly structured pages. These must be in place before content goes live:

*   **`sitemap.xml`** — Auto-generated from the Jobs and Blog tables via a Laravel route, consumed by Next.js's `sitemap.ts`.
*   **`robots.txt`** — Served from Next.js `app/robots.ts`; ensure `/api/*` is disallowed.
*   **Structured Data (JSON-LD)** — Add `JobPosting` schema to every job detail page. This unlocks Google's rich results (salary, location badges in SERPs), which significantly improves CTR.
*   **OG / Twitter meta tags** — Every page should export dynamic `generateMetadata()` from the Laravel API response.

---

### 6.7 Vector Search — Add a Fallback
`pgvector` semantic search can return sparse or irrelevant results when the vector index is thin (e.g., early in the project with few jobs). A pure vector-only search will feel broken to early users.

**Fix:** Implement a hybrid search strategy:
1.  Try `pgvector` cosine similarity first.
2.  If results < threshold, fall back to PostgreSQL full-text search (`tsvector` + `pg_trgm`).
3.  Merge and re-rank results by relevance score.

This can be handled entirely within a `SearchService` in Laravel with no frontend changes.

---

### 6.8 Resume PDF Generation — Queue-Backed Browsershot
PDF generation via Browsershot (Chromium) is the correct approach for pixel-perfect, design-rich resume output. The generation **must** be pushed to the Horizon queue — never run synchronously in a request cycle.

**Recommended flow:**
1.  User hits "Download" → Laravel dispatches `GenerateResumePdf` job → returns `202 Accepted` immediately.
2.  Horizon worker processes the job, Browsershot renders the PDF, stores it in `storage/app/resumes/`.
3.  Laravel fires a `ResumeReady` broadcast event via **Reverb**.
4.  Next.js frontend listens on the WebSocket channel → shows a "Your resume is ready" notification with a download link.

To avoid spawning a new Chromium process per job, run a persistent `browserless/chrome` container and connect Browsershot to it via WebSocket:
```php
Browsershot::html($html)
    ->setRemoteDebuggingAddress('ws://chromium:3000')
    ->pdf();
```
Add `chromium` as a service in `docker-compose.yml` alongside the existing `queue` container.

---

### 6.9 Admin Flow
The Admin Panel is the operational backbone of ZuqoLab — it is where content is curated, scraped data is reviewed, employers are managed, and revenue surfaces are controlled. It runs on Laravel's backend (Blade + Livewire, or a dedicated admin SPA) and is protected behind a separate auth guard.

#### Authentication & Access Control
*   Admins log in via a separate route (e.g. `/admin/login`) protected by a `role:admin` middleware gate.
*   Role-based access: `super-admin`, `editor`, `support` — each with scoped permissions (e.g. editors can approve jobs but cannot manage employers or billing).

#### Content Moderation — Jobs
*   **Review Queue:** Scraped jobs land in a `pending` state. Admins review, enrich, and approve or reject them before they go live.
*   **Manual Override:** Admins can create, edit, or delete job listings directly.
*   **Duplicate Detection:** The system flags jobs with the same title + company + location as potential duplicates for human review.
*   **Bulk Actions:** Approve / reject / delete multiple listings at once.

#### Content Management — Blog & Travel
*   **Blog Post Editor:** Rich-text editor (e.g. TipTap or Quill) for creating and scheduling long-form posts. Posts are tagged for SEO and interstitial ad placement.
*   **Travel Destinations:** Admins manage cost-of-living data, affiliate link mappings, and destination metadata.

#### Scraper Control Panel
*   **Manual Trigger:** Admins can fire an on-demand scrape run without waiting for the 6-hour scheduler cycle.
*   **Scraper Logs:** A real-time log view (fed via Reverb WebSocket or polling) showing the status of the current/last scrape run, pages visited, jobs extracted, and errors encountered.
*   **Source Management:** CRUD interface for the list of career pages the scraper targets — URL, scrape frequency, active/inactive toggle, and last-scraped timestamp.

#### Employer & Monetization Management
*   **Employer Dashboard:** View all registered employers, their active job pins, and subscription status.
*   **Pinned Jobs:** Admins can manually pin/unpin jobs to the "Trending" list, or override the Paystack payment status.
*   **Affiliate Link Manager:** Manage deep links for Blog and Travel pages — URL, anchor text, partner name, and tracking UTM parameters.

#### Payment Gateway Management
*   **Dynamic Configuration:** Admin interface to add/configure gateways: Paystack, Monnify, Flutterwave, GTPay, Nomba, and Nowpayment (Crypto).
*   **Driver Control:** Toggle gateways on/off and manage API keys for each provider.

#### Analytics & Revenue Overview
*   **Traffic Summary:** Page views, top-performing job/blog pages, and search query logs.
*   **AdSense Stats:** Embed the AdSense performance widget or pull data via the AdSense API for impression and click revenue.
*   **Resume Downloads:** Count of resume generations per day/week, conversion rate from free to premium templates.
*   **Queue Health:** A Horizon dashboard link for monitoring job throughput, failed jobs, and queue depths.

---

### 6.11 Universal Category System
To maintain a clean and unified taxonomy across the different flows, the system will use a central `categories` table with a discriminator column and hierarchical support.

**Schema Concept:**
*   `id`: Primary Key
*   `parent_id`: Nullable Foreign Key (self-referencing for **Subcategories**)
*   `name`: e.g., "Remote", "Frontend", "Budget Travel", "AI Resume"
*   `slug`: SEO-friendly identifier
*   `type`: Enum or String (`blog`, `job`, `travel`, `resume`)
*   `description`: For SEO metadata on category landing pages

This allows for:
1.  **Hierarchical Navigation:** Creating nested menus (e.g., *Jobs > Development > Frontend*).
2.  **Shared Logic:** A single `CategoryService` can handle retrieval for all flows, including recursive parent/child lookups.
3.  **Cross-Linking:** Easily finding "Blog" posts related to "Job" categories (e.g., "Remote Work" tag).
4.  **SEO Silos:** Automatically generating dynamic landing pages with breadcrumbs like `example.com/jobs/development/frontend` using the same underlying structure.

---

### 6.13 Design System — Color Palette
To ensure a premium and professional aesthetic, the project will adhere to the following curated palette:

| Role | Color Hex | Psychological Impact |
|---|---|---|
| **Primary (Brand)** | `#061e57` | Deep, sophisticated blue-black. Suggests stability and professionalism. |
| **Secondary (Buttons)** | `#2563EB` (Blue 600) | The "Standard" for trust in tech. It clearly signals where to click. |
| **Background** | `#F8FAFC` (Slate 50) | An "off-white" that reduces eye strain, keeping users on the site longer. |
| **Accent (Travel)** | `#10B981` (Emerald 500) | A fresh green to represent growth and the "Travel"/lifestyle aspect. |

---

### 6.14 Suggested Build Order
| Phase | Focus |
|---|---|
| **1** | Define the DB schema — Categories, Jobs, Companies, Users, BlogPosts, Locations, Payment Gateways |
| **2** | Build the scraper — dedicated Docker service (Node.js + Playwright) |
| **3** | Admin panel scaffold — auth guard, roles, and job review queue |
| **4** | Build Job listing + detail pages in Next.js (SSR) — core revenue surface |
| **5** | Wire AdSense slot placeholders into the global layout |
| **6** | Admin blog editor + Blog section with interstitial ad placement |
| **7** | Travel / Digital Nomad section with affiliate link manager |
| **8** | Resume builder (lead magnet) + queue-backed Browsershot PDF |
| **9** | Employer Dashboard + Dynamic Gateway System (Paystack, Monnify, etc.) |
| **10** | Admin analytics & revenue overview dashboard |
| **11** | Growth & Compliance — Brevo API alerts & Legal pages |