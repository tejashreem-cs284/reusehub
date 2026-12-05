# ReUseHub v2 – Viva notes (additions to your original guide)

Your original explanation (idea, SDG 12, objectives, React/Spring Boot/MySQL, request flow) is still correct.
These notes cover what changed. **Open the code and find each item below before the viva.**

## 30-second pitch
"ReUseHub connects people who have unused products with people who need them. In version 2 we made it fast and safer:
pictures are compressed and cached, search and pagination run in the database, login uses JWT, and we added GPS
'near me' search, chat between requester and owner, and notifications."

## Architecture (say this)
React (UI) → REST API with JWT → **Controller** → **Service** (business rules) → **Repository** (Spring Data JPA/Hibernate) → MySQL.
Files to show: `ItemController`, `ItemService`, `ItemRepository`, `Item` entity, `Dtos`, `SecurityConfig`, `JwtAuthFilter`.

## Likely new questions
**Why was the old version slow?** Pictures were stored as Base64 text and every item, with its picture, was sent on every request, several times. No pagination.

**What did you do about it?** Pictures in a separate table, resized (1280 px + 480 px thumbnail), cached for 30 days; pagination/search/filter in SQL; request only the data a page needs; lazy-loaded pages.

**What is pagination?** Fetching data in small pages (12 items) instead of everything. Implemented with Spring Data `Pageable`; the frontend has "Load more".

**What is the N+1 problem?** Loading a list of N items and then running N more queries to get each owner. We use `@EntityGraph` to fetch owners in the same query.

**What is a DTO and why?** A Data Transfer Object is the exact shape sent to the browser. It stops us leaking passwords or internal fields and avoids lazy-loading problems. (Java `record`s in `Dtos.java`.)

**How does login work now?** The user logs in with e-mail + password; the password is compared using BCrypt hashes; the server returns a signed JWT; the browser sends it in the `Authorization: Bearer` header; `JwtAuthFilter` checks it on every request. The server stores no sessions (stateless).

**Why can't someone edit another person's listing?** Services load the item and compare the owner's id with the id inside the token; otherwise 403.

**Why is CSRF disabled?** CSRF attacks rely on cookies the browser sends automatically. We use a bearer token in a header, so the attack does not apply.

**What is CORS?** Browser rule that blocks a page from one origin calling an API on another origin unless the API allows it. We allow only our frontend URL (`CORS_ORIGINS`).

**How does "Near me" work?** The browser's Geolocation API gives latitude/longitude (with permission). The backend filters by a bounding box in SQL, then ranks by real distance using the **Haversine formula**. Exact coordinates of other users' items are never sent to the browser.

**How does chat work?** Each request has a message list. The frontend polls every 5 seconds. WebSockets would be the next step.

**Why are contact details hidden until acceptance?** Privacy: the owner decides who gets their e-mail.

**What database design changes?** New tables: `item_images`, `favorites`, `notifications`, `chat_messages`. Unique constraint (item, requester) prevents duplicate requests. Indexes on status, user and category speed up queries.

**What are the limitations?** Polling instead of WebSockets, pictures in MySQL, no e-mail verification, LIKE search, no payments. (Honest answers score well.)

## Demo order (≈5 min)
1. Home page: stats, filters, "Near me" → shows distances.
2. Register / log in → "List an item" with a photo and price.
3. Second browser: request the item with a message.
4. First browser: 🔔 notification → Accept → chat → "Mark as handed over".
5. Show the network tab: list request is small, thumbnails are cached (`304`/from cache).
