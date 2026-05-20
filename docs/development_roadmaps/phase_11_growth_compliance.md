# Phase 11: Growth & Compliance

## Goal
Scale the platform's reach through automated marketing and ensure full legal/ad-network compliance.

## 1. Automated Email System (Brevo API)
*   **Integration:** Use the **Brevo (formerly Sendinblue) API** instead of SMTP for high deliverability and accurate tracking (opens, clicks, bounces).
*   **Job Alerts:** Implement a background job that checks for new listings matching user-saved searches and sends automated "New Job Match" digests.
*   **Nurture Sequences:** Automatically add Resume Builder users to a "Career Success" email sequence.

## 2. Lead Capture & Newsletters
*   **Newsletter Sync:** Synchronize user emails from the Resume Builder and Job Alerts with Brevo contact lists.
*   **Exit-Intent Modals:** Optional popups to capture emails before users leave the site.

## 3. Legal & AdSense Compliance
*   **Static Pages:** Create high-quality Privacy Policy, Terms of Service, and "About Us" pages (required for AdSense approval).
*   **Cookie Consent:** Implement a GDPR/CCPA-compliant consent banner that integrates with AdSense's TCF (Transparency and Consent Framework).
*   **Job Validation:** Add a "Report this listing" feature to allow users to flag expired or incorrect scraped content, improving data health.

## 4. Social & Virality
*   **Social Meta Optimization:** Fine-tune OG tags for Jobs, Blog posts, and Travel destinations.
*   **Sharing Tools:** Add lightweight, non-tracking social sharing buttons to content pages.
