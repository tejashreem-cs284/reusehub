# What changed and why (v1 → v2)

## Why the old site was slow (root causes found in the v1 code)
1. **Images were Base64 text inside the `items` table** and `GET /api/items` returned *every item with its full picture* (a few MB per item). Every page load downloaded all of it.
2. After login the frontend called that same endpoint **three more times** (my listings, my requests, seller requests) and filtered in the browser.
3. `GET /api/requests` returned every request in the system, each with the full item and its picture embedded.
4. Creating a request loaded **all** requests (`findAll()`) just to check for a duplicate.
5. No pagination, no caching, no compression, entities returned directly (lazy-loading surprises).
6. One 1,500-line `App.jsx` re-rendered everything on every keystroke in the search box.

## How v2 fixes it
| Problem | Fix |
|---|---|
| Huge payloads | Pictures moved to an `item_images` table, resized to 1280 px + 480 px thumbnail (JPEG), served from `/api/items/{id}/image` with a 30-day cache header. List responses contain only a tiny URL. |
| Fetch-everything | Search, filters, sorting and pagination run **in MySQL**; the page asks for 12 items at a time ("Load more"). |
| Duplicate calls | Each page asks only for what it shows (`/items/mine`, `/requests/sent`, `/requests/received`). |
| Duplicate check | A database unique constraint + one indexed lookup. |
| N+1 queries | `@EntityGraph` loads the owner with the item in a single SQL query; indexes on status, user and category. |
| Slow typing | 350 ms debounce, request cancellation (`AbortController`), filters stored in the URL. |
| Big first download | Route-level code splitting (`React.lazy`), gzip on the API, long-cache hashed assets. |
| Phone photos | Resized in the browser before upload (5 MB → ~150 KB). |
| Hosting cold start | UI shows "waking up the server" instead of looking broken. |

## Architecture
`React → REST (JSON/JWT) → Controller → Service → Repository (Spring Data JPA/Hibernate) → MySQL`

* **Controller** – receives HTTP, validates input, calls a service.
* **Service** – business rules (ownership checks, status transitions, notifications), transactions.
* **Repository** – database access. **Entity** – table mapping. **DTO** – exactly what the browser may see.
* Passwords: BCrypt. Login: JWT in the `Authorization: Bearer` header. Stateless, so CSRF protection is not needed.

## Business rules added
- Cannot request your own item or an unavailable item; one request per person per item.
- Accepting a request reserves the item; cancelling an accepted request frees it again.
- The other person's e-mail is shown only after acceptance.
- Owner can mark an item as handed over (counts in the "given a second life" stat).
- Deleting a listing removes its requests, messages and favorites and notifies requesters.

## Other files
- `docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile` – reproducible runs and deployment.
- `DemoDataSeeder` – optional sample data (`SEED_DEMO=true`).
- `LegacyImageMigration` – moves v1 Base64 pictures into the new table automatically.
