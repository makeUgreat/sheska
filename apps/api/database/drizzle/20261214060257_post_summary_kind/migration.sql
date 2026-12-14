ALTER TABLE "post_summaries" ADD COLUMN "kind" text NOT NULL DEFAULT 'informative';--> statement-breakpoint
ALTER TABLE "post_summaries" ALTER COLUMN "kind" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "post_summaries" DROP CONSTRAINT "post_summaries_pkey";--> statement-breakpoint
ALTER TABLE "post_summaries" ADD PRIMARY KEY ("post_id","kind");
