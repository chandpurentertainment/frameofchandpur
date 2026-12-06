# Security Specification — Frame Of Chandpur (Cloud Firestore)

## 1. Data Invariants
1. **Admin Authority**: Only verified `chandpurentertainment@gmail.com` (`request.auth.token.email_verified == true`) or explicitly listed `/admins/{uid}` documents may manage CMS catalogs (`places`, `foods`, `store_products`, `business_packages`, `quiz_questions`, `site_settings`), update/delete any document, or read/list PII collections (`store_orders`, `business_applications`, `quiz_submissions`, `site_visits`).
2. **PII Isolation**:
   - `store_orders`, `business_applications`, and `quiz_submissions` contain personal phone numbers, addresses, and emails.
   - Public visitors have `allow create` ONLY (strictly schema-validated with initial `status == 'pending'`). `allow get, list, update, delete` are strictly locked to Admin.
   - Duplicate quiz prevention uses one-way SHA-256 hashed keys in `quiz_participant_hashes` (`allow list: if false`, `allow get` by exact hash ID only), revealing zero PII.
3. **Strict Path ID & Payload Bounds**: Every document write validates `isValidId(docId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), strict `.hasAll()` / `.hasOnly()` allowlists (blocking shadow fields), type validation, and `.size()` caps on strings and arrays.
4. **Temporal Integrity**: All creates and updates include server-verified `_serverCreatedAt == request.time` / `_serverUpdatedAt == request.time`.
5. **Query Security**: `allow list` never invokes `get()` or `exists()`; admin `allow list` verifies `request.auth.token.email_verified == true && request.auth.token.email == 'chandpurentertainment@gmail.com'`.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Shadow Field Injection on Order**: `store_orders` create with extra `isPaid: true` -> **DENIED** (`hasOnly` check).
2. **Pre-approved Status Spoof**: `store_orders` or `business_applications` create with `status: 'confirmed'` or `'approved'` -> **DENIED** (must equal `'pending'`).
3. **Oversized ID Poisoning**: Document ID > 128 chars or containing spaces/slashes -> **DENIED** (`isValidId`).
4. **Unverified Admin Email Spoof**: Request with `email == 'chandpurentertainment@gmail.com'` and `email_verified == false` -> **DENIED**.
5. **Public PII Scraping (Orders)**: Unauthenticated or non-admin `list` on `/store_orders` -> **DENIED**.
6. **Public PII Scraping (Business Apps)**: Non-admin `get` on `/business_applications/{id}` -> **DENIED**.
7. **Public PII Scraping (Quiz)**: Non-admin `list` on `/quiz_submissions` -> **DENIED**.
8. **Hash Enumeration**: Any user `list` on `/quiz_participant_hashes` -> **DENIED** (`allow list: if false`).
9. **Unauthorized CMS Overwrite**: Visitor attempts `update` or `delete` on `/places/{id}` or `/store_products/{id}` -> **DENIED**.
10. **Visitor Counter Tampering**: `visitor_stats/global` update attempting negative count or step > 1 -> **DENIED**.
11. **Timestamp Forgery**: Create payload with arbitrary future timestamp for `_serverCreatedAt` -> **DENIED** (`== request.time`).
12. **Admin Escalation**: Non-admin user attempts write to `/admins/{uid}` -> **DENIED**.
