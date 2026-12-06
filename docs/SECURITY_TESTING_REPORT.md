# SheBuilds: Final Security Testing and Validation

**Group members:** Radia Shehzad (Module 1: Listings) and Hareem Hamid (Module 2: Inquiries)
**Testing date:** 3 December 2026
**Tested:** a local copy of the application, each run starting from a fresh temporary database. The live Vercel site was not tested.

## 1. How testing was done

| Method | Command | Evidence |
|---|---|---|
| 21 automated API tests | `npm run test:security` | [before](security-testing/before/test-results.txt), [after](security-testing/after/test-results.txt) |
| 14 browser scenarios in headless Edge | `npm run build`, then `node tests/ui-evidence.cjs` | [before](security-testing/before/ui-results.md), [after](security-testing/after/ui-results.md), plus screenshots in the same folders |
| Code review | Manual | Section 3 |

"Before" is the code at commit `10de4d2`. The same tests were run on both versions.

**Summary: before the fixes, 13 tests passed and 8 failed. After the fixes, all 21 passed.** Lint and the production build also succeed.

Black panels headed "TEST SCRIPT OUTPUT" in screenshots 10 and 11 were added by the test script to show values; they are not part of the application.

## 2. Test results

### Task 1: Authentication and authorization

| # | Check | Test | Before | After |
|---|---|---|---|---|
| 1 | Protected functionality without login (11 routes, and the pages) | T1.1, screenshot 02 | Pass | Pass |
| 2 | Modified token | T1.2a | Pass | Pass |
| 2 | Unsigned (`alg: none`) token | T1.2b | Pass | Pass |
| 2 | Token forged with the secret from the source code | T1.2c | **Fail** | Pass |
| 3 | Another role's functions | T1.3, screenshot 06 | Pass | Pass |
| 4 | Another user's records by changing the identifier | T1.4 | Pass | Pass |
| 5 | Token unusable after logout | T1.5, screenshot 11 | **Fail** | Pass |
| 5 | Protected page after logout | screenshot 12 | Pass | Pass |

### Task 2: Input and application security

| # | Check | Test | Before | After |
|---|---|---|---|---|
| 1 | Empty input | T2.1a, screenshots 03 and 13 | Pass | Pass |
| 1 | Long or wrongly typed input | T2.1b, screenshot 14 | Pass | Pass |
| 1 | Oversized request body | T2.1c | **Fail** | Pass |
| 1 | Malformed JSON | T2.1d | Pass | Pass |
| 2 | HTML and JavaScript in input: no dialog opened, no elements created | T2.2, screenshot 09 | Pass | Pass |
| 3 | SQL injection inputs in login, search and record reference | T2.3, screenshot 04 | Pass | Pass |
| 4 | Unsupported file selection | T2.4, screenshot 07 | Pass | Pass |
| 4 | Oversized file selection | screenshot 08 | Pass | Pass |
| 5 | No passwords or hashes in responses | T2.5a, screenshot 10 | Pass | Pass |
| 5 | Login errors do not reveal which emails exist | T2.5b | Pass | Pass |
| 5 | Framework not advertised | T2.5c | **Fail** | Pass |
| + | Repeated password guessing is limited | T2.6, screenshot 05 | **Fail** | Pass |
| + | Only the application's own origins allowed (CORS) | T2.7 | **Fail** | Pass |
| + | Deployed server requires a strong `JWT_SECRET` | P1 | **Fail** | Pass |
| + | Deployed server rejects the published demo password | P2 | **Fail** | Pass |

## 3. Weaknesses identified and corrected (Task 3)

### W1. Login tokens could be forged (most serious)
- **Affected component:** `backend/middleware/auth.js`, `backend/routes/auth.js`
- **Weakness:** If `JWT_SECRET` was not set, a fixed secret written in the source code was used.
- **How discovered:** Code review, then test T1.2c: a self-signed token read inquiry INQ-101.
- **Possible impact:** Anyone able to read the code could sign in as any user on a server without the variable.
- **Corrective action:** Removed the fixed secret (`backend/config.js`). A deployed server now refuses to start without a secret of 32 or more characters; a local server generates a random one. Only the HS256 algorithm is accepted.

