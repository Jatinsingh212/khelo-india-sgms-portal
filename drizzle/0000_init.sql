CREATE TABLE "accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"mobile" text,
	"office" text,
	"desks" text[],
	"password_hash" text,
	"registration_id" text,
	"demo" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_sign_in_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "application_agreements" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_agreements_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_claims" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"label" text,
	"status" text,
	"amount" numeric,
	"approved" numeric,
	"filed_at" timestamp with time zone,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_claims_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_conditions" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_conditions_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_documents" (
	"application_id" text NOT NULL,
	"position" integer NOT NULL,
	"list" text NOT NULL,
	"name" text,
	"file_name" text,
	"size" integer,
	"file_key" text,
	"flagged" boolean DEFAULT false NOT NULL,
	"comment" text,
	"versions" jsonb,
	CONSTRAINT "application_documents_application_id_list_position_pk" PRIMARY KEY("application_id","list","position")
);
--> statement-breakpoint
CREATE TABLE "application_history" (
	"application_id" text NOT NULL,
	"seq" integer NOT NULL,
	"at" timestamp with time zone,
	"actor" text,
	"role" text,
	"action" text,
	"remarks" text,
	"saved_by" uuid,
	"saved_desk" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "application_history_application_id_seq_pk" PRIMARY KEY("application_id","seq")
);
--> statement-breakpoint
CREATE TABLE "application_inspections" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"date" text,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_inspections_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_letters" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"kind" text,
	"issued_at" timestamp with time zone,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_letters_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_recoveries" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"amount" numeric,
	"status" text,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_recoveries_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_releases" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"amount" numeric,
	"pfms" text,
	"release_date" text,
	"by" text,
	"at" timestamp with time zone,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_releases_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_reports" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"period" text,
	"at" timestamp with time zone,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_reports_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_requests" (
	"application_id" text NOT NULL,
	"item_id" text NOT NULL,
	"kind" text,
	"status" text,
	"data" jsonb NOT NULL,
	CONSTRAINT "application_requests_application_id_item_id_pk" PRIMARY KEY("application_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "application_returns" (
	"application_id" text NOT NULL,
	"round" integer NOT NULL,
	"returned_at" timestamp with time zone,
	"returned_by" text,
	"remarks" text,
	"answered_at" timestamp with time zone,
	"answer" text,
	CONSTRAINT "application_returns_application_id_round_pk" PRIMARY KEY("application_id","round")
);
--> statement-breakpoint
CREATE TABLE "application_rule_checks" (
	"application_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"by" text,
	"at" timestamp with time zone,
	"note" text,
	"data" jsonb,
	CONSTRAINT "application_rule_checks_application_id_rule_id_pk" PRIMARY KEY("application_id","rule_id")
);
--> statement-breakpoint
CREATE TABLE "applications" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"stage" text NOT NULL,
	"deficiency" boolean DEFAULT false NOT NULL,
	"resubmit_count" integer DEFAULT 0 NOT NULL,
	"applicant_account" uuid,
	"applicant_email" text NOT NULL,
	"registration_id" text,
	"entity_name" text,
	"score" numeric,
	"submitted_at" timestamp with time zone,
	"accepted_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"lapsed_at" timestamp with time zone,
	"record" json NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"account_id" uuid,
	"session_id" uuid,
	"office" text,
	"desk" text,
	"action" text NOT NULL,
	"target" text,
	"outcome" text NOT NULL,
	"detail" jsonb,
	"ip" text
);
--> statement-breakpoint
CREATE TABLE "call_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"code" text,
	"what" text,
	"by" text,
	"entry" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calls" (
	"code" text PRIMARY KEY NOT NULL,
	"opens" text,
	"closes" text,
	"ref" text,
	"record" json NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "counters" (
	"key" text PRIMARY KEY NOT NULL,
	"value" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "files" (
	"key" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"size" integer NOT NULL,
	"type" text NOT NULL,
	"sha256" text NOT NULL,
	"store" text NOT NULL,
	"path" text NOT NULL,
	"last_modified" text,
	"uploaded_by_account" uuid,
	"uploaded_by_session" uuid,
	"application_id" text,
	"registration_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "incubator_decisions" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text,
	"email" text,
	"record" json NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "otp_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mobile" text NOT NULL,
	"code_hash" text NOT NULL,
	"tries" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" text PRIMARY KEY NOT NULL,
	"entity" text NOT NULL,
	"kind" text NOT NULL,
	"pan" text NOT NULL,
	"cin" text,
	"state" text NOT NULL,
	"signatory" text NOT NULL,
	"designation" text NOT NULL,
	"email" text NOT NULL,
	"mobile" text NOT NULL,
	"status" text NOT NULL,
	"remarks" text,
	"record" json NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"submitted_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"account_id" uuid,
	"pending_mobile" text,
	"office" text,
	"desk" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip" text,
	"user_agent" text
);
--> statement-breakpoint
CREATE UNIQUE INDEX "accounts_email_uq" ON "accounts" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "accounts_mobile_ix" ON "accounts" USING btree ("mobile");--> statement-breakpoint
CREATE INDEX "applications_applicant_ix" ON "applications" USING btree ("applicant_account");--> statement-breakpoint
CREATE INDEX "applications_stage_ix" ON "applications" USING btree ("stage");--> statement-breakpoint
CREATE INDEX "applications_code_ix" ON "applications" USING btree ("code");--> statement-breakpoint
CREATE INDEX "audit_target_ix" ON "audit_log" USING btree ("target");--> statement-breakpoint
CREATE INDEX "audit_at_ix" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "files_uploader_ix" ON "files" USING btree ("uploaded_by_account");--> statement-breakpoint
CREATE INDEX "files_session_ix" ON "files" USING btree ("uploaded_by_session");--> statement-breakpoint
CREATE INDEX "files_app_ix" ON "files" USING btree ("application_id");--> statement-breakpoint
CREATE INDEX "files_name_ix" ON "files" USING btree ("name","size");--> statement-breakpoint
CREATE INDEX "otp_mobile_ix" ON "otp_codes" USING btree ("mobile","created_at");--> statement-breakpoint
CREATE INDEX "registrations_mobile_ix" ON "registrations" USING btree ("mobile");--> statement-breakpoint
CREATE INDEX "registrations_email_ix" ON "registrations" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "registrations_status_ix" ON "registrations" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "sessions_token_uq" ON "sessions" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "sessions_account_ix" ON "sessions" USING btree ("account_id");