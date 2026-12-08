# SONIC — Web-Based Music Streaming Platform

> **Tagline:** Your Music. Your Vibe.  
> **Status:** Phase 1 — Initial Frontend Scaffold & Project Setup Complete

## Overview

SONIC is a Spotify-inspired dark-mode web music streaming platform built with React, TypeScript, Tailwind CSS v4, shadcn/ui, Zustand, TanStack Query, and Supabase. It uses a dual-source catalog architecture combining properly licensed local/royalty-free audio tracks (via Supabase Storage) with external catalog discovery via the Jamendo API v3.0 (proxied through Supabase Edge Functions, preserving track licenses and attribution).

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, Lucide Icons, Framer Motion
- **Routing & State:** React Router, Zustand (global HTML5 Audio engine & player state), TanStack Query, Zod
- **Backend (Upcoming Phases):** Supabase (Auth, PostgreSQL + RLS, Storage, Edge Functions)

## Project Structure

```text
sonic/
├── public/
│   ├── images/          # Brand & fallback artwork
│   └── icons/           # Original SONIC SVG icons & favicons
├── src/
│   ├── app/             # Router & root context providers
│   ├── components/
│   │   ├── layout/      # AppShell, Sidebar, TopBar, MobileNav
│   │   ├── player/      # Persistent bottom player & queue drawer
│   │   ├── music/       # Track, album, artist, genre & attribution UI
│   │   ├── playlist/    # Playlist modals & controls
│   │   └── ui/          # shadcn/ui primitives
│   ├── pages/           # Route pages
│   ├── hooks/           # Custom React & TanStack Query hooks
│   ├── stores/          # Zustand stores (HTML5 Audio player & UI)
│   ├── services/        # Supabase client, AudioEngine, catalog & playlist services
│   ├── schemas/         # Zod validation schemas
│   ├── types/           # Shared TypeScript domain types
│   └── lib/             # Utilities & formatters
├── supabase/
│   ├── migrations/      # PostgreSQL schema & RLS migrations
│   └── functions/       # Supabase Edge Functions (e.g. jamendo-proxy)
├── docs/                # Academic & architectural documentation
├── .env.example         # Safe environment variable template
└── package.json
```

## Getting Started (Windows PowerShell)

Use `npm.cmd` and `npx.cmd` in Windows PowerShell if script execution policies block `.ps1` wrappers:

```powershell
# Install dependencies
npm.cmd install

# Copy environment template (configure during Supabase setup)
Copy-Item .env.example .env.local

# Start development server
npm.cmd run dev

# Lint and production build check
npm.cmd run lint
npm.cmd run build
```

## Security & Licensing Notes

- Never commit `.env` or `.env.local`, and never expose `SUPABASE_SERVICE_ROLE_KEY` or `JAMENDO_CLIENT_ID` in `VITE_*` variables.
- Jamendo tracks must respect per-track Creative Commons licensing (`license_ccurl`), attribution (`shareurl`), and download permissions (`audiodownload_allowed`).
