# Pulse — Real-Time Activity Social Radar

> **"What's happening around me right now?"**

A live map of human activity. Discover nearby activity clusters, join temporary chat rooms, and broadcast what you're doing — all with ephemeral identity and privacy by default.

---

## Architecture

```
activity → location → people
```

Not a social network. A **social radar**.

---

## Features (MVP)

| Feature | Status |
|---|---|
| 🗺️ Live map with activity clusters | ✅ |
| ⚡ Activity signal broadcasting | ✅ |
| 👻 Ephemeral identity (auto-generated names) | ✅ |
| 💬 Real-time location chat rooms | ✅ |
| 📍 150m cluster radius detection | ✅ |
| 🔒 Fuzzy location (100–200m noise) | ✅ |
| 👁️ Visibility modes (visible / approximate / invisible) | ✅ |
| 📱 Mobile-first PWA | ✅ |
| 🎯 4-step onboarding flow | ✅ |

---

## Tech Stack

- **Frontend**: Next.js 16, React, Tailwind CSS v4
- **Map**: Mapbox GL JS (with mock fallback for dev)
- **Backend**: Supabase (PostgreSQL + PostGIS + WebSockets)
- **Realtime**: Supabase Realtime subscriptions

---

## Quick Start

### 1. Clone & install

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_MAPBOX_TOKEN=pk.your-token-here  # optional
```

### 3. Set up Supabase

Run the schema in your Supabase SQL editor:

```bash
# Copy contents of supabase/schema.sql into Supabase > SQL Editor > Run
```

### 4. Run dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

> **No Mapbox token?** The app falls back to a dark mock map — all logic still works.

---

## Database Schema

```
users       — ephemeral identity, visibility prefs, interests
presence    — live location signals with TTL (30–90 min)
rooms       — temporary chat rooms per activity cluster
messages    — real-time chat messages
events      — micro-meetup events
```

PostGIS geography index on `presence.location` for fast radius queries.

---

## Activity Signals

12 built-in activity types:

🍻 Drinks · ☕ Working · 🎾 Tennis · 🏃 Running · 🎵 Music
🍕 Food · 🎲 Board Games · 🚴 Cycling · 🧘 Yoga · 📚 Studying
🛍️ Shopping · 🗺️ Exploring

Signals expire automatically (30 / 60 / 90 minutes).

---

## Privacy Design

- **Fuzzy location**: ±100–200m noise added before storage
- **No persistent identity**: anonymous name regenerates each session
- **Visibility control**: visible / approximate / invisible
- **Auto-expiry**: all presence data has TTL, rooms auto-close
- **No follower graph**: zero social graph, zero history

---

## Cluster Detection

Client-side algorithm groups nearby signals within **150m radius** by activity type:

```
if signals[i].activity_type === signals[j].activity_type
   AND distance(i, j) <= 150m:
   merge into cluster (centroid average)
```

---

## Launch Strategy

Start **hyper-local** — single dense neighborhood (50–200 users in small radius).

Suggested first deployments:
- University campuses
- Tech conferences
- Festivals
- Dense urban neighborhoods (Shoreditch, Soho, etc.)

---

## Roadmap

- [ ] Push notifications for nearby cluster formation
- [ ] Quick Meetups (micro-events with max participants)
- [ ] Poll reactions in chat rooms
- [ ] AI activity detection from passive signals
- [ ] AR map overlay
- [ ] Nightlife radar mode
