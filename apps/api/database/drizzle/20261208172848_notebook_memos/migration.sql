CREATE TABLE "memos" (
	"id" text PRIMARY KEY,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
