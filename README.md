# Khelo India SGMS portal: Next.js version

Version 3 of the portal, with a server and a PostgreSQL database. Built in stages (see "Next.js Version Plan.docx").
This is stage 1: the Version 3 screens, unchanged in look, now keep everything on the server.

A push to `main` on GitHub publishes the website by itself (see "On Cloudflare"): only checked work goes to `main`.

## Run it on this PC

Needs Node.js 22 or later. Nothing else is installed in Windows: the database (PostgreSQL 17) comes with the packages.

```
npm install
npm run dev
```

Then open http://localhost:3000. The first run prepares the database in `.data/postgres` (about a minute) and
makes `.env` from `.env.example`. Ctrl+C stops the portal and the database.

The portal starts empty: no sample applications, accounts or incubators.

## Settings (.env)

| Setting | On this PC | On AWS later |
|---|---|---|
| `DATABASE_URL` | the local database | Amazon RDS for PostgreSQL |
| `DB_EMBEDDED` | `true` | `false` |
| `DB_SSL` | `false` | `true` |
| `DEMO_MODE` | `true`: the OTP is shown on the screen and officials sign in with one click, as on the live Version 3 | `false` |
| `OTP_SENDER` | `demo` | `sms` (AWS End User Messaging, with `SMS_ORIGIN`, `SMS_DLT_ENTITY_ID`, `SMS_DLT_TEMPLATE_ID`) or `ses` (Amazon SES email to the registered address, with `SES_FROM`) |
| `FILE_STORE` | `local`: uploads in `storage/uploads` | `s3`, with `S3_BUCKET` and `AWS_REGION=ap-south-1` |
| `SESSION_IDLE_MINUTES` | 30 | 30 |
| `MAX_UPLOAD_MB` | 10 | 10 |

With `DEMO_MODE=false`, officials sign in with their own accounts. Add one (the password is asked for, not typed in
the command):

```
npm run official:add -- --email officer@example.gov.in --name "Officer Name" --office pma
npm run official:add -- --email officer@example.gov.in --name "Officer Name" --office department --desks decision,letters
```

## Other commands

| Command | What it does |
|---|---|
| `npm run import:v3` | Brings the Version 3 page in again from `../html version of portal` (after a change to Version 3). It reads that folder and never changes it. **Do not run it any more:** it would overwrite every change made to the screens since 18 Dec 2026. |
| `npm run db:migrate` | Brings the database up to date (also done by `npm run dev`). |
| `npm run db:generate` | Makes a new migration after a change to `src/lib/db/schema.ts`. |
| `npm run check` | Checks that no file has a long dash, and checks the code's types. |
| `npm run build`, `npm start` | The production build (`.next/standalone`, for Amplify or a container). |

## On Cloudflare (live at https://india-sgms-next.ir-module.workers.dev)

The same program runs as a Cloudflare Worker (Worker `india-sgms-next`, settings in `wrangler.jsonc`). OpenNext turns
the Next.js build into the Worker. Deployed 18 Dec 2026; the HTML Version 3 Worker was then deleted at the owner's word.

- Database: PostgreSQL on Neon (`india-sgms-next-db`, Singapore), made through Vercel's Neon integration and held by
  an empty Vercel project `india-sgms-next` (nothing is deployed there). The Worker reaches it through Cloudflare
  Hyperdrive (query caching off). Each request opens its own small pool and closes it when it is answered (src/lib/db).
- Files: kept in the database, in the table file_bytes (FILE_STORE=db), as R2 is not turned on. To use R2 later, see
  the note in wrangler.jsonc.
- The page and the rules are built into the program (src/lib/page-html.generated.ts, made by scripts/embed-page.mjs;
  legacy/rules.json imported), because a Worker cannot read project files when it runs.

Once: put the Neon connection string (the direct one, not the pooled one) in `.env.cloudflare` as
`DATABASE_URL=postgresql://...`; this file stays on this PC. Then:

    npm run cf:migrate       the tables in the cloud database (also after a release that adds a migration)
    npm run cf:hyperdrive    the Hyperdrive link; its id goes into wrangler.jsonc (already made)

The Worker is connected with the GitHub repository (Cloudflare, Worker `india-sgms-next`, Settings, Builds): every push
to `main` is built there with `npm run cf:build` and published with `npx opennextjs-cloudflare deploy` (since 24 Dec 2026;
about two minutes). A build that fails leaves the website as it is. Other branches are not built. The build does not change
the database: when a release brings a new file in `drizzle`, run `npm run cf:migrate` before the push. To go back to an
earlier version: Worker `india-sgms-next`, Deployments, choose the version, Rollback.