### W2. Token still worked after logout
- **Affected component:** `src/App.jsx`, authentication API
- **Weakness:** Logout only cleared browser storage; the server did not end the session.
- **How discovered:** Test T1.5 and screenshot 11: a token copied before logout still returned data (HTTP 200).
- **Possible impact:** A stolen token stayed usable for up to 8 hours.
- **Corrective action:** Each token has a unique ID. New `POST /api/auth/logout` records it in a `revoked_tokens` table, which every protected request checks. The same replay now returns HTTP 401.

### W3. No limit on password guessing
- **Affected component:** `POST /api/auth/login`
- **Weakness:** Unlimited failed attempts were accepted.
- **How discovered:** Test T2.6 and screenshot 05.
- **Possible impact:** Passwords could be guessed by repeated automated attempts.
- **Corrective action:** `backend/middleware/rateLimit.js` returns HTTP 429 after 5 failures for one account, or 20 from one client, within 15 minutes.

### W4. CORS allowed any Vercel site
- **Affected component:** `backend/server.js`
- **Weakness:** The rule `/\.vercel\.app$/` matched every site hosted on Vercel, including other people's.
- **How discovered:** Code review and test T2.7.
- **Possible impact:** Another site could call the API from a visitor's browser and read the responses. Because tokens are sent in a header and not a cookie, it could not use the visitor's login automatically.
- **Corrective action:** Replaced with an exact list of origins, extendable with `ALLOWED_ORIGINS`.

### W5. Demo passwords were published
- **Affected component:** `src/components/Login.jsx`, `backend/db.js`
- **Weakness:** The login page displayed the demo emails and password, and a deployed server accepted them.
- **How discovered:** Screenshot 01, code review and test P2.
- **Possible impact:** Any visitor could sign in as a seller or customer.
- **Corrective action:** Removed them from the login page. A deployed server replaces the demo password with `DEMO_PASSWORD`, or with an unknown random value if that is not set. Local development keeps the demo password listed in the README.

### W6. Wrong response for oversized requests
- **Affected component:** `backend/server.js`
- **Weakness:** A request over 100 KB was reported as an internal server error (500).
- **How discovered:** Test T2.1c.
- **Possible impact:** Low. Client mistakes looked like server failures.
- **Corrective action:** Returns HTTP 413 with a clear message.

### W7. Server advertised its framework
- **Affected component:** `backend/server.js`
- **Weakness:** Responses carried `X-Powered-By: Express`.
- **How discovered:** Test T2.5c.
- **Possible impact:** Low. It helps an attacker choose framework-specific attacks.
- **Corrective action:** Header disabled.

## 4. Remaining limitations

These are known and were not changed:
- **Serverless hosting:** on Vercel the database is temporary and separate for each instance, and the login limit is held in memory. Logout revocation and rate limiting are therefore reliable only on a single long-running server. A shared database would be needed to fix this.
- **Files:** only the file name is sent to the server; the file itself is never uploaded. Type and size are checked in the browser, and the server checks the name's extension. Real uploads would need server-side content and size checks.
- **Token storage:** the token is in `sessionStorage`, so a script injection, if one existed, could read it. None was found.
- **Offline logout:** if the server cannot be reached during logout, the browser is cleared but the token is not revoked.
- **Database in the repository:** `backend/shebuilds.db` is committed to Git. It should hold demo data only.

## 5. Before deploying

Set these in the Vercel project's environment variables **before** pushing the changes. Without `JWT_SECRET` the deployed API will not start.

- `JWT_SECRET`: a new random value of at least 32 characters. Generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `DEMO_PASSWORD`: needed only if you want to sign in to the demo accounts on the live site.

## 6. Final demonstration (Task 4)

Both members should run this themselves. The split below is a suggestion.

**Setup:** restart the backend so it loads the new code (`cd backend`, `npm start`), then `npm run dev` in the project folder.

**Radia Shehzad: Module 1, Listings**
1. As Zara (customer), open Create Listing: access is denied (screenshot 06).
2. As Fatima (seller), submit the form empty, then with a negative price (screenshots 13 and 14).
3. Select an unsupported file and a file over 2 MB.
4. Explain W4, W5, W6 and W7, showing the before and after screenshot of the login page.

**Hareem Hamid: Module 2, Inquiries**
1. Send `<img src=x onerror=alert(1)>` as an inquiry: it appears as text (screenshot 09).
2. Run `npm run test:security` and point out T1.4 (other users' records).
3. Enter a wrong password six times (screenshot 05).
4. Explain W1, W2 and W3, comparing the before and after screenshot 11.

**To show the original behaviour:** compare the `before` and `after` folders, or open commit `10de4d2` in a separate copy.
