ALTER TABLE "player_titles_to_user" RENAME COLUMN "deck_id" TO "player_title_id";--> statement-breakpoint
ALTER TABLE "player_titles_to_user" RENAME CONSTRAINT "player_titles_to_user_deck_id_player_titles_id_fk" TO "player_titles_to_user_player_title_id_player_titles_id_fk";