By hand, without GitHub: `npm run cf:deploy`. To try the Worker on this PC first: `npm run db:start` in one window, then
`npm run cf:build` and, in another, set CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false and
CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE=postgres://sgms:sgms@127.0.0.1:54329/sgms and run
`npx wrangler dev --local`.

## How it fits together

- `legacy/page.html` and `public/legacy/`: the Version 3 page, its styles and scripts, made by `npm run import:v3`.
  The import changes the page only where it must talk to the server; each change is listed in
  `scripts/import-v3.mjs`, and the import stops if Version 3 has changed in one of those places.
- `public/legacy/css/desk-….css` and `public/legacy/js/desk-js-….js`: the dashboards with the side menu and the page of an
  opened application (23 Dec 2026). The files in `public/legacy` are kept by browsers for a year, so each carries the first
  12 characters of the sha256 of its content in its name; after a change, give it the new name and write that into
  `legacy/page.html`.
- `legacy/rules.json`: Version 3's own rule data (each Sub-component's rules, evaluation matrix and limits, and who
  may apply), taken from the page by the import, for the server's checks.
- `public/sgms/bridge.js`: runs first in the page. The screens still read and write their records as before; the
  bridge gives them what the server sent for the person signed in, and sends every change to the server first.
  The few saves the screens make for one step are sent together. A change the server refuses is not kept, the
  screen says why in English and Hindi, and the page loads again as the server holds it. A step after approval that is
  refused, or does not get through, keeps its filled form and files on the screen with the reason above the button; one
  that was saved although the answer was lost is recognised and not sent twice. A step counts for the desk of the page on
  which the button was pressed, also when the same sign-in stands at another desk in a second window (`atDeskOf` in
  `src/lib/auth.ts`). Files chosen in the steps after approval (evidence, claim documents, reports and the rest) are sent
  to the server as they are taken.
- `src/app/route.ts`: serves the page with only the data the person signed in may see. `src/lib/applicant-view.ts`: the
  applicant's copy of an application, without the marks, reasons and remarks of the offices. `src/lib/zones.ts`: the
  designated zones, which an applicant for 1.2 chooses from.
- `src/app/api/`: sign-in (OTP, desks, official password, sign-out), saving records, files, health check.
- `src/lib/sync.ts`: the server's checks on every save. `src/lib/steps.ts`: the steps of the workflow and Version 3's
  rules for each (stage 2). `src/lib/life.ts`: the steps after approval (stage 2, part 2), with 1.1; each other
  Sub-component's own after-approval rules are in `src/lib/life-1.2.ts` and the rest, loaded by `src/lib/life-all.ts`.
  `src/lib/clean.ts`: Version 3's cleaning of typed text, applied to every record the server keeps.
  `src/lib/v3words.ts`: Version 3's own rewording of some history lines (1.3, 2.1, 2.3). `src/lib/otp-send.ts`: sends the OTP by SMS or email. `src/lib/project.ts`: copies each application into its own
  tables (documents, history, returns, rule checks, letters, conditions, claims, releases, recoveries, requests,
  reports, inspections). `src/lib/db/schema.ts`: the tables. `drizzle/`: the migrations.

## What the server checks (stage 1)

- Only people signed in save. An applicant sees and changes only their own applications and registration; officials
  act only from their own office's desks.
- Application numbers and registration numbers are given out by the server, one after another.
- The reference number, Sub-component, applicant and registration of an application never change.
- Scrutiny moves an application only to Appraisal, the Department's Decision desk or rejection; Appraisal only to
  Decision; Decision only to sanction, rejection or back to Appraisal (an additional zone of 1.1: back to Scrutiny).
- An applicant answers a return at most twice and cannot move the application or change what officials record
  (score, rule checks). Officials cannot change what the applicant gave.
- The history is only added to (the newest line may gain the amount the screens add to it at once). Version 3's own
  rewording of older lines as its page loads (1.3, 2.1 and 2.3) is not taken for a change.
- Records are kept as the screens read them: Version 3 turns < > " ' and ` in typed text into look-alike characters
  whenever it reads a record, so the server does the same to everything it keeps. Otherwise a name such as
  "D'Souza" would look changed at the next save and the step would be refused.
- A record changed meanwhile at another desk is not overwritten: the page loads the latest.
- Registrations: the same checks and messages as the page, again on the server; the three PDFs must have reached
  the server. Only the PMA's verification desk verifies or returns them.
