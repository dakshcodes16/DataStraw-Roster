# Smart Roster Manager
Live app: <add URL>. Sign in with the reviewer account.

## Setup
Open `index.html` in a browser. Run tests with `node test.js`. No build step. To deploy, publish this folder with GitHub Pages, Netlify or Vercel.

Database (Supabase SQL Editor):
```sql
create table roster_state (id int primary key, data jsonb not null, updated_at timestamptz default now());
alter table roster_state enable row level security;
grant select, insert, update on roster_state to authenticated;
create policy "signed in users" on roster_state for all to authenticated using (true) with check (true);
```
Then add a user under Authentication, turn off new sign-ups, and set your URL and publishable key in `cloud.js`.

## Approach note
A single static page (plain HTML and JavaScript). Shared data is stored as one JSON record in Supabase with sign-in and row level security; without sign-in it stays in localStorage. Scheduling is deterministic, so every decision can be explained. Only the weekly-off plan, leave and manual edits are stored; the daily roster and all checks are recalculated from them.

## Assumptions
- All data is fictional: 32 employees, 25 brands (20 single-resource), 6 pods.
- Capacity is measured in hours per day (default limit 9). A process may have fixed start and end hours; overlaps are flagged. Overnight hours are compared within the same roster day.
- Weekly offs repeat on the same weekday through a month. Employees have 1 or 2.
- Public holidays are sample values and should be checked against the company calendar.
- Each pod lead is a member of that pod and is rostered like everyone else.

## How I think
**1. Data model.** Pods have a lead chosen from their members. Employees belong to a pod and carry weekly-off count, fixed day and preference. Each brand process has a calendar, minimum staff, Sunday/holiday and busy-weekday minimums, hours and a list of assigned employee IDs. Brands are grouped from process rows, so assignments are many-to-many.

**2. Generation and validation.** Weekly offs are chosen greedily, heaviest workload first, penalising days when a teammate or many colleagues are off and rewarding preferences. For each date: apply leave, offs and holidays, then staff each open process. Shortfalls are filled by relief (same pod first, then same process skill, then lowest load) within the hour limit. Relief needs manager approval before publishing. A process can be limited to assigned people, and can set staffing for exact dates. If no relief fits, a team member is recalled from weekly off with a comp-off warning. Approved leave is never overridden. Anything still short is a blocking issue and publishing is refused.

**3. Single and multiple resources.** Both use the same rule: present staff must meet the minimum. A single owner needs outside relief on their days off. Shared teams are given different off days where possible and can absorb absences.

**4. Sole owner unavailable.** Each of their open processes looks for relief. If found, it is listed under cover. If not, a gap is raised with up to three people the manager can assign as overtime or recall.

**5. Conflicts.** Mandatory: coverage and leave. Soft: weekly off, preference, hour limit, 6-day streak (warnings the manager can accept). Coverage outranks weekly off.

**6. Automation and control.** Automated: off planning, relief, checks. Human: leave entry, overtime, manual edits and publishing, because these affect people and clients.

**7. At double size.** Move to a database with a server, logins, roles and audit history; use a constraint solver (such as OR-Tools CP-SAT) in place of the greedy pass; add bulk import and search.

**8. One more week.** Broader tests, per-person availability hours, date-effective assignments, approvals and notifications.

## Known limits
The roster is one record: a stale save is rejected and the latest version reloaded. The greedy planner can miss a solution an optimiser would find. One manual cover per process per day. Removing an employee does not remove their leave records.

## Demo
The sample month starts with one blocking gap: Vivaan is on leave on 11 and 12 January and Cocoa&Co CS allows assigned people only. Fix it under Plan the month, approve cover, publish, then add more leave to see the changes.
