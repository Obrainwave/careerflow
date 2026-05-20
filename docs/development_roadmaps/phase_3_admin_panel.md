# Phase 3: Admin Panel & Moderation

## Goal
Create the operational dashboard for managing users, content, and the ingestion pipelines (Scraping & APIs).

## 1. Authentication & Security
*   **Unified Login Page:** A single login entry point for all users, employers, and admins.
*   **Role-Based Redirection:** Post-login logic to redirect admins to the `/admin` dashboard and employers to their management area.
*   **Permissions:** `super-admin`, `editor`, `support` roles.

## 2. Job & Travel Moderation Queue (Section 6.9)
*   **Review Interface:** CRUD for pending scraped content.
*   **Enrichment:** Manual overrides for salary, destination metadata, and SEO tags.
*   **Duplicate Detection:** UI to resolve flagged duplicates.

## 3. Ingestion Management (Scraping & APIs)
*   **Scraper Management:** Interface to manage predefined "Source URLs" for Jobs and Travel scraping.
*   **API Management:** Interface to configure **The Guardian API** (API keys, tag filters, sync frequency) for blog content.
*   **Logs:** Real-time ingestion logs for both the scraper and API fetcher.

## 4. Payment Gateway Management
*   **Gateway Configuration:** Dynamic interface to add and configure multiple gateways.
*   **Supported Drivers:** Paystack, GTPay, Monnify, Flutterwave, Nomba, and Nowpayment (Crypto).
*   **Status Control:** Enable/disable gateways instantly from the dashboard.
*   **API Key Management:** Encrypted storage of secret keys and public keys for each driver.

## 5. AI Provider Management
*   **Dynamic Configuration:** Add and manage AI providers (Groq, Zuqo AI, etc.).
*   **Model Mapping:** Configure which models to use for "Content Rewriting" vs. "Vector Embeddings."
*   **Failover Priority:** Set the try-order for providers (e.g., Try Groq first, then Zuqo AI if Groq fails).
*   **Provider Controls:** Toggle providers on/off and update API keys/Base URLs directly from the dashboard.