- Uploads: PDF, PNG or JPEG by their content (not their name), at most 10 MB; files open only for those allowed.
- No sample records are kept. Applications are deleted only in the demonstration ("Clear all applications", which
  deletes them on the server).

## What the server checks (stage 2, part 1: up to the Department's decision)

Every save of an application must be one step of the workflow, taken by the right person, at the right desk and
stage, changing only what that step changes. The messages are Version 3's own, in English and Hindi.

- Apply: the Call for Proposals of the Sub-component is open (with `DEMO_MODE=false`, a call the Department has set
  is needed; in the demonstration applications are taken whatever the dates, as the page says); the registered kind of
  entity may apply for it; every document is uploaded; for 1.2, the zone is a designated one; for 2.1, the claim comes
  within three months of the certificate's date of issue, the last day included (the same day three months later, or the
  last day of a shorter month).
- Scrutiny: admit, return for deficiency (with remarks), reject at preliminary scrutiny (with remarks), mark a
  document. Officials only mark documents; the applicant's files stay as they were.
- Marking documents (the PMA's Scrutiny and Appraisal desks): a mark needs a comment and a resubmission left; it can
  be taken away. Marked documents go to the applicant with the return, one history line each, then the return line.
  Nothing moves on while documents are marked.
- The applicant's answer to a return: at most twice, with a comment; a replaced file stays listed among the
  document's versions.
- Appraisal: a return needs a resubmission left ("Both resubmissions are used"); the marks of the evaluation matrix
  are all given, within their maximum, with the minimum reached unless rejection is recommended; the amount is within
  the Guidelines (for example, 1.4: at most half the approved eligible project cost); the investment accepted for 1.2
  reaches the minimum (lower for products under HS 9506); no amount with a deferment or rejection.
- Decision: no deferment; no approval after a recommendation of rejection or below the minimum score; the amount
  again within the Guidelines; remarks for conditions, rejection or sending back.
- One step per save. The screens' follow-up saves for that step (amount, marks, checks, after-approval record) are
  accepted only from the same person within 15 minutes of the step, by the server's own clock.
- Dates and times follow the person's own computer, as in Version 3. A time written with a step is accepted whatever
  that computer's clock says (only its form is checked; the server's audit log keeps the true time of every save).
  "Today" is the day on that computer: a date is accepted when it is right in some time zone from UTC-12 to UTC+14
  (so "not in the future" means not after today at UTC+14). The same rule decides whether a call is open, whether
  the period for acceptance is over, when a lapse may be recorded, and the year in a letter's number.
- After approval, only the after-approval record changes, one step at a time (part 2, below).
- 1.1: an additional zone (Clause 12) goes from the Department's verification straight to the decision (12.2), and
  is decided without marks. Sent back, it returns to the desk that verified it.
- 2.2: the strands' own rules (Centre of Excellence, Research with ANRF, Testing Laboratory, Skill Development): the
  marks where the strand has them, the referral to the Ministry of Textiles (21.2), the amounts of each strand, and
  at most two Centres of Excellence approved (15.2).
- Every history line is written as the screens write it, in the signed-in person's own name (an applicant's answer to
  a return may carry the name on the application). The newest line may gain words only from the person who wrote it.

## What the server checks (stage 2, part 2: after approval)

