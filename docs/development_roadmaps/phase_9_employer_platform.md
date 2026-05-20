# Phase 9: Employer Dashboard & Payments

## Goal
Enable B2B revenue by allowing employers to post and promote their listings through a flexible, multi-gateway system.

## 1. Employer Platform
*   Dashboard for employers to manage their own listings.
*   **Dynamic Payment Integration:** 
    *   Employers can choose from admin-enabled gateways (Paystack, Flutterwave, Monnify, GTPay, Nomba, or Nowpayment for Crypto).
    *   **Strategy Pattern:** Implement a unified `PaymentManager` in Laravel that resolves the correct driver based on the selected gateway.
*   Invoice generation and billing history.

## 2. Admin Management (Section 6.9)
*   Override payment status for manual pins.
*   Manage employer accounts and subscription tiers.
*   Toggle visibility of specific payment gateways for the checkout process.
