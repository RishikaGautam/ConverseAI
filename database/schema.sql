-- Schema backing database/plan.txt

create extension if not exists "uuid-ossp";

create table users (
    id uuid primary key default uuid_generate_v4(),
    username text unique not null,
    password_hash text not null,
    goal text not null check (goal in ('interview', 'small_talk', 'academic')),
    created_at timestamptz not null default now()
);

create table sessions (
    id uuid primary key default uuid_generate_v4(),
    user_id uuid not null references users(id) on delete cascade,
    session_type text not null check (session_type in ('small_talk', 'interview', 'academic', 'debate')),
    transcript text,
    started_at timestamptz not null default now(),
    ended_at timestamptz
);

create table feedback (
    id uuid primary key default uuid_generate_v4(),
    session_id uuid unique not null references sessions(id) on delete cascade,
    summary text,
    strengths text,
    improvement_areas text,
    created_at timestamptz not null default now()
);