Done for every Sub-component that has applications: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2 and 2.3. The shared steps are in
`src/lib/life.ts` (with 1.1); each other Sub-component's own rules are in `src/lib/life-<code>.ts` (for example 1.2's
claim formula (29.3), 1.3's Performance Year claims, 2.3's two agreements and the Project Lead's letter). Each save
takes one step after approval, by the person and desk Version 3 allows, when it is due, and changes nothing but that
step (the record before the step, with only that step's change, must be the record saved). The history line and
every trail entry must match the step, in the signed-in person's name. The messages are Version 3's own, in English
and Hindi; where a box is left empty, the step's own words ("Add the reasons.", "Add your response." and so on).

The steps below are those of 1.1; the other Sub-components follow the same pattern with their own letters,
agreements, conditions, claim documents, chains and limits.

- Letters: the portal keeps none. The Department sends the Approval Letter or the Sanction Order itself. The Letters desk or
  the Decision desk ticks that it has been sent, in order, each only when due; the day of the tick is its day, the next steps
  open, and the tick is not taken back. The applicant sees the approval from the day of the decision, and that the letter is
  issued. A file with a letter is refused, and one uploaded before 30 December 2026 is not given to the applicant. The Approval Letter may name the
  zone; no other zone on the register may have that name. The Sanction Order only after Clause 25 assistance is
  sanctioned, and, where the decision altered the scope or cost, only after the revised statements (14.1).
- Clause 25 assistance (a request): not for an additional zone (12.3); one at a time and once only; the Detailed
  Project Report is uploaded; the Department examines it, then Appraisal, then the Decision desk, each only in turn;
  the amount is at most 60% of the approved eligible project cost (17.1).
- Revised statements: the applicant uploads all three, only when asked for.
- Conditions precedent: the applicant uploads evidence only after the Sanction Order (14.2); the Letters and releases
  desk verifies it or returns it with remarks.
- Agreements (1.2, 1.4, 2.2, 2.3): the applicant uploads the signed copy; the Letters and releases desk records its
  execution, or returns it with remarks, and the applicant uploads another. A returned copy stays on the record
  (`earlier`) with its remarks. Nothing changes once the execution is recorded, and nothing is released before that.
- Claims: filed by the applicant only once the letters are issued and the instalment is due; within the balance of
  the sanction; the required documents. Each desk of the chain (the PMA's verification desk, then the Letters and
  releases desk) acts only in turn. The amount admitted is more than zero, not more than claimed or the balance, with
  remarks if reduced. A returned claim is answered by the applicant without changing the amount.
- 1.2, an Expansion Project: the Department records the net sales of the Base Year with the letter that communicates the
  baseline, and can correct them. They are taken off the net sales of every claim. A figure corrected because it was
  wrong counts for every year; one raised because a product was added counts from the financial year after the approval
  of that product (8.13). What was paid before a correction stays. Too little is made up by the next claim. Too much is
  named to the Department, which recovers it: the form asks what a recovery is for, and only one for the Base Year figure
  (`base` on the recovery: how much of it) is left out of the next claim. The project can be closed only after that. An
  approved claim on which nothing is due any more goes back from the Letters desk to the AMC.
- Releases (the Letters and releases desk): only an admitted claim, with every letter issued and the conditions
  verified; a PFMS reference not used for any other release (spaces and capitals ignored); a date neither in the future
  nor before the claim; not more than the amount admitted or the balance.
- Reports (the applicant, of the kinds the screen offers) and their review (the PMA's verification desk or the Letters
  and releases desk); inspections (the same desks), dated no later than today.
- Other requests: only the kinds the screen offers; each desk of the chain in turn; remarks to decline or return.
- Recoveries (the Letters and releases desk): not more than released and not already under recovery; a due date;
  the applicant's refund needs a transaction reference not used for another refund; the desk confirms receipt.
- Closure (the Letters and releases desk): only when the project may close, with verification remarks, and with no
  claim, recovery, request or report review open. Nothing can be done after closure.
- Every file named in a step must have reached the server, sent by the person taking the step, under the name and
  size the server gave back.
- Dates are real calendar days; a changed entry must stay a record (a save that breaks one is refused, not a server
  error).
- Typed boxes are kept to what the screens' boxes take, trimmed, for every Sub-component: remarks, notes, findings,
  summaries and reasons 2,000 characters; agreement reference 80; PFMS reference 40; report period 60; refund
  transaction reference 30; the 1.1 zone name 120.
- A PFMS or refund reference already used is refused before the date and amount are checked, in Version 3's order.
- "Upload: <document>." gives the document's Hindi name where Version 3 has one (1.2 and 1.3).

Corrected against the latest Guidelines (18 Dec 2026), where a flow of Version 3 could not be finished. The same
corrections are on the screens here (public/legacy/js); the HTML version needs them too.
- 1.4: a claim before the Final instalment must leave part of the sanction for the Final, which comes with the
  completion documents (27.4(iii), 30.1).
- 2.2 Skill development: the sanction is the total of the amounts approved per head to 4 decimals (41.4), so the last
  instalment fits.
- 2.3: the Project Lead's letter of acceptance (8.2) is uploaded and kept, and opens from the Letters section.
- 2.3: the Decision desk approves an extension of the 60-day acceptance period (23.2) to a date it enters: after the
  present last day for acceptance and not before today. Acceptance is then open until that day; the lapse can be
  recorded only after it. The screens show the extended last day.
- 2.1: a part release is left as it is: 18.3 lets the Department reduce a release.

How this was tested: every Sub-component was taken from application to closure through the real screens, and every
save the screens made (about 600) was recorded and replayed through the server's checks: all are accepted. Direct tests
(about 2,000 cases) check the refusals. After the corrections above, two recorded 2.3 saves made by the old screens
are refused (an extension approved with no date; a letter not kept); both steps were redone on the corrected screens.
