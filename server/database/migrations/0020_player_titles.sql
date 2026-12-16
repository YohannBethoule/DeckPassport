CREATE TABLE "player_titles_to_user" (
	"deck_id" integer NOT NULL,
	"user_id" text
);
--> statement-breakpoint
CREATE TABLE "player_titles" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"label" text,
	"slug" text
);
--> statement-breakpoint
ALTER TABLE "player_titles_to_user" ADD CONSTRAINT "player_titles_to_user_deck_id_player_titles_id_fk" FOREIGN KEY ("deck_id") REFERENCES "public"."player_titles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_titles_to_user" ADD CONSTRAINT "player_titles_to_user_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "player_title_to_user_player_title_id_idx" ON "player_titles_to_user" USING btree ("deck_id");--> statement-breakpoint
CREATE UNIQUE INDEX "player_title_to_user_player_user_id_idx" ON "player_titles_to_user" USING btree ("user_id");