DROP INDEX "post_views_post_id_ip_viewed_at_idx";--> statement-breakpoint
CREATE INDEX "post_views_post_id_ip_viewed_at_idx" ON "post_views" ("post_id","ip","viewed_at" DESC);--> statement-breakpoint
DROP INDEX "post_views_post_id_viewed_at_id_idx";--> statement-breakpoint
CREATE INDEX "post_views_post_id_viewed_at_id_idx" ON "post_views" ("post_id","viewed_at" DESC,"id" DESC);