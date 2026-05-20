# Phase 4: Job Board (Next.js SSR)

## Goal
Launch the primary revenue-generating surface of CareerFlow with high SEO scores and fast performance.

## 1. Frontend Structure (Section 6.2)
*   **Landing Page:** Implement `app/page.tsx` as the main entry point, aggregating "Trending Jobs," "Latest Blog Posts," and the "Resume Builder" lead magnet.
*   **App Router:** Implement `(jobs)/page.tsx` (listing) and `(jobs)/[slug]/page.tsx` (details).
*   **Global Layout:** 3-column "Money Shell" with AdSense placeholders.
*   **SSR:** Ensure all core content (Landing, Jobs) is Server-Side Rendered for maximum crawlability.

## 2. Search & Discovery
*   **Hybrid Search (Section 6.7):** Combine semantic results (using Zuqolab embeddings) with PostgreSQL full-text search fallback.
*   **Client-Side Hydration:** Dynamic filters for salary, location, and seniority.

## 3. SEO Optimization (Section 6.6)
*   Dynamic JSON-LD `JobPosting` schema.
*   `sitemap.xml` generation.
*   `robots.txt` configuration.
*   OpenGraph/Twitter meta tags.

## 4. Design System Implementation (Section 6.13)
*   **Color Palette:**
    *   `--color-primary`: `#071275` 
    *   `--color-secondary`: `#2563EB` 
    *   `--color-bg`: `#F8FAFC` 
    *   `--color-accent`: `#10B981` 
*   **CSS Implementation:** Define these as CSS variables in `globals.css` for site-wide consistency.
