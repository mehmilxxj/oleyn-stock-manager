# Oleyn Stock v1

AI-assisted inventory and customer credit management for small and mid-sized wholesalers and distributors in Bangladesh.

Developed as part of the Oleyn AI Product Manager Take-Home Assignment.

## Live Application

[Launch Oleyn Stock v1](https://mehmilxxj-oleyn-stock-manager.oleyn-stock.workers.dev)

Demo login credentials are provided in Section 2.1 of the assignment document.

## Implemented Features

- Owner and Salesperson authentication and role-based access.
- Product management and purchase recording.
- Sales invoicing with overselling prevention.
- Customer dues and partial payment tracking.
- Auditable stock movement ledger and stock adjustments.
- AI-assisted Bangla and English purchase memo extraction.
- Editable AI results with mandatory human confirmation and manual fallback.
- Authenticated external inventory JSON API.
- Product event tracking and live analytics dashboard.
- Responsive interface with seeded demonstration data.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, TanStack Router |
| Backend | Supabase REST API, RPCs and Edge Functions |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| AI | Gemini 3.1 Flash-Lite |
| Hosting | Cloudflare Workers |
| Version control | GitHub |

## Architecture

Inventory balances are calculated from a stock movement ledger rather than directly maintained stock quantities. Customer dues are calculated from invoices and recorded payments.

Core transactions use database functions with server-side validation, transaction integrity and idempotency controls.

AI-generated purchase information requires human confirmation before affecting inventory.

## Testing and Evaluation

- 17 functional test cases executed.
- 15 passed and 2 failed.
- Functional test pass rate: 88.2%.
- AI evaluation conducted using 20 synthetic test images.
- Overall AI field accuracy: 73.77%, including failed extraction requests.
- Both non-memo test images correctly rejected.

Detailed testing results and supporting evidence are included in the assignment submission.

## Known Limitations

- Intermittent AI service failures and timeouts.
- Technical error messages for certain invalid transactions.
- Business profile editing does not persist.
- Full Bangla localization and offline transaction processing are not implemented.
- Further security, concurrency, performance and production-readiness testing is required.

## Development

Local frontend development requires Node.js and npm.

Clone the repository, install dependencies using `npm install`, and start the development server using `npm run dev`.

Backend operation requires the appropriate Supabase configuration, database functions, access policies and deployed Edge Functions. Gemini credentials must be configured securely on the backend.

## Development Approach

The functional MVP was built and deployed in approximately six hours of focused development using AI-assisted tools, including Lovable and ChatGPT.

Product scope, prioritization, technical trade-offs, functional acceptance and release decisions were directed and reviewed by the candidate.

## Project Status

Functional demonstration MVP for assignment evaluation. Not intended for production use with real customer or financial data.
