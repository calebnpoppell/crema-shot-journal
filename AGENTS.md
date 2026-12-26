# Crema Shot Journal

- Develop on `development`; production is `main`. Use pull requests and passing checks before merging.
- Preserve the existing responsive liquid-glass design and guest journal workflow.
- Keep profiles, equipment ownership and shot history private by default. Never expose service-role keys or production credentials.
- Use versioned Supabase migrations; preserve existing data and RLS. Test against isolated data or mocks, never production user records.
- Equipment registration is optional. Only use verified equipment capabilities; unknown grind scales must remain flexible.
- Run syntax and desktop/mobile browser checks before release. Do not deploy untested changes or introduce costs without approval.
- Report incomplete checks and blockers explicitly.
