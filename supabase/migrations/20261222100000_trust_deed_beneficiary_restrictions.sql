-- Configurable Trust Deed beneficiary restrictions.
-- Existing trusts keep the current deed wording:
--   beneficiary_generational_limit = all_descendants
--   exclude_spouses_and_partners = false
-- The application also treats NULL / missing values as those defaults.

alter table public.pp_trusts
  add column if not exists beneficiary_generational_limit text;

alter table public.pp_trusts
  add column if not exists exclude_spouses_and_partners boolean;

update public.pp_trusts
set beneficiary_generational_limit = 'all_descendants'
where beneficiary_generational_limit is null
   or beneficiary_generational_limit not in (
     'named_only',
     'children_of_named',
     'all_descendants'
   );

update public.pp_trusts
set exclude_spouses_and_partners = false
where exclude_spouses_and_partners is null;

alter table public.pp_trusts
  alter column beneficiary_generational_limit set default 'all_descendants';

alter table public.pp_trusts
  alter column exclude_spouses_and_partners set default false;

alter table public.pp_trusts
  alter column beneficiary_generational_limit set not null;

alter table public.pp_trusts
  alter column exclude_spouses_and_partners set not null;

alter table public.pp_trusts
  drop constraint if exists pp_trusts_beneficiary_generational_limit_check;

alter table public.pp_trusts
  add constraint pp_trusts_beneficiary_generational_limit_check
  check (
    beneficiary_generational_limit in (
      'named_only',
      'children_of_named',
      'all_descendants'
    )
  );
