# Phase 1: Core Infrastructure & Database Schema

## Goal
Establish the foundational database structure and Dockerized environment to support all CareerFlow modules.

## 1. Database Schema
Define the core tables in PostgreSQL:
*   **Categories:** `id`, `parent_id` (subcategories), `name`, `slug`, `type` (blog, job, travel, resume), `description`.
*   **Jobs:** `id`, `category_id`, `company_id`, `title`, `slug`, `description`, `salary_metadata`, `vector_description` (pgvector).
*   **Companies:** `id`, `name`, `logo`, `website`.
*   **Users/Admins:** Standard Laravel auth tables with `role` support.
*   **BlogPosts:** `id`, `category_id`, `title`, `slug`, `content`.
*   **Locations:** `id`, `name`, `metadata` (cost of living for Travel flow).
*   **Payment Gateways:** `id`, `name`, `driver` (paystack, flutterwave, etc.), `config` (JSON for API keys), `is_active`.
*   **Scraping Sources:** `id`, `url`, `type` (job, travel), `frequency`, `last_scraped_at`, `is_active`.
*   **API Sources:** `id`, `provider` (e.g., Guardian), `endpoint`, `config` (API keys), `is_active`.
*   **AI Providers:** `id`, `name`, `driver` (groq, zuqo, etc.), `model`, `type` (text, embedding), `is_active`.

## 2. Docker Infrastructure
*   **YAML Anchors:** Implement Section 6.1 to eliminate environment duplication in `docker-compose.yml`.
*   **Health Checks:** Implement Section 6.5 with a dedicated `/api/health` route in Laravel to monitor DB connectivity.
*   **Postgres Configuration:** Set up dev-safe defaults for local development (Section 6.2).

## 3. Universal Category System
Implement the logic described in Section 6.11:
*   Hierarchical support via `parent_id`.
*   `CategoryService` to handle unified taxonomy across all flows.
*   Automatic SEO slug generation.
