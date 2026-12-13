-- Messages sent without the JavaScript timing check (no-JS browsers, some bots) are kept
-- rather than silently dropped, and flagged so the inbox can show them as unverified.
alter table public.contact_messages add column if not exists unverified boolean not null default false;
