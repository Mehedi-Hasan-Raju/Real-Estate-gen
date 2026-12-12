# Sales Phase 8

The Sales navigation follows the Phase 8 path:

1. Unit Inventory
2. Price Book & Discounts
3. Bookings (shared existing sales booking store)
4. Installment Plans
5. Receipts & Collections (posts through the Accounting customer receipt API)
6. Customer Documents (Vault references)
7. Handover Checklist

Sales pages also link to CRM customers, project and milestone records, Approval
Workflows, Document Vault and Accounts Receivable. Booking status updates lock
available units, and cancelled reservations release them. Handover approval
requires paid installment records and a passed inspection, resolved/empty snag
list and verified completion certificate.

These screens use the existing browser-local workspace storage. The document
page stores Vault references, not files. Installment generation, configurable
discount approval routing and server-backed workflow/audit handling remain
integration points for the APIs described in the project plan.
