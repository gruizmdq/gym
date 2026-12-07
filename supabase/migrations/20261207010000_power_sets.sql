-- Power blocks (contrast complexes): their sets check speed instead of tempo, and box jumps
-- log the box height. tempo_ok is null in a power set; speed_ok and height are null in the
-- rest. The sets before this have tempo and no speed or height: nothing to fill in.
alter table public.sets alter column tempo_ok drop not null;
alter table public.sets add column speed_ok boolean;
alter table public.sets add column height numeric;
