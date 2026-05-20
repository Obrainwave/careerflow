# Phase 2: Dedicated Scraper Service

## Goal
Build a standalone, high-performance scraping engine that transforms raw career (Jobs) and Travel destination data into standardized JSON payloads.

## 1. Architecture (Section 6.4)
*   **Service:** Standalone Node.js + Playwright container (`careerflow_scraper`).
*   **Trigger:** Laravel Scheduler (every 6 hours) dispatches a job to call the scraper's internal API.
*   **Authentication:** Secure the ingest endpoint using `SCRAPER_INTERNAL_TOKEN`.

## 2. Ingestion Flow (Section 1)
1.  **Extraction:** Scraper visits targeted URLs, extracts titles, descriptions, and salary metadata.
2.  **Standardization:** Laravel receives the payload via the `Service Pattern`.
3.  **Dynamic AI Enhancement (Failover Logic):** Use the admin-configured generative AI providers (Groq, Zuqo AI, etc.) to rewrite job descriptions. If a provider fails, the system automatically tries the next active provider in priority order until success.
4.  **Vector Indexing (Zuqo AI):** Generate embeddings exclusively via **Zuqo AI** and store them in PostgreSQL using `pgvector` for semantic search.

## 3. Scraper Control (Section 6.9)
*   Implement manual trigger capability for admins.
*   Basic logging of visited pages and extraction success rates.
