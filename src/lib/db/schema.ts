/* The portal's tables (PostgreSQL 17, the same version as Amazon RDS). Changes are made only by migrations
   (npm run db:generate, then npm run db:migrate). Every table starts empty: there is no sample data.

   Stage 1: the Version 3 screens keep each application, registration and call as one record (record, json: kept
   word for word, in the same order, exactly as the browser kept it). The server checks every change, then copies the parts into their own tables (documents,
   history, returns, rule checks, letters, claims, releases and the rest), so they can be read and reported on. */
import { sql } from 'drizzle-orm';
import { customType } from 'drizzle-orm/pg-core';
import {
  pgTable, text, uuid, integer, boolean, timestamp, json, jsonb, bigserial, numeric, primaryKey, index, uniqueIndex
} from 'drizzle-orm/pg-core';

const at = (name: string) => timestamp(name, { withTimezone: true });
const created = () => at('created_at').notNull().defaultNow();

/* ---------- people ---------- */

/* applicants and officials; an email address belongs to one account only */
export const accounts = pgTable('accounts', {
  id: uuid('id').primaryKey().defaultRandom(),
  kind: text('kind').notNull(),                          // applicant | official
  name: text('name').notNull(),
  email: text('email').notNull(),
  mobile: text('mobile'),
  office: text('office'),                                // officials: pma | department
  desks: text('desks').array(),                          // officials: the desks they may use
  passwordHash: text('password_hash'),                   // officials, when DEMO_MODE is off
  registrationId: text('registration_id'),               // applicants: their verified registration
  demo: boolean('demo').notNull().default(false),        // the one-click demonstration accounts
  active: boolean('active').notNull().default(true),
  createdAt: created(),
  lastSignInAt: at('last_sign_in_at')
}, t => [
  uniqueIndex('accounts_email_uq').on(sql`lower(${t.email})`),
  index('accounts_mobile_ix').on(t.mobile)
]);

/* the entity's registration, verified or returned by the PMA */
export const registrations = pgTable('registrations', {
  id: text('id').primaryKey(),                           // KISGMS/REG/2026-27/0001
  entity: text('entity').notNull(),
  kind: text('kind').notNull(),
  pan: text('pan').notNull(),
  cin: text('cin'),
  state: text('state').notNull(),
  signatory: text('signatory').notNull(),
  designation: text('designation').notNull(),
  email: text('email').notNull(),
  mobile: text('mobile').notNull(),
  status: text('status').notNull(),                      // pending | verified | returned
  remarks: text('remarks'),
  record: json('record').notNull(),
  version: integer('version').notNull().default(1),
  submittedAt: at('submitted_at').notNull(),
  updatedAt: at('updated_at').notNull().defaultNow()
}, t => [
  index('registrations_mobile_ix').on(t.mobile),
  index('registrations_email_ix').on(sql`lower(${t.email})`),
  index('registrations_status_ix').on(t.status)
]);

/* ---------- sign-in ---------- */

/* one-time passwords: only a scrambled copy is kept; 5 minutes; 3 tries */
export const otpCodes = pgTable('otp_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  mobile: text('mobile').notNull(),
  codeHash: text('code_hash').notNull(),
  tries: integer('tries').notNull().default(0),
  createdAt: created(),
  expiresAt: at('expires_at').notNull(),
  usedAt: at('used_at')
}, t => [index('otp_mobile_ix').on(t.mobile, t.createdAt)]);

/* sessions live in the database, so more than one copy of the app can run (AWS) */
export const sessions = pgTable('sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  tokenHash: text('token_hash').notNull(),
  accountId: uuid('account_id'),
  pendingMobile: text('pending_mobile'),                 // a number proved by OTP that is not yet signed in
  office: text('office'),
  desk: text('desk'),
  createdAt: created(),
  lastSeenAt: at('last_seen_at').notNull().defaultNow(),
  expiresAt: at('expires_at').notNull(),
  ip: text('ip'),
  userAgent: text('user_agent')
}, t => [uniqueIndex('sessions_token_uq').on(t.tokenHash), index('sessions_account_ix').on(t.accountId)]);

/* ---------- Calls for Proposals and incubators ---------- */

export const calls = pgTable('calls', {
  code: text('code').primaryKey(),                       // Sub-component, 1.1 to 2.4
  opens: text('opens'),
  closes: text('closes'),
  ref: text('ref'),
  record: json('record').notNull(),
  updatedAt: at('updated_at').notNull().defaultNow(),
  updatedBy: uuid('updated_by')
});

export const callLog = pgTable('call_log', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  at: at('at').notNull(),
  code: text('code'),
  what: text('what'),
  by: text('by'),
  entry: jsonb('entry').notNull()
});

export const incubatorDecisions = pgTable('incubator_decisions', {
  id: text('id').primaryKey(),
  status: text('status'),
  email: text('email'),
  record: json('record').notNull(),
  updatedAt: at('updated_at').notNull().defaultNow()
});

/* ---------- files ---------- */

/* every uploaded file; the bytes are in the file store (a folder on this PC, Amazon S3 on AWS, R2 or the table below
   on Cloudflare) */
export const files = pgTable('files', {
  key: text('key').primaryKey(),
  name: text('name').notNull(),
  size: integer('size').notNull(),
  type: text('type').notNull(),
  sha256: text('sha256').notNull(),
  store: text('store').notNull(),                        // local | s3 | r2 | db
  path: text('path').notNull(),
  lastModified: text('last_modified'),
  uploadedByAccount: uuid('uploaded_by_account'),
  uploadedBySession: uuid('uploaded_by_session'),
  applicationId: text('application_id'),
  registrationId: text('registration_id'),
  createdAt: created()
}, t => [
  index('files_uploader_ix').on(t.uploadedByAccount),
  index('files_session_ix').on(t.uploadedBySession),
  index('files_app_ix').on(t.applicationId),
  index('files_name_ix').on(t.name, t.size)
]);

