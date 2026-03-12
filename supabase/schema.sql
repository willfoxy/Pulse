-- Enable PostGIS for geospatial queries
create extension if not exists postgis;

-- Users table (minimal, privacy-first)
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  anonymous_name text not null,
  visibility_mode text not null default 'visible' check (visibility_mode in ('visible', 'approximate', 'invisible')),
  interests text[] default '{}',
  created_at timestamptz default now()
);

-- Presence table (live user locations with activity signals)
create table if not exists presence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  location geography(point, 4326),
  activity_type text not null,
  activity_emoji text not null default '📍',
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- Index for geospatial queries
create index if not exists presence_location_idx on presence using gist(location);
create index if not exists presence_expires_idx on presence(expires_at);

-- Trigger to auto-set geography from lat/lng
create or replace function set_presence_location()
returns trigger as $$
begin
  new.location = st_point(new.lng, new.lat)::geography;
  return new;
end;
$$ language plpgsql;

drop trigger if exists presence_location_trigger on presence;
create trigger presence_location_trigger
  before insert or update on presence
  for each row execute function set_presence_location();

-- Activity clusters (computed from nearby presence signals)
create table if not exists activity_clusters (
  id uuid primary key default gen_random_uuid(),
  activity_type text not null,
  activity_emoji text not null default '📍',
  lat double precision not null,
  lng double precision not null,
  participant_count integer not null default 1,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Rooms (temporary chat rooms attached to clusters)
create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  cluster_id uuid references activity_clusters(id) on delete cascade,
  activity_type text not null,
  activity_emoji text not null,
  lat double precision not null,
  lng double precision not null,
  participant_count integer not null default 1,
  created_at timestamptz default now(),
  expires_at timestamptz not null
);

-- Messages in rooms
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references rooms(id) on delete cascade,
  user_id uuid references users(id) on delete cascade,
  anonymous_name text not null,
  content text not null,
  created_at timestamptz default now()
);

create index if not exists messages_room_idx on messages(room_id, created_at);

-- Micro-events (quick meetups)
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references users(id) on delete cascade,
  activity_type text not null,
  activity_emoji text not null,
  title text not null,
  lat double precision not null,
  lng double precision not null,
  start_time timestamptz not null,
  max_participants integer default 10,
  current_participants integer default 1,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table users enable row level security;
alter table presence enable row level security;
alter table activity_clusters enable row level security;
alter table rooms enable row level security;
alter table messages enable row level security;
alter table events enable row level security;

-- Permissive policies for MVP (tighten in production)
create policy "allow_all_users" on users for all using (true) with check (true);
create policy "allow_all_presence" on presence for all using (true) with check (true);
create policy "allow_all_clusters" on activity_clusters for all using (true) with check (true);
create policy "allow_all_rooms" on rooms for all using (true) with check (true);
create policy "allow_all_messages" on messages for all using (true) with check (true);
create policy "allow_all_events" on events for all using (true) with check (true);

-- Enable realtime
alter publication supabase_realtime add table presence;
alter publication supabase_realtime add table messages;
alter publication supabase_realtime add table rooms;
alter publication supabase_realtime add table activity_clusters;
