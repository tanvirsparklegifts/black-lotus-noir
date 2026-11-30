-- Keep the unique constraint index created with game_saves and remove the duplicate manual index.
drop index if exists public.game_saves_user_slot_unique;
