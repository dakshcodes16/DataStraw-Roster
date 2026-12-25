
# Smart Roster Management System

A browser-based workforce scheduling application developed for the Datastraw AI + Tech Internship Assessment. It automates monthly roster planning, validates staffing requirements, identifies coverage gaps, and assists operations managers in resolving scheduling conflicts.

## Live Demo

[Launch Application](https://dakshcodes16.github.io/DataStraw-Roster/)

Sign in using the reviewer credentials provided in the submission email, or explore the application using guest mode.

## Key Features

- Automated monthly roster generation
- Employee, brand, process and pod management
- Configurable working days and staffing requirements
- Weekly offs, holidays, leaves and comp-off management
- Real-time conflict detection and coverage validation
- Backup resource recommendations
- Company, pod, brand, process and employee-wise roster views
- Manual scheduling adjustments and coverage approval
- Roster publishing and CSV export
- Supabase authentication and shared data storage
- Offline mode with localStorage

## Sample Dataset

| Parameter | Count |
|---|---:|
| Employees | 32 |
| Brands | 25 |
| Single-resource brands | 20 (80%) |
| Multi-resource brands | 5 (20%) |
| Operational pods | 6 |
| Processes | 51 |

Supported process types include Customer Support (CS), Abandoned Cart Conversions (ACC), Non-Delivery Report Management (NDR), and Retention.

All sample data is fictional.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Scheduling Engine | JavaScript |
| Scheduling Algorithm | Greedy, constraint-based scheduling |
| Database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth |
| Offline Storage | localStorage |
| Deployment | GitHub Pages |
| Testing | Node.js |

## System Architecture

    User Interface
          |
    Scheduling Engine
          |
    Conflict Detection & Validation
          |
    Roster Generation & Publishing
          |
    Supabase / localStorage

The application uses deterministic scheduling logic to ensure scheduling decisions remain explainable. Daily rosters are derived from employee assignments, weekly-off plans, leaves, operating rules and manual adjustments.

## Project Structure

    DataStraw-Roster/
    ├── index.html       # Application layout and styling
    ├── scheduler.js     # Data model and scheduling engine
    ├── ui.js            # Dashboard and user interactions
    ├── cloud.js         # Authentication and database sync
    ├── test.js          # Automated tests
    ├── .env.example     # Configuration reference
    └── README.md        # Project documentation

## Getting Started

### 1. Clone the repository

    git clone https://github.com/dakshcodes16/DataStraw-Roster.git
    cd DataStraw-Roster

### 2. Run the application

Open `index.html` in a browser or use the VS Code Live Server extension.

No package installation or build process is required.

### 3. Run automated tests

    node test.js

### 4. Configure Supabase (Optional)

Create a Supabase project and execute the following in its SQL Editor:

```sql
create table roster_state (
    id int primary key,
    data jsonb not null,
    updated_at timestamptz default now()
);

alter table roster_state enable row level security;

grant select, insert, update
on roster_state to authenticated;

create policy "signed in users"
on roster_state
for all to authenticated
using (true)
with check (true);
```

Create an authentication user, disable public sign-ups, and configure the Supabase URL and publishable key in `cloud.js`.

Guest mode does not require Supabase configuration.

## Approach and Design Decisions

### 1. How are employees, brands, processes and pods modelled?

Employees belong to operational pods, each managed by a pod lead. Brand processes contain operating calendars, staffing requirements, working hours and assigned employee IDs. Many-to-many assignments allow employees to handle multiple processes and brands.

### 2. How is the roster generated and validated?

A greedy scheduling algorithm distributes weekly offs based on workload, availability and employee preferences. The system then evaluates daily staffing requirements, recommends backup resources and flags unresolved conflicts before publishing.

### 3. How are single-resource and multi-resource brands handled?

Single-resource brands require backup coverage when their dedicated employee is unavailable. Multi-resource brands are evaluated against their minimum staffing requirements, with staggered weekly offs where possible.

### 4. What happens when a dedicated employee is unavailable?

The system evaluates affected processes and searches for suitable backup employees based on pod membership, process experience and available capacity. Unresolved coverage gaps are flagged for managerial action.

### 5. How are conflicting requirements handled?

Mandatory constraints, such as required client coverage and approved leave, take priority over preferences. Insufficient staffing and detected shift overlaps are flagged, while workload limits and missed preferences generate warnings.

### 6. What is automated and what requires human control?

Weekly-off planning, backup recommendations, coverage calculations and conflict detection are automated. Leave management, backup approvals, manual adjustments and roster publishing remain under managerial control.

### 7. How would the system scale if the company doubled in size?

I would introduce a normalized database structure, backend APIs, role-based access, audit logs and a constraint optimization solver such as Google OR-Tools CP-SAT.

### 8. What would I improve with one additional week?

I would expand scheduling tests, improve shift-level availability and overlap validation, introduce approval workflows, and implement notifications for published roster changes.

## Assumptions

- Employees receive one or two weekly offs.
- Weekly-off patterns repeat throughout the selected month.
- Default daily workload capacity is nine hours.
- Public holidays and staffing requirements are configurable.
- Pod leads participate in scheduling like other employees.
- Approved leave cannot be overridden automatically.
- Required client coverage takes priority over employee preferences.

## Known Limitations

- Greedy scheduling does not guarantee a globally optimal roster.
- Shared data is stored as a single JSON record in Supabase.
- Concurrent edits use version-based conflict detection.
- Manual coverage is limited to one additional employee per process per day.
- Shift overlap validation has limitations for additional backup assignments.
- Authentication provides shared access rather than individual role-based permissions.

## Demonstration Scenario

1. Sign in and select January 2027.
2. Review the coverage gap caused by Vivaan's leave on January 11–12.
3. Resolve the affected Cocoa&Co process coverage.
4. Approve backup recommendations and publish the roster.
5. Add another employee leave and observe the updated coverage.
6. Review the roster using different filters and export it as CSV.

## Author

**Daksh Mehta**

Final-year B.Tech — Electronics and Computer Science Engineering

- [GitHub](https://github.com/dakshcodes16)
- [LinkedIn](YOUR_LINKEDIN_PROFILE_URL)

Developed as part of the Datastraw AI + Tech Internship Assessment.