/* the bytes of uploaded files, when the file store is the database (FILE_STORE=db: the Cloudflare test address, while
   no R2 bucket is in use) */
const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });
export const fileBytes = pgTable('file_bytes', {
  path: text('path').primaryKey(),
  bytes: bytea('bytes').notNull(),
  createdAt: created()
});

/* ---------- applications ---------- */

export const applications = pgTable('applications', {
  id: text('id').primaryKey(),                           // KISM-1.1-0001
  code: text('code').notNull(),
  stage: text('stage').notNull(),
  deficiency: boolean('deficiency').notNull().default(false),
  resubmitCount: integer('resubmit_count').notNull().default(0),
  applicantAccount: uuid('applicant_account'),
  applicantEmail: text('applicant_email').notNull(),
  registrationId: text('registration_id'),
  entityName: text('entity_name'),
  score: numeric('score'),
  submittedAt: at('submitted_at'),
  acceptedAt: at('accepted_at'),
  closedAt: at('closed_at'),
  lapsedAt: at('lapsed_at'),
  record: json('record').notNull(),
  /* the last workflow step taken (its name, who took it and when): the saves that finish a step must come from the same person, soon after */
  lastStep: json('last_step'),
  version: integer('version').notNull().default(1),
  updatedAt: at('updated_at').notNull().defaultNow()
}, t => [
  index('applications_applicant_ix').on(t.applicantAccount),
  index('applications_stage_ix').on(t.stage),
  index('applications_code_ix').on(t.code)
]);

/* reference numbers are given out by the server, one after another */
export const counters = pgTable('counters', {
  key: text('key').primaryKey(),
  value: integer('value').notNull()
});

export const applicationDocuments = pgTable('application_documents', {
  applicationId: text('application_id').notNull(),
  position: integer('position').notNull(),
  list: text('list').notNull(),                          // docs | docs-more (the other files of a document) | other
  name: text('name'),
  fileName: text('file_name'),
  size: integer('size'),
  fileKey: text('file_key'),
  flagged: boolean('flagged').notNull().default(false),
  comment: text('comment'),
  versions: jsonb('versions')
}, t => [primaryKey({ columns: [t.applicationId, t.list, t.position] })]);

/* every action on an application: never edited or deleted */
export const applicationHistory = pgTable('application_history', {
  applicationId: text('application_id').notNull(),
  seq: integer('seq').notNull(),
  at: at('at'),
  actor: text('actor'),
  role: text('role'),
  action: text('action'),
  remarks: text('remarks'),
  savedBy: uuid('saved_by'),
  savedDesk: text('saved_desk'),
  savedAt: created()
}, t => [primaryKey({ columns: [t.applicationId, t.seq] })]);

/* each return to the applicant (at most 2) and the applicant's answer */
export const applicationReturns = pgTable('application_returns', {
  applicationId: text('application_id').notNull(),
  round: integer('round').notNull(),
  returnedAt: at('returned_at'),
  returnedBy: text('returned_by'),
  remarks: text('remarks'),
  answeredAt: at('answered_at'),
  answer: text('answer')
}, t => [primaryKey({ columns: [t.applicationId, t.round] })]);

export const applicationRuleChecks = pgTable('application_rule_checks', {
  applicationId: text('application_id').notNull(),
  ruleId: text('rule_id').notNull(),
  by: text('by'),
  at: at('at'),
  note: text('note'),
  data: jsonb('data')
}, t => [primaryKey({ columns: [t.applicationId, t.ruleId] })]);

/* ---------- after approval ---------- */

const child = (name: string, extra: Record<string, any> = {}) => pgTable(name, {
  applicationId: text('application_id').notNull(),
  itemId: text('item_id').notNull(),
  ...extra,
  data: jsonb('data').notNull()
}, t => [primaryKey({ columns: [t.applicationId, t.itemId] })]);

export const applicationLetters = child('application_letters', { kind: text('kind'), issuedAt: at('issued_at') });
export const applicationAgreements = child('application_agreements');
export const applicationConditions = child('application_conditions');
export const applicationClaims = child('application_claims', {
  label: text('label'), status: text('status'), amount: numeric('amount'), approved: numeric('approved'), filedAt: at('filed_at')
});
export const applicationReleases = child('application_releases', {
  amount: numeric('amount'), pfms: text('pfms'), releaseDate: text('release_date'), by: text('by'), at: at('at')
});
export const applicationRecoveries = child('application_recoveries', { amount: numeric('amount'), status: text('status') });
export const applicationRequests = child('application_requests', { kind: text('kind'), status: text('status') });
export const applicationReports = child('application_reports', { period: text('period'), at: at('at') });
export const applicationInspections = child('application_inspections', { date: text('date') });

/* ---------- audit ---------- */

/* every change the server accepts or refuses */
export const auditLog = pgTable('audit_log', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  at: created(),
  accountId: uuid('account_id'),
  sessionId: uuid('session_id'),
  office: text('office'),
  desk: text('desk'),
  action: text('action').notNull(),
  target: text('target'),
  outcome: text('outcome').notNull(),                    // done | refused
  detail: jsonb('detail'),
  ip: text('ip')
}, t => [index('audit_target_ix').on(t.target), index('audit_at_ix').on(t.at)]);
