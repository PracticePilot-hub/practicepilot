-- File type chosen when an AFS engagement is created or rolled forward.
-- Annual financial statements remain the default. Management accounts reuse the
-- same engagement and do not add a separate product table.

alter table public.afs_engagements
  add column if not exists file_type text not null default 'Annual Financial Statements';

alter table public.afs_engagements
  drop constraint if exists afs_engagements_file_type_check;

alter table public.afs_engagements
  add constraint afs_engagements_file_type_check
  check (file_type in ('Annual Financial Statements', 'Management Accounts'));
