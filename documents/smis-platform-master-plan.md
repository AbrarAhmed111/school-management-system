# SMIS Platform — Master Plan

**Product:** School Management Information System (SMIS), a multi-school platform distributed to many schools
**Operator:** the Website Owner (our team), who controls which features each school receives
**First school:** The Smart School, Playgroup to Grade 10, sized for 1,500+ students, built to scale to 10,000+ per school and multiple branches
**Source:** The Smart School SMIS project proposal (v1.0) and its additional feature list, fully absorbed into this document
**Status:** Final requirements baseline (2026-12-02). The system is built once, complete, with every module in this document live at a single go-live. Every requirement and business rule in this document is decided. Values marked *default* are the starting values; each school's Super Admin changes them in the Configuration Center ([M33](#m33-feature-and-configuration-center)) without a code change.

This document is the single source of requirements; it replaces the original proposal. It lists every role, every module, every feature, and the edge cases each feature must handle. Items marked **[Core]** come from the original proposal. Items marked **[Added]** fill gaps the proposal implies but does not spell out. Every item in this document is in scope and is delivered in the one build. Nothing is deferred to a later version.

**Fully configurable platform.** The system is sold to many schools. Some want a simple system; others want everything. So every module, sub-feature, and business rule in this document is a switch or a setting:

- The **Website Owner** decides which features each school is allowed to have ([M32](#m32-website-owner-platform-console)).
- Each school's **Super Admin** turns allowed features on or off and sets every rule to match how their school works ([M33](#m33-feature-and-configuration-center)).
- Wherever this document states a rule for The Smart School (for example one attendance per day, or a PKR 100 late fine), that is The Smart School's configuration and the default for new schools, not a fixed limit of the platform.

---

## Table of Contents

1. [Guiding Policies](#1-guiding-policies)
2. [System Architecture](#2-system-architecture)
3. [Roles and Access Control](#3-roles-and-access-control)
4. [Module Catalogue](#4-module-catalogue)
   - [M01 Authentication and Accounts](#m01-authentication-and-accounts)
   - [M02 School Setup and Configuration](#m02-school-setup-and-configuration)
   - [M03 Admissions and Initial Challan](#m03-admissions-and-initial-challan)
   - [M04 Student Records and Directory](#m04-student-records-and-directory)
   - [M05 Session Promotion and Sections](#m05-session-promotion-and-sections)
   - [M06 Withdrawal and School Leaving Certificates](#m06-withdrawal-and-school-leaving-certificates)
   - [M07 ID Cards](#m07-id-cards)
   - [M08 Fee Structure and Concessions](#m08-fee-structure-and-concessions)
   - [M09 Billing and Challans](#m09-billing-and-challans)
   - [M10 Cash Counter and Collections](#m10-cash-counter-and-collections)
   - [M11 Online Fee Payment](#m11-online-fee-payment)
   - [M12 Defaulters and Recovery](#m12-defaulters-and-recovery)
   - [M13 Attendance](#m13-attendance)
   - [M14 Diary and Homework](#m14-diary-and-homework)
   - [M15 Timetable System](#m15-timetable-system)
   - [M16 Examination Management](#m16-examination-management)
   - [M17 Marks, Results and Report Cards](#m17-marks-results-and-report-cards)
   - [M18 Announcements and Events](#m18-announcements-and-events)
   - [M19 Notifications and Messaging](#m19-notifications-and-messaging)
   - [M20 Staff Management](#m20-staff-management)
   - [M21 Parent Portal](#m21-parent-portal)
   - [M22 Student Portal](#m22-student-portal)
   - [M23 Teacher Portal](#m23-teacher-portal)
   - [M24 Dashboards, Reports and Exports](#m24-dashboards-reports-and-exports)
   - [M25 Bulk Operations Engine](#m25-bulk-operations-engine)
   - [M26 Audit Logs](#m26-audit-logs)
   - [M27 Legacy Data Migration](#m27-legacy-data-migration)
   - [M28 System Administration](#m28-system-administration)
   - [M29 AI Assistance Layer](#m29-ai-assistance-layer)
   - [M30 Extension Modules](#m30-extension-modules)
   - [M31 HR, Staff Attendance and Payroll](#m31-hr-staff-attendance-and-payroll)
   - [M32 Website Owner Platform Console](#m32-website-owner-platform-console)
   - [M33 Feature and Configuration Center](#m33-feature-and-configuration-center)
5. [Cross-Cutting Edge Cases](#5-cross-cutting-edge-cases)
6. [Core Data Model](#6-core-data-model)
7. [Capacity, Performance and Scale (1,500+ Students)](#7-capacity-performance-and-scale-1500-students)
8. [Security and Privacy](#8-security-and-privacy)
9. [Legacy Screen Mapping](#9-legacy-screen-mapping)
10. [Delivery Roadmap](#10-delivery-roadmap)
11. [Testing and Acceptance](#11-testing-and-acceptance)
12. [Final Decisions Register](#12-final-decisions-register)

---

## 1. Guiding Policies

There are two kinds of rule here. **Platform rules** (P4, P6, P7) protect data and money and are locked on for every school; no setting can turn them off. **School policies** (P1, P2, P3, P5) are The Smart School's choices and the defaults for new schools; each school can change them in [M33](#m33-feature-and-configuration-center).

| # | Policy | What it means for the system |
|---|---|---|
| P1 | **Permanent roll number** *(school policy)* | A student gets one roll number at first admission. It never changes through promotion, section change, or re-admission. Grade and section are attributes of an *enrollment*, not of the student. |
| P2 | **Single morning attendance** *(school policy)* | The Smart School records attendance once per school day. Other schools can choose twice-daily, period-wise, or hybrid attendance per class level ([M13](#m13-attendance)). |
| P3 | **Teacher-friendly workflow** *(school policy)* | No surveillance, no punitive scoring, no automatic salary deduction. Staff features exist to help teachers, never to monitor them. Staff attendance is a simple self check-in with no tracking, and it never changes pay. Payroll deductions are only lawful ones (tax, EOBI) and ones the staff member agreed to. |
| P4 | **Strict data isolation** *(platform rule)* | Accountants cannot change marks. Teachers cannot see financial ledgers. Parents see only their own children. Enforced in the database, not only in the UI. |
| P5 | **Academic session runs April to March** *(school policy)* | Fee months, promotion, and reports follow the Apr–Mar session. Session start month is stored in Settings so a future change needs no code change. |
| P6 | **Nothing financial is ever hard-deleted** *(platform rule)* | Payments, challans, and receipts are cancelled or reversed with a reason. The original record stays. |
| P7 | **Every sensitive change is logged** *(platform rule)* | Who changed what, when, from where, and the before/after values. |

---

## 2. System Architecture

The repository is already a monorepo with `web/` (Next.js 15, React, Tailwind, Redux Toolkit, Axios, Supabase client) and `llm/` (FastAPI). The plan builds on that.

```text
                ┌─────────────────────────────────────────────┐
  Browsers ───► │  web/  Next.js 15 App Router                │
  (staff,       │  - Role-based portals (admin, accounts,     │
  parents,      │    teacher, parent, student)                │
  students)     │  - Server actions / route handlers          │
  PWA on phone  │  - PDF rendering (challans, cards, SLC)     │
                └───────────────┬─────────────────────────────┘
                                │
                ┌───────────────▼─────────────────────────────┐
                │  Supabase                                    │
                │  - Postgres (single source of truth)         │
                │  - Auth (email / phone OTP / password)       │
                │  - Row Level Security for P4 isolation       │
                │  - Storage (photos, documents, PDFs)         │
                │  - Edge Functions / pg_cron (scheduled jobs) │
                └───────────────┬─────────────────────────────┘
                                │
       ┌────────────────────────┼──────────────────────────┐
       ▼                        ▼                          ▼
  Job worker              Payment gateways           Messaging providers
  (bulk ops, challan      (Easypaisa, JazzCash,      (SMS gateway,
   batches, report         1Link/1Bill, card          WhatsApp Business
   cards, broadcasts)      gateway) via webhooks      API, email)

                ┌─────────────────────────────────────────────┐
                │  llm/  FastAPI  — AI Assistance Layer (M29)  │
                │  - OCR, drafting, Q&A, reconciliation,       │
                │    anomaly checks, timetable requests        │
                │  - Reads data only with the user's JWT (RLS) │
                │  - Read-only tools; writes need human click  │
                └─────────────────────────────────────────────┘
```

**Key decisions**

- **Postgres is the source of truth.** All business rules that protect money or marks (unique receipt numbers, payment allocation, mark locks) are enforced with constraints, transactions, and database functions, not only in the frontend.
- **Multi-tenant platform.** One codebase and one deployment serve every school. Every table carries `school_id` and `branch_id`; RLS policies check the school, the user's role, and their scope, so one school can never see another school's data.
- **Everything is a switch.** No school-specific code, builds, or branches. Every module and sub-feature in this document is present in the single codebase behind a feature key; giving or removing a feature is a setting change only (see the feature switch catalogue in [M33](#m33-feature-and-configuration-center)).
- **Feature flags and settings on every request.** The server resolves the school's entitlements (from the Website Owner) and enabled features and settings (from the school's Super Admin), caches them, and applies them to menus, APIs, jobs, notifications, and mobile apps. A disabled feature's APIs return "feature disabled" even if called directly.
- **Rule versions on records.** Records created under a business rule (a challan, an attendance day, a result) store the settings version used, so later setting changes never rewrite history.
- **Per-school identity.** Each school gets its own subdomain (`schoolname.<platform-domain>`) and can use its own custom domain, logo, colours, and document branding.
- **Platform console.** A separate, locked-down console for the Website Owner team ([M32](#m32-website-owner-platform-console)).
- **Long work runs as jobs.** Batch challans, school-wide report cards, ID card sheets, and broadcasts run in a job queue with progress, retry, and a result file. The UI never blocks on them.
- **PDFs are generated server-side** from templates and stored, so a reprint is identical to the original.
- **Mobile-first, three clients on one API.** The responsive web app (installable as a PWA), plus native **Android and iOS apps** built with React Native (Expo) and published on Google Play and the App Store. The apps serve parents, students, and staff with push notifications, camera (document scan, photo marks), voice input, and offline attendance.
- **Time zone is Asia/Karachi.** All "today", due dates, and cut-off times use school-local time.
- **AI assists, never replaces.** AI features ([M29](#m29-ai-assistance-layer)) sit beside the manual controls on every screen. The platform is fully functional with AI switched off.
- **Currency is PKR**, stored as whole rupees in `bigint` columns. Never floating point. All computed amounts round half-up to the nearest rupee.

---

## 3. Roles and Access Control

### 3.1 Role catalogue

Roles are permission bundles. One person can hold several roles (for example a teacher who is also the exam controller). Super Admin can create custom roles from the permission list.

| Role | Typical person | Purpose | Source |
|---|---|---|---|
| **Website Owner** | Our team (platform operator) | Top-level control of the whole platform: creates schools, sells plans, grants or removes features per school, sets limits, manages billing, releases, and support. Has no default access to any school's student or fee records. See [M32](#m32-website-owner-platform-console). | Added |
| **Platform Admin** | Our operations staff | Onboards schools and manages entitlements and settings templates. No billing configuration, no school data access. | Added |
| **Platform Support** | Our support staff | Handles tickets; enters a school only through a school-approved, time-limited support session. | Added |
| **Platform Billing** | Our finance staff | Plans, subscriptions, invoices, and payment status of schools. | Added |
| **Super Admin** | School Director / Owner | Full control of their own school within the features the Website Owner granted: turns features on or off, sets every rule and setting, manages roles, fee policy, and audits. See [M33](#m33-feature-and-configuration-center). | Core |
| **Principal** | Principal | Academic and administrative oversight, approvals, broadcasts, all reports. Cannot change system settings or delete audit data. | Core (merged with Super Admin in proposal; split for safety) |
| **Vice Principal / Section Head** | Head of Primary, Head of Secondary | Oversight limited to assigned classes: attendance, homework, results, timetable, approvals. | Added |
| **Admin Officer / Registrar** | Front office | Admissions, student records, promotions, withdrawals, SLC, ID cards, documents. No fee collection. | Added |
| **Accountant (Accounts Manager)** | Head of accounts | Fee structure proposals, concessions, challans, reversals approval, reconciliation, reports. | Core |
| **Cashier** | Counter staff | Roll-number counter, receipts, daily closing for own shift. Cannot change fee structure or approve reversals. | Core (split from Accountant) |
| **Exam Controller** | Senior teacher / coordinator | Exam setup, date sheets, invigilation, seating, mark locks, result publishing. | Added |
| **Timetable Coordinator** | Coordinator | Builds and publishes timetables, manages substitutions. | Added |
| **Class Teacher** | Teacher in charge of a section | Morning attendance, diary for the section, view section results, remarks on report cards. | Core |
| **Subject Teacher** | Any teacher | Homework for assigned subjects, award sheet marks for assigned subjects. | Core |
| **Receptionist / Front Desk** | Front desk | Admission inquiries, visitor and pickup log, read-only student lookup (no fees, no marks). | Added |
| **Auditor** | External or internal auditor | Read-only access to financial records, exports, and audit logs. Time-limited account. | Added |
| **Data Entry Operator** | Temporary staff during migration | Create and edit student records in a scoped batch. Auto-expires. | Added |
| **IT Administrator** | Vendor / IT staff | Backups, integrations, system health. No access to marks or fees content. | Added |
| **Parent / Guardian** | Father, mother, legal guardian | View own children: attendance, diary, fees, challans, online payment, results, announcements. | Core |
| **Student** | Students of Grade 6 to Grade 10 | View own timetable, homework, results, attendance, announcements; submit assignments. No fee data. | Added |
| **Librarian / Transport Manager / Nurse / Gate Security** | Extension staff | Operate the modules in [M30](#m30-extension-modules): library, transport, clinic, gate and pickup. | Added |
| **HR and Payroll Officer** | Accounts or admin staff | Staff records, leave, payroll runs, payslips ([M31](#m31-hr-staff-attendance-and-payroll)). Role can be held by the Accountant. | Added |

### 3.2 Scope model

Each permission is granted with a **scope**:

- **Platform** — all schools; platform roles only, and only for platform data (schools, plans, entitlements, usage, billing).
- **School** — all records in the campus.
- **Branch** — all records in one branch.
- **Class level** — for example Primary (PG–Grade 5) or Secondary (Grade 6–10).
- **Section** — one or more specific sections (class teacher).
- **Subject in section** — a subject in a section (subject teacher).
- **Own children** — parent.
- **Self** — student, staff own profile.

### 3.3 Permission matrix (summary)

This matrix shows The Smart School's default permissions for school roles. Platform roles are covered in [M32](#m32-website-owner-platform-console). Each school's Super Admin can edit any school role's permissions or create new roles in [M33](#m33-feature-and-configuration-center). Permissions for a feature that is switched off are ignored.

`F` full · `E` edit · `V` view · `A` approve · `–` none · `S` scoped to assigned classes/children

| Area | Super Admin | Principal | VP / Head | Registrar | Accountant | Cashier | Exam Ctrl | TT Coord | Class Tchr | Subj Tchr | Reception | Auditor | Parent | Student |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| School settings | F | V | – | – | – | – | – | – | – | – | – | V | – | – |
| Roles & staff accounts | F | E | – | – | – | – | – | – | – | – | – | V | – | – |
| Admissions | F | A | V(S) | E | V | – | – | – | – | – | Inquiry | V | – | – |
| Student profile (bio) | F | E | V(S) | E | V | V (name/roll) | V | V | V(S) | V(S) | V (basic) | V | V own | V self |
| Medical / custody notes | F | V | V(S) | E | – | – | – | – | V(S) | – | – | – | V own | – |
| Promotion / sections | F | A | E(S) | E | – | – | – | – | – | – | – | V | – | – |
| Withdrawal / SLC | F | A | V(S) | E | V (clearance) | – | – | – | – | – | – | V | Request | – |
| Fee structure | F | A | – | – | E (proposes) | – | – | – | – | – | – | V | – | – |
| Concessions | F | A | – | Request | E | – | – | – | – | – | – | V | – | – |
| Challans | F | V | – | V | F | V | – | – | – | – | – | V | V own | – |
| Collect payment | F | V | – | – | E | E | – | – | – | – | – | V | Pay online | – |
| Reverse payment | F | A | – | – | Request | Request | – | – | – | – | – | V | – | – |
| Daily closing | F | V | – | – | A | E (own) | – | – | – | – | – | V | – | – |
| Attendance | F | V | E(S) | V | – | – | – | – | E(S) | – | V (today) | – | V own | V self |
| Diary / homework | F | V | E(S) | – | – | – | – | – | E(S) | E(S) | – | – | V own | V self |
| Timetable | F | V | V(S) | – | – | – | V | F | V | V | V | – | V own | V self |
| Exams setup | F | A | V(S) | – | – | – | F | V | V | V | – | – | V own | V self |
| Enter marks | F | V | V(S) | – | – | – | E (locks) | – | E(S) | E(S) | – | – | – | – |
| Publish results | F | A | – | – | – | – | E | – | – | – | – | – | V own | V self |
| Announcements | F | F | E(S) | E | E (fee notices) | – | E (exam notices) | E (timetable) | E(S) | – | – | – | V | V |
| Broadcast SMS/WhatsApp | F | F | A(S) | – | E (dues) | E (dues) | – | – | – | – | – | – | – | – |
| Reports & exports | F | F | V(S) | V (records) | V (finance) | V (own shift) | V (results) | V (timetable) | V(S) | V(S) | – | V | – | – |
| Audit logs | F | V | – | – | – | – | – | – | – | – | – | V | – | – |
| Staff check-in & leave | F | A | A(S) | V own | V own | V own | V own | V own | V own | V own | V own | V | – | – |
| Payroll & salaries | F | A | V own | V own | E | V own | V own | V own | V own | V own | V own | V | – | – |

### 3.4 Role edge cases

- **One person, many roles.** A teacher who is also a parent at the school logs in once and switches between "Staff" and "Parent" views. Each view keeps its own scope. A staff member never sees their own child's unpublished marks through the staff view.
- **Teacher who teaches their own child.** Marks entry is allowed but flagged. The Exam Controller sees the flag in the moderation screen. A second teacher of the same subject must verify that student's marks before they can be locked.
- **Class teacher change mid-year.** The new teacher gains access from the effective date. Old records keep the original author. The old teacher loses access the same day.
- **Temporary cover.** A Vice Principal can grant a teacher temporary access to another section for a date range, for example during long leave. Access expires on its own.
- **Last Super Admin.** The system refuses to deactivate, demote, or delete the last active Super Admin.
- **Role removed while logged in.** Permission checks run on every request, so a removed role takes effect immediately. Open sessions refresh claims within one minute.
- **Auditor accounts** must have an expiry date and cannot be extended by the auditor.
- **Separation of duties.** The person who requests a payment reversal cannot approve it. The person who proposes a fee change cannot approve it, unless they are the only Super Admin (then it is logged as self-approved).

---

## 4. Module Catalogue

Each module lists features, then edge cases. Edge cases are requirements, not suggestions.

---

### M01 Authentication and Accounts

**Features**

- **[Added]** Login with email or mobile number and password. Phone OTP login for parents.
- **[Added]** Staff accounts are created by Super Admin or Principal. Parents get accounts automatically at admission, linked by guardian mobile number and CNIC.
- **[Added]** Students of Grade 6 to Grade 10 get portal accounts, created at admission or promotion into Grade 6. Younger students have no account.
- **[Added]** First-login forced password change. Password reset via OTP to the registered mobile or email.
- **[Added]** Two-factor authentication required for Super Admin, Principal, Accountant, and Exam Controller.
- **[Added]** Session list per user with "sign out other devices".
- **[Added]** Language preference: English or Urdu. Right-to-left layout for Urdu.
- **[Added]** Account states: `invited`, `active`, `blocked` (temporary), `deactivated` (left the school), `deleted` (soft).

**Edge cases**

- Two families share one mobile number (relatives, a driver's phone). The number can link to several guardian accounts. The OTP login then asks which account to open.
- A parent changes mobile number. The Registrar updates it after identity check. Old number loses access. The change is logged and the parent gets a message on both numbers.
- A father and mother each want their own login for the same children. Both link to the same students with separate accounts.
- A court order or custody note restricts one parent. The Registrar can mark a guardian as "no portal access" or "no pickup". That guardian's account cannot see that child.
- Too many failed logins lock the account for 15 minutes and alert the user. Admin roles get alerted on every lockout.
- OTP SMS fails to arrive. Allow resend after 60 seconds, max 5 per hour, then fall back to WhatsApp or email.
- A blocked staff member tries to log in. Show a neutral message. Do not reveal why.
- A deactivated staff member's past records (attendance marked, marks entered, receipts issued) stay intact and keep their name.

---

### M02 School Setup and Configuration

**Features**

- **[Added]** This module holds the school's structure (classes, sections, subjects, calendar). Feature switches and every business rule live in the Configuration Center ([M33](#m33-feature-and-configuration-center)).
- **[Added]** School profile: name, crest, address, contact, bank accounts for challans, registration numbers, principal signature image.
- **[Added]** Academic sessions (for example `2026-27`, April to March). Only one session is "current". Past sessions become read-only after closing.
- **[Core]** Classes from Playgroup, Nursery, Prep/KG, Grade 1 to Grade 10. Order and names are configurable.
- **[Core]** Sections per class per session, with capacity, class teacher, and room. (Legacy "Create Section / Section List".)
- **[Added]** Subjects catalogue and class-subject mapping per session (compulsory, elective, co-curricular, graded or non-graded).
- **[Added]** Grading schemes: percentage bands to letter grades (A+, A, B, C, D, E, F), separate descriptive scheme for Playgroup–Prep.
- **[Added]** School calendar: working days, weekly off days, public holidays, vacations (summer, winter), exam weeks, events.
- **[Added]** Bell schedules (used by the timetable, see [M15](#m15-timetable-system)).
- **[Added]** Fee heads catalogue (see [M08](#m08-fee-structure-and-concessions)).
- **[Added]** Message templates in English and Urdu.
- **[Added]** Document templates: challan, receipt, SLC, ID card, report card, certificates.
- **[Added]** Multi-branch ready from day one: every record carries a `branch_id` (one branch at go-live). Roll numbers are global across branches. The branch switcher appears in the UI when a second branch is created.

**Edge cases**

- A section is renamed mid-year (for example "Blue" to "B"). Old reports show the name at the time, new ones show the new name.
- A section is merged into another mid-year because of low strength. Students move with a section-transfer record. Attendance and marks stay linked to the original section for the period they were there.
- Section capacity reached. Admission into that section is blocked unless a Principal overrides it, which is logged.
- A subject is removed from a class mid-session after marks were entered. Block removal; allow "discontinue from date" instead.
- A holiday is added after attendance was marked for that day. Ask whether to void that day's attendance. Absence alerts already sent cannot be unsent, so warn the user.
- An emergency closure (weather, security) is declared the same morning. One action marks the day as closed, cancels pending absent alerts, and sends a closure broadcast.
- Session close is attempted while challans are unpaid or marks are unlocked. Show a checklist. Unpaid fees carry forward as arrears; closing is not blocked by them.

---

### M03 Admissions and Initial Challan

**Features**

- **[Added]** Admission inquiry register (walk-in, phone, website form) with follow-up status, test date, and conversion tracking.
- **[Added]** Online pre-registration form for parents, reviewed by the Registrar before it becomes an admission.
- **[Added]** Placement test record for admissions into Grade 1 and above: test date, subjects, marks, and recommended class. Playgroup to Prep admit by interview note only.
- **[Core]** New Admission form: student bio-data (name in English and Urdu, gender, date of birth, place of birth, religion, nationality, B-Form number, photo), guardian details (father, mother, legal guardian, CNICs, occupations, monthly income for need-based concession applications), contacts, address, previous school and class, reason for leaving it, transfer certificate number.
- **[Core]** Admission category: Regular, Orphan, Staff Child, Kinship, Merit Scholarship, plus custom categories.
- **[Added]** Medical info: blood group, allergies, conditions, medication, doctor contact, emergency contacts (at least two).
- **[Added]** Authorized pickup persons with photo and CNIC.
- **[Added]** Document checklist and uploads: B-Form, parent CNICs, previous result, transfer/leaving certificate, photos, medical certificate, orphan proof, staff-child proof.
- **[Core]** Permanent roll number assigned on confirmation (see edge cases for the format).
- **[Core]** On-the-spot custom challan builder: admission fee, security deposit (refundable / non-refundable toggle), first month tuition (auto), annual charges / development fund, registration and prospectus fee, optional uniform, books, stationery. Each line is editable with a reason. Concessions apply automatically from the category.
- **[Core]** Three-part printable challan (Bank, School, Student copy) with crest, barcode or QR, bank details, due date, and challan number.
- **[Core]** Welcome SMS/WhatsApp to parents with roll number, class, section, and orientation notes.
- **[Added]** Sibling detection: on entering father CNIC or mobile, show existing children and offer to link the family and apply sibling concession.
- **[Added]** Admission letter PDF.

**Edge cases**

- **Duplicate student.** Same B-Form number already exists. If the student is active, block. If withdrawn, offer **re-admission**, which reuses the same permanent roll number (Policy P1) and opens a new enrollment.
- **No B-Form yet** (very young child, or foreign national). Allow admission with "B-Form pending" and a reminder task. Accept passport or POR card number for foreign nationals.
- **Age eligibility.** Warn when date of birth is outside the class age band on the session cut-off date. Principal can override with a reason.
- **Mid-session admission.** Admission on or before the 15th of a month is charged full tuition for that month. Admission after the 15th is charged 50% tuition for that month. Past months in the session are not billed. Annual funds are charged in full regardless of admission month.
- **Admission cancelled before payment.** Challan is cancelled. The roll number is never reused: it is marked "void" with a reason and stays in the register.
- **Admission cancelled after payment.** Refund flow follows the refundable flags on each fee head. Non-refundable heads stay as income.
- **Roll number format and race condition.** Numbers come from a database sequence, so two Registrars admitting at the same moment never get the same number. Format is a plain integer, matching the legacy system. Migrated students keep their legacy numbers, and new admissions continue from the highest legacy number plus one.
- **Admission into a class with no free section.** Block or allow overflow with Principal approval.
- **Guardian is not a parent** (uncle, grandparent, orphanage). Guardian type and legal relation are stored. Orphan category requires a guardian and a death certificate or affidavit upload.
- **Staff child admission** requires selecting the staff member. If that staff member later leaves, the concession ends from the next unbilled month, with a notice to the Accountant.
- **Welcome message fails** (invalid number). Show a red flag on the admission and in the failed-messages queue.
- **Challan printed but amounts edited afterwards.** The old challan is cancelled and a new version is issued with a new number. Bank copies of the old one are rejected at the counter.

---

### M04 Student Records and Directory

**Features**

- **[Core]** Roll-number indexed grid by class, section, and roll number, with filters for status, gender, category, and session. (Legacy "Student Data".)
- **[Core]** Instant search by roll number, student name, father name, B-Form/CNIC, or parent mobile. Fuzzy match for spelling variants (for example "Muhammad", "Mohammad", "M.").
- **[Core]** 360° profile: bio-data, family, siblings, medical, documents, 12-month fee status, attendance percentage and calendar, results across all years, homework compliance, notes, enrollment history, messages sent.
- **[Core]** Printable name list and roll-number list per section; alphabetical or by roll number. (Legacy "Name List / Roll No List".)
- **[Core]** Phone list per section with one-click call, SMS, and WhatsApp. (Legacy "Phone List".)
- **[Added]** Change requests: parents can request a correction (address, phone) from the portal. The Registrar approves or rejects.
- **[Added]** Confidential notes visible only to Principal and Registrar (custody, safeguarding, fee arrangements).
- **[Added]** Student status: `applicant`, `active`, `suspended`, `withdrawn`, `graduated`, `expelled`, `deceased`, `transferred-to-branch`.
- **[Added]** Behaviour and achievements log, positive-first, visible to Principal, class teacher, and the student's guardians.

**Edge cases**

- **Name correction** after documents were issued (spelling on B-Form differs from school record). Keep the old name as an alias for search. Reprints show the new name. Certificates already issued are not changed.
- **Date of birth correction** requires document upload and Principal approval because it affects SLC and board registration.
- **Student with the same name and father name** in the same class. The grid always shows roll number and photo to tell them apart.
- **Twins.** Same family, same class, possibly same section. Sibling concession rules must apply correctly.
- **Deceased student.** Status change stops all messages and challans immediately. Outstanding dues are routed to Principal for write-off. Profile becomes read-only.
- **Suspended student.** Attendance shows "Suspended" instead of absent. No absent alerts. Fees continue unless the Principal says otherwise.
- **Parent sees a wrong record** after a data entry mistake linked the wrong guardian. Unlinking is immediate and logged. Any messages already sent are listed for follow-up.
- **Search on Urdu names.** Index both English and Urdu name fields.
- **Large class lists** print correctly across pages with repeated headers.

---

### M05 Session Promotion and Sections

**Features**

- **[Core]** End-of-year batch promotion: pick a class (or whole school), review the list, then promote to the next grade in the new session. Roll numbers do not change. (Legacy "Change Classes".)
- **[Core]** Bulk assign or change sections, with drag-and-drop and auto-balance by gender, merit, or alphabet.
- **[Added]** Per-student outcome: `promoted`, `promoted-conditionally` (with remarks), `detained` (repeats grade), `graduated` (Grade 10 leaves), `withdrawn`.
- **[Added]** Promotion suggestions from results (pass/fail rules), which the Principal confirms.
- **[Added]** Preview and dry run that shows the resulting strength per section before anything is saved.
- **[Added]** Undo window: the whole batch can be rolled back until the first new-session challan or attendance is recorded.
- **[Added]** Grade 10 graduation creates alumni records and final certificates.

**Edge cases**

- **Promotion before results are final.** Allowed with a warning; detentions can be corrected later in a short adjustment window.
- **Student with unpaid dues.** Promotion is never blocked by dues. Arrears move to the new session ledger.
- **Detained student** gets an enrollment in the same grade for the new session. Their previous-year records stay attached to the old enrollment.
- **Mid-year section transfer.** Effective date is required. Attendance, diary, and marks before that date stay with the old section; reports for the full year stitch both together.
- **Mid-year grade change** (rare double promotion or demotion). Requires Principal approval. Fee difference is re-billed from the next month.
- **Promotion run twice by mistake.** The system detects that students already have a new-session enrollment and skips them.
- **New section created during promotion** (strength grew). Section can be created inside the promotion screen.
- **Partial promotion failure** (network drop at student 400 of 600). Promotion runs as a job inside a transaction per class, so a class is either fully promoted or not at all. The job can be resumed.

---

### M06 Withdrawal and School Leaving Certificates

**Features**

- **[Core]** Withdrawal request (by Registrar, or by a parent from the portal), with reason, last attending date, and destination school.
- **[Core]** Clearance checklist: fee clearance from Accounts, library books returned (if library is on), ID card returned, any school property.
- **[Core]** School Leaving Certificate with serial number, issue date, class last studied, date of admission, date of leaving, conduct, and Principal signature.
- **[Core]** Withdrawn students list (Legacy "Left Students / Admn Whdrl").
- **[Core]** Withdrawn-student arrears ledger; recovery continues after leaving (see [M12](#m12-defaulters-and-recovery)).
- **[Added]** Character certificate, bonafide (enrolment) certificate, and other templated certificates.
- **[Added]** Security deposit refund calculation on withdrawal, netted against arrears.

**Edge cases**

- **SLC with dues outstanding.** Blocked by default. Principal can override with reason ("SLC issued, dues pending"), which keeps the student in the withdrawn-defaulter ledger.
- **Duplicate SLC** (original lost). Issue a copy marked "DUPLICATE" with the same serial plus a copy number. Log every issue.
- **SLC correction** after issue. The old one is cancelled and a new serial is issued. Both stay on record.
- **Withdrawal reversed** (student comes back within weeks). Re-activate the same enrollment if within the same session; otherwise re-admission with the same roll number.
- **Withdrawal mid-month.** If the last attending day is on or before the 10th, that month's tuition is waived. If it is after the 10th, the month is billed in full. Future challans already generated are cancelled automatically.
- **Advance fees paid** for months after withdrawal. Credit is refunded or adjusted against arrears.
- **Expelled student.** Certificate template differs. Access to parent portal ends at a set date.

---

### M07 ID Cards

**Features**

- **[Core]** Batch student ID cards: photo, name, roll number, class/section, blood group, emergency contact, QR/barcode, validity, school crest. Print-ready A4 sheets of 10 cards and single CR80 PVC cards.
- **[Core]** Staff ID cards with designation.
- **[Added]** QR code encodes a signed token, not personal data. Scanning with the staff app opens the student's basic profile (for gate, library, pickup checks).
- **[Added]** Reprint tracking with reprint reason. Lost-card reprints add the ID card reprint fee head to the next challan; reprints caused by school changes are free.

**Edge cases**

- Missing photo. Card generation skips the student and lists them in the job result for photo capture.
- Section changed after printing. Cards print class and section; the student is added to the free-reprint queue.
- Lost card. Old QR token is revoked so it no longer resolves.
- Long names wrap or shrink to fit without cutting off text.

---

### M08 Fee Structure and Concessions

**Features**

- **[Core]** Fee heads: tuition, admission, security, annual/development fund, registration, prospectus, exam fee, lab fee, computer fee, transport, uniform, books, stationery, late fine, ID card reprint, certificate fee, and custom heads. Each head has: frequency (one-time, monthly, annual, on-demand), refundable flag, income account code.
- **[Core]** Class-wise fee structure per session.
- **[Core]** Bulk fee revision: apply a percentage or fixed increase to a class, a level, or the whole school, with an effective month. (Legacy "Change Fee".)
- **[Core]** Concession rules (Legacy "Scholarship"), default values on tuition only: Sibling (2nd child 10%, 3rd and later children 15%), Staff Child 50%, Orphan 100%, Kinship 25%, Merit Scholarship 25% or 50% by result band, need-based (amount set per case), and custom rules created by the Accountant.
- **[Added]** Concession attributes: percent or fixed amount, which fee heads it applies to, start month, end month or "until revoked", approval status, supporting document.
- **[Added]** Stacking policy: each student receives the single highest applicable concession on each fee head; concessions never add up. Net amount never goes below zero.
- **[Added]** Approval workflow: Accountant proposes, Principal or Super Admin approves. Changes only affect challans generated after approval.
- **[Added]** Per-student fee override (for special agreements) with reason and approval.
- **[Added]** Fee structure history so any old challan can be explained.

**Edge cases**

- **Sibling order.** The eldest active child (by date of birth) is the first child and pays full fee. When the eldest leaves or graduates, the next child becomes first and discounts are recalculated from the next month.
- **Sibling across branches** counts as siblings for the concession.
- **Merit scholarship tied to results.** Renewed each session for students with 90% or above (50%) or 80–89.99% (25%) in the previous final result; others lapse. The Accountant gets a review list before the April challans.
- **Revision effective mid-session.** Unpaid challans already generated for months on or after the effective month are superseded and regenerated at the new rate; paid challans are not touched.
- **Concession revoked** (staff member left, orphan status changed). Ends from the next unbilled month. Already-paid months are not touched.
- **100% concession students** get a zero-value challan record so the ledger stays complete. It is not printed in batches and shows as "Fee waived" in the parent portal.
- **Rounding.** Every discounted line rounds half-up to the nearest rupee before totalling.
- **Service-based heads** (transport, lab) apply only to students enrolled in that service.

---

### M09 Billing and Challans

**Features**

- **[Core]** Monthly challans for April to March: single student, a section, a class, or the whole school. (Legacy "Monthly Challans (Apr–Mar)".)
- **[Core]** Combined two-month challans: Jan_Feb (winter vacation) and Jun_Jul (summer vacation) are built in; the Accountant can define further month pairs. (Legacy "Jan_Feb Challan".)
- **[Core]** Seasonal vacation discount engine (Legacy "May / Jun / Jul Discounts"). Default tuition discounts for all classes: May 25%, June 50%, July 50%, August 25%. Rules can differ per class and per category. Vacation discount is applied after the student's concession, on the remaining tuition.
- **[Core]** Annual funds challans, separate or merged with a monthly challan. (Legacy "Annual Funds".)
- **[Core]** Due dates and late fine rules (Legacy "Due Date"). Defaults: due date is the 10th of the billing month; after it, a flat PKR 100 fine plus PKR 10 per day, capped at PKR 500 per challan. Orphan and 100%-concession students are exempt.
- **[Added]** Arrears carry-forward: unpaid amounts appear on the next challan as "previous dues", itemised by month.
- **[Added]** Advance billing: parents can request one challan covering several future months, up to the end of the session. No discount is given for advance payment.
- **[Added]** Ad-hoc charges: exam fee, trip fee, fine for damage, applied to selected students.
- **[Added]** Challan states: `draft`, `issued`, `partially_paid`, `paid`, `cancelled`, `superseded`, `written_off`.
- **[Added]** Each challan has a unique number, a barcode/QR, and a 1Bill/PSID-style consumer number for bank and online payment.
- **[Added]** Batch output: one merged PDF per section, sorted by roll number, plus digital copies in the parent portal.
- **[Added]** Bank copy reconciliation: import the bank's collection file and auto-match by challan number.

**Edge cases**

- **Generating the same month twice.** The system refuses to create a second active challan for the same student and month. "Regenerate" supersedes the old one.
- **Late fine on a combined challan.** Fine is computed once per challan, not per month inside it.
- **Late fine waiver** by Accountant (small amounts) or Principal (above a threshold), with reason.
- **Fine on a 100% concession student.** No fine unless an unpaid non-waived head exists.
- **Due date falls on a holiday or weekly off day.** Moves to the next working day automatically.
- **Bank closed / strike day.** Accountant extends the due date for a batch without regenerating challans; fines recalculate.
- **Student admitted after challans for the month were batch-generated.** Admission creates their own challan; the batch is not rerun.
- **Student withdrawn after the batch.** Future challans cancel; the current month follows the withdrawal policy.
- **Vacation discount for a student admitted during vacation.** Discount applies only to the months the student is enrolled.
- **Fee revision between generation and payment.** The challan amount is fixed at issue time. The revision applies to the next challan.
- **Rounding and totals** must match exactly between screen, PDF, bank file, and ledger.
- **Batch of 1,500 challans** finishes in under 2 minutes as a background job with progress (10,000 in under 10 minutes). A failure in one student does not stop the batch; failures are listed.

---

### M10 Cash Counter and Collections

**Features**

- **[Core]** Rapid counter screen: type a roll number (or scan the challan barcode or ID card QR), see the student photo, name, class, and a 12-month status strip (paid / partial / unpaid / not due). (Legacy "Receivings (Apr–Mar)".)
- **[Core]** "Mark Paid" records cash, bank deposit, cheque, or online transfer; prints a receipt instantly (thermal or A5).
- **[Core]** Ledger updates in the same transaction as the receipt.
- **[Core]** Daily cash closing per cashier and per day: cash in hand, bank deposits, online payments, cheques, by fee head and by class. (Legacy "Daily Collection".)
- **[Added]** Cash denomination count at closing; difference (over/short) is recorded and needs Accountant sign-off.
- **[Added]** Receipt numbering from a database sequence per counter (for example `C1-000123`), never reused. Online payments use their own `ON-` series.
- **[Added]** Keyboard-only flow: roll number, Enter, amount, Enter, print. Target under 10 seconds per student.
- **[Added]** Family payment: one parent pays for all siblings in one transaction with one combined receipt and individual allocations.

**Edge cases**

- **Partial payment.** Allowed at the counter. Allocation order: oldest unpaid month first, and within each month tuition and other heads before the late fine. Receipt shows exactly what was cleared.
- **Overpayment.** The extra goes to student advance credit and is applied to the next challan automatically. Never silently lost.
- **Paying an old, superseded challan.** The counter detects it and collects against the current dues instead, showing the cashier the difference.
- **Same challan paid twice** (cash at counter and also at bank). The second payment becomes advance credit and is flagged for refund or adjustment.
- **Cheque bounces.** Payment is reversed, the challan returns to unpaid, a bounced-cheque fee can be added, and the parent is notified.
- **Receipt reversal / void.** Cashier requests with reason; Accountant approves. A reversal entry is created; the original stays visible with a "reversed" stamp. Cannot reverse after the day is closed without Principal approval.
- **Closing a day with open receipts** or a printer error: closing lists unprinted receipts and allows reprint (marked "copy").
- **Two cashiers collect from the same student at the same moment.** Row locking makes the second attempt see the updated balance before confirming.
- **Internet outage at the counter.** The counter never records money offline. The screen shows "offline, collection paused". The cashier uses a pre-numbered manual receipt book; each manual receipt is entered later in the "manual receipt entry" screen and approved by the Accountant before day closing.
- **Cashier tries to back-date a payment.** Not allowed. Only the Accountant can record a back-dated bank deposit, with reason.
- **Withdrawn student pays arrears at the counter.** Counter finds them by roll number even though inactive.

---

### M11 Online Fee Payment

**Features**

- **[Core]** Parents pay from the portal by Easypaisa, JazzCash, internet banking / 1Link 1Bill, or debit/credit card through a payment gateway.
- **[Core]** On success, the challan status, ledger, and payment history update automatically, and a digital receipt is generated and sent.
- **[Added]** Pay one challan, several months, or all children's dues in one checkout.
- **[Added]** Payment status page with retry for failed attempts.
- **[Added]** Bill presentment via 1Bill / PSID so parents can pay from any banking app using the challan consumer number.
- **[Added]** Gateway fee handling: 1Bill / PSID payments carry no charge to parents. Wallet and card payments add the gateway's convenience fee, shown before the parent confirms.
- **[Added]** Daily settlement reconciliation against the gateway's settlement report.

**Edge cases**

- **Webhook arrives twice.** Idempotency key on the gateway transaction ID; second one is ignored.
- **Webhook never arrives** but money was taken. A scheduled job queries the gateway for pending transactions every few minutes and settles them.
- **Parent closes the browser mid-payment.** Transaction stays `pending` until the gateway confirms or expires it.
- **Paid online after paying at the counter the same day.** Second payment becomes advance credit and is flagged.
- **Amount changed** (fine added) between opening checkout and paying. The checkout locks the amount for a short window; after that it must be refreshed.
- **Partial online payment** is not allowed. Online payment always clears whole challans.
- **Refunds** are initiated by the Accountant, approved by the Principal, processed through the gateway, and reflected in the ledger.
- **Chargeback / dispute.** Payment is marked disputed; Accounts gets an alert.
- **Gateway down.** Portal shows other methods and the bank challan download.
- **Card details are never stored** by the school system. Only the gateway handles them.

---

### M12 Defaulters and Recovery

**Features**

- **[Core]** Defaulter lists by month, class, section, fee head (for example "October defaulters", "Annual Funds defaulters"), with amount and days overdue. (Legacy "Defaulter Lists (Month-wise)".)
- **[Core]** One-click personalised SMS/WhatsApp reminders with exact amount and due date.
- **[Core]** Withdrawn-student defaulter ledger with recovery status and follow-up notes.
- **[Added]** Escalation stages: reminder 1, reminder 2, call log, meeting with Principal, final notice.
- **[Added]** Installment plans agreed with a family: schedule, amounts, and auto-reminders.
- **[Added]** Write-off with Principal approval and reason; written-off amounts stay in reports.
- **[Added]** Recovery dashboard: total outstanding, ageing buckets (0–30, 31–60, 61–90, 90+ days), recovered this month.
- **[Added]** Consequences for unpaid dues: report cards and admit cards are never withheld for fees. An SLC is not issued until fee clearance, unless the Principal overrides with a reason.

**Edge cases**

- **Sending reminders to a family that just paid.** The broadcaster re-checks balances at send time, not at list time.
- **Reminders to families on an installment plan** are suppressed unless an installment is overdue.
- **Several children in one family.** One combined reminder per guardian, not one per child.
- **Opt-out or invalid number.** Shown in the list; not counted as sent.
- **Reminder storms.** A family receives at most 2 fee reminders per week.
- **Defaulter list run on 1,500 students** returns in under 1 second (10,000 in under 2 seconds).

---

### M13 Attendance

**Features**

- **[Added] Attendance modes**, chosen per school and per class level or branch in [M33](#m33-feature-and-configuration-center):
  - **Daily (once per day)** — one roll call each morning by the class teacher. The Smart School's mode (Policy P2).
  - **Twice daily** — morning and after-break roll calls; a student present in only one is recorded as Half Day.
  - **Period-wise** — every timetable period is marked by the teacher taking it (needs [M15](#m15-timetable-system)). The day's status comes from a rule the school picks: present if present in the first period; present if present in at least N% of periods; or absent only if absent in every period.
  - **Hybrid** — official daily roll call by the class teacher plus period-wise marking by subject teachers. A student present in the morning but absent in a later period raises an alert to the class teacher.
  - Different class levels can use different modes (for example Daily for Playgroup to Grade 5, Period-wise for Grade 6 to Grade 10).
- **[Added]** Attendance settings per mode: which statuses exist, edit window, who approves late edits, when parents are alerted (on daily submit, on first absent period, or one end-of-day summary), quiet hours, chronic-absence thresholds, subject-wise attendance percentage on or off, and an optional minimum attendance percentage for exam eligibility.
- **[Core]** Single morning roll call per section: all students default to Present; the teacher taps the absent ones and submits. Under 60 seconds. Period roll calls use the same one-tap screen, opened from the teacher's timetable.
- **[Core]** Instant absent alert to parents on submit by SMS/WhatsApp/in-app.
- **[Added]** Statuses: Present, Absent, Late, Leave (approved), Half Day, Sick, Suspended, School Activity (trip, sports).
- **[Added]** Parent leave requests from the portal with reason and optional document. Class teacher or Principal approves. Approved leave marks the day automatically and suppresses the absent alert.
- **[Added]** Late arrival recording at the gate or by the class teacher after submission.
- **[Added]** Edit window until 12:00 the same day for the class teacher; later edits need Vice Principal approval.
- **[Added]** Section, class, and school attendance dashboards; daily "not yet marked" list for the Vice Principal at 9:00.
- **[Added]** Monthly attendance register (printable) and percentage per student.
- **[Added]** Chronic absence alerts to the class teacher and Principal when a student is below 75% for the month or has 3 consecutive absences.
- **[Added]** QR / ID-card scan at the gate records arrival time and pre-fills Present and Late; the class teacher still submits the single daily attendance.
- **[Added]** Staff self check-in register and leave in [M31](#m31-hr-staff-attendance-and-payroll); approved leave feeds the substitution manager in [M15](#m15-timetable-system).
- **[Added]** Activity attendance, separate from the official daily attendance (Policy P2 unchanged): clubs, sports teams, lab groups, after-school classes, trips, and events have their own sign-in lists. These never alter the daily record or trigger absent alerts.

**Edge cases**

- **Class teacher absent.** Substitute or Vice Principal marks attendance for that section. The record shows who marked it.
- **Attendance submitted twice** from two devices. The second submission is treated as an edit with a diff; no duplicate rows.
- **Marked absent by mistake, alert already sent.** Correction sends a follow-up "please ignore, your child is present" message automatically.
- **Holiday or closed day.** Attendance screen is disabled with the reason shown.
- **Saturday or special working day** (make-up day). Calendar marks it as working; attendance opens.
- **Student admitted today.** Appears in the list from their admission date only.
- **Student transferred between sections today.** Appears in the new section; the old section shows them as "transferred".
- **Phone offline in a classroom.** The teacher's app caches the list and queues the submission; it syncs when online. Alerts go out after sync. Conflict rules apply if someone else edited meanwhile.
- **Alert quiet hours.** Alerts are sent between 08:00 and 20:00 only.
- **Exam day.** Daily attendance is still taken once; absence from a paper is recorded separately in exam attendance ([M16](#m16-examination-management)).
- **Attendance percentage** excludes holidays and days before admission.
- **Mode changed mid-session.** The new mode starts from an effective date. Each day is reported using the mode in effect on that day, so percentages stay correct.
- **Period-wise: teacher forgets to mark a period.** A reminder goes 10 minutes after the period starts; the class teacher and Vice Principal see unmarked periods.
- **Period-wise: free period, cancelled period, or substitute.** Free and cancelled periods are not counted. A substitute marks the period from their own substitution list.
- **Period-wise: electives and split groups.** A student appears only in the periods of their own group.
- **Period-wise: several absences in a day.** Parents get at most one absence message per day (plus one follow-up if the student is marked absent after being present), never one per period.
- **Timetable changes during the day.** Period attendance follows the timetable version and substitutions active at that time.
- **Period-wise mode chosen but timetable module switched off.** The Configuration Center blocks this combination and explains why.

---

### M14 Diary and Homework

**Features**

- **[Core]** Daily class diary: homework, classwork, notes, and announcements per subject per section.
- **[Core]** Visible immediately on parent and student dashboards.
- **[Added]** Attachments (PDF, images, voice note), size limits, and preview.
- **[Added]** Post to several sections at once (same subject teacher).
- **[Added]** Schedule a post for later; due dates for assignments.
- **[Added]** Parent "seen" acknowledgement and read count for the teacher.
- **[Added]** In-app notification for each post immediately; one WhatsApp/SMS daily digest per guardian at 16:00 instead of one message per post.
- **[Added]** Weekly diary print view for parents without smartphones.
- **[Added]** Student assignment submission (photo or PDF upload) for Grade 6 to Grade 10, with teacher marking as checked.

**Edge cases**

- **Edit after parents have seen it.** Allowed; shows "edited" label and sends an update only if the due date changed.
- **Deletion** is soft and logged.
- **Teacher posts to the wrong section.** Can move the post; notifications already sent are not recalled, so a correction notice is offered.
- **No homework day.** Teacher can post "No homework" so parents know nothing was missed.
- **Holiday homework** for vacations is posted once with a long due date.
- **Large attachments** are compressed; videos are linked, not uploaded, to control storage cost.

---

### M15 Timetable System

The proposal asks for a full timetable system that works for every edge case. This module is designed accordingly.

**Features**

- **[Core]** Create and manage timetables per class and section: subject, teacher, room, period, day.
- **[Core]** Teachers see their personal timetable; parents and students see their section's timetable.
- **[Added] Bell schedules.** Multiple schedules with their own periods and breaks:
  - Regular (Monday to Thursday), Friday (shorter, prayer break). Saturday and Sunday are off; a make-up Saturday uses the Regular schedule when the calendar marks it as working.
  - Summer timing and winter timing with automatic switch dates.
  - Ramadan timing.
  - Exam days and half days.
  - Separate schedules for Pre-primary, Primary, and Secondary, each with its own start and end time.
- **[Added] Period types:** teaching, break, assembly, lunch, activity, library, games, prayer, free.
- **[Added] Rooms and resources:** classrooms, labs (science, computer), library, ground, hall, with capacity.
- **[Added] Teacher constraints:** maximum periods per day and per week, maximum consecutive periods, unavailable slots (part-time teachers), preferred slots.
- **[Added] Subject rules:** periods per week per class, double periods (labs), "not in last period", "not two days in a row", spread across the week.
- **[Added] Combined and split classes:** two sections combined for games; one section split into groups for computer lab or electives; co-teaching (two teachers in one period).
- **[Added] Clash detection in real time:** teacher double-booked, room double-booked, section double-booked, teacher over load limit, subject quota not met. Shown as red cells with a reason.
- **[Added] Auto-generate:** constraint solver proposes a full timetable; the coordinator locks some cells and regenerates the rest.
- **[Added] Drag-and-drop editor** with swap and move, and undo/redo.
- **[Added] Versions and effective dates:** draft, published, archived. A new version can be scheduled from a future date (for example after mid-term). History is kept.
- **[Added] Temporary overrides** for a single day or date range (sports week, exam week) without changing the base timetable.
- **[Added] Substitution manager:** when a teacher is on leave, list their periods for that day, suggest free teachers of the same subject first, then any free teacher, balancing substitution load fairly. Notify substitutes in-app. Substitutions are visible to the Vice Principal and the class teacher.
- **[Added] Teacher workload report:** periods per teacher, free periods, substitutions taken.
- **[Added] Views and prints:** by section, by teacher, by room, master timetable (all sections in one grid), today's view on dashboards.
- **[Added] Export** to PDF and Excel; calendar feed (ICS) for teachers.
- **[Added] Change notifications** to affected teachers and parents when a published timetable changes.

**Edge cases**

- **Teacher leaves mid-year.** All their periods show as "unassigned"; the coordinator gets a list to reassign. Substitution covers the gap until then.
- **New teacher joins.** Can take over a teacher's whole load in one action from an effective date.
- **New section created mid-year.** Copy an existing section's timetable as a starting point; clashes are highlighted.
- **Teacher teaches in two branches.** Clash detection works across branches, including travel time.
- **Bell schedule changes** (summer to winter). Periods map by order, so the same timetable applies to the new times without re-entry.
- **Friday short day** has fewer periods. Periods that do not exist on Friday are flagged if assigned.
- **Exam day.** Timetable is suspended for sections sitting exams; invigilation duties from [M16](#m16-examination-management) replace it for teachers.
- **Two substitutes for the same period** cannot be assigned. A substitute cannot be assigned during their own teaching period.
- **No free teacher available.** Options: combine with another section, assign a Vice Principal, or mark "supervised study". Recorded either way.
- **Lab room under repair.** Mark the room unavailable for a date range; affected periods are listed for moving.
- **Solver cannot satisfy all constraints.** Show which constraints conflict and let the coordinator relax one, instead of failing silently.
- **Publishing a timetable with clashes** is blocked unless each clash is explicitly accepted with a reason.
- **Parent viewing a past date** sees the timetable version that was active then.

---

### M16 Examination Management

**Features**

- **[Core]** Create exams: type (class test, monthly test, mid-term, final term, pre-board, re-sit), session, classes involved, subjects, max marks, pass marks, and weightage toward the final result.
- **[Core]** Exam timetable (date sheet) per class: subject, date, start and end time, duration. Clash checks: no student with two papers at once; teacher not invigilating two rooms at once.
- **[Core]** Teacher schedule: invigilation duties with fair distribution, plus paper setting and checking deadlines.
- **[Core]** Class schedule views and printable date sheets for parents.
- **[Added]** Paper components: theory, practical, oral, project, internal assessment, each with its own max marks.
- **[Added]** Seating plans by room with roll number ordering or mixing classes; printable door lists.
- **[Added]** Admit cards / roll number slips with photo and date sheet.
- **[Added]** Exam rooms and capacity.
- **[Added]** Question paper workflow: teacher uploads paper, Exam Controller reviews, the file is locked until the exam date, and access is limited to the author and Exam Controller.
- **[Added]** Exam attendance per paper: present, absent, medical, cheating case.
- **[Added]** Exam notifications: date sheet published, reminder the day before.
- **[Core]** Direct link to award sheets and results ([M17](#m17-marks-results-and-report-cards)).

**Edge cases**

- **Exam postponed** (holiday declared, emergency). Reschedule one paper or the whole date sheet; notifications go out; invigilation duties update.
- **Student absent from a paper.** Recorded as "Absent" and counted as zero in totals. With a medical certificate submitted within 3 school days, the student sits a re-sit paper within 2 weeks; if they miss the re-sit, the zero stands.
- **Student joins after mid-term.** Mid-term marks are missing; final result weightage is recalculated for that student or marked "N/A" according to policy.
- **Elective subjects.** Only students taking the subject appear on its date sheet and award sheet.
- **Pre-primary classes** (Playgroup to Prep) use descriptive skill-based assessment (Excellent, Very Good, Good, Needs Improvement) instead of marks.
- **Admit card for a defaulter.** Always issued. Fees never block exams.
- **Invigilator absent on the day.** Substitution manager suggests a replacement.
- **Exam on a day that later becomes a holiday.** Paper is flagged for rescheduling automatically.

---

### M17 Marks, Results and Report Cards

**Features**

- **[Core]** Spreadsheet-style award sheet per subject per section: keyboard navigation, paste from Excel, auto-save, validation against max marks. (Legacy "Award Sheet".)
- **[Core]** Tabulation engine: totals, subject percentages, overall percentage, letter grade (A+, A, B, C, D, E, F), and position in section and class.
- **[Core]** One-click branded PDF report cards per student, per section, or for the whole school.
- **[Added]** Broadsheet (all subjects, all students) for the class teacher and Principal.
- **[Added]** Mark entry states: `open` → `submitted` by teacher → `verified` by Exam Controller → `locked` → `published`.
- **[Added]** Moderation: Exam Controller can apply grace marks (with policy limits) and scaling, recorded per student.
- **[Added]** Teacher remarks, class teacher remarks, Principal remarks; remark bank for quick selection.
- **[Added]** Co-curricular and conduct grades (punctuality, neatness, behaviour).
- **[Added]** Attendance summary printed on the report card.
- **[Added]** Cumulative annual result: 10% monthly tests average, 30% mid-term, 60% final term.
- **[Added]** Pass/fail and promotion rules for Grade 1 to Grade 10: pass mark is 33% in each subject. Pass in all compulsory subjects means promoted. Fail in 1 or 2 subjects means promoted-conditionally with remarks. Fail in 3 or more means detained, confirmed by the Principal.
- **[Added]** Result analysis: subject averages, grade distribution, top performers, weak students list, teacher-wise results.
- **[Added]** Result publication to the parent portal at a scheduled time, with an SMS link.
- **[Added]** Re-evaluation requests from parents within a time window, tracked to closure.
- **[Added]** Transcript across all years from a single permanent roll number.

**Edge cases**

- **Marks entered above the maximum.** Blocked at entry. Decimal marks allowed only if the exam allows them.
- **Blank vs zero.** Blank means "not entered"; zero must be typed explicitly. Submission is blocked while blanks remain, unless marked absent.
- **Two teachers share a subject** in a section (theory and practical). Each enters their component; the total is computed.
- **Edit after lock.** Only the Exam Controller can unlock, with reason; changes are logged with before/after; published report cards are regenerated and parents are told.
- **Tie in positions.** Equal totals share a position using standard competition ranking (1, 2, 2, 4).
- **Positions** are shown on report cards for Grade 1 to Grade 10 (top 3 in section and class). Pre-primary report cards show no positions.
- **Student absent from all papers.** Report card shows "Absent" instead of a grade; excluded from ranking.
- **Withheld result.** Principal can withhold a student's result for disciplinary or examination-misconduct reasons only, never for fees. Parent portal shows "Result withheld, contact office".
- **Grade boundaries change** mid-session. Applies only to exams not yet published.
- **Report card for a student who left before the final exam** is not generated in batches; the Registrar can generate a partial-year report card on request.
- **Teacher enters marks for the wrong section.** Detected when roll numbers don't match the list; bulk move is possible before submission.

---

### M18 Announcements and Events

**Features**

- **[Core]** Create announcements for the whole school, a class, a section, a role (all teachers), or selected individuals.
- **[Core]** Always delivered as in-app notifications to parents and teachers. The sender also ticks WhatsApp/SMS and email per announcement.
- **[Added]** Rich text, images, PDFs; Urdu and English versions.
- **[Added]** Schedule publish time and expiry; pin important notices.
- **[Added]** Acknowledgement required (for example "consent for trip"), with yes/no reply and a tracking list.
- **[Added]** School events calendar: PTMs, sports day, prize distribution, holidays, exams; parents can add to their calendar.
- **[Added]** Parent–teacher meeting booking: teacher publishes slots, parents pick one.
- **[Added]** Emergency broadcast with highest priority on all channels.

**Edge cases**

- **Announcement sent to the wrong audience.** Sender can retract it from the portal; a retraction notice can be sent; SMS already delivered cannot be recalled (shown as a warning before sending).
- **Targeting a section that is later merged.** Audience is resolved at send time.
- **Parent with children in two targeted sections** gets the announcement once.
- **Consent form deadline passes.** Non-responders list for the class teacher.

---

### M19 Notifications and Messaging

**Features**

- **[Core]** Channels: SMS, WhatsApp Business API, in-app push (PWA), email.
- **[Added]** Template library with variables (student name, roll number, amount, due date, link) in English and Urdu. WhatsApp templates follow provider approval rules.
- **[Added]** Central message queue with retries, delivery status (queued, sent, delivered, read, failed), and cost per message.
- **[Added]** Channel fallback: WhatsApp first, SMS if it fails (per message type).
- **[Added]** Per-guardian preferences: preferred channel and language; opt-out for non-essential messages. Absence, emergency, and fee due messages are always sent.
- **[Added]** Rate limiting and quiet hours.
- **[Added]** Monthly SMS/WhatsApp spend report and budget alerts.
- **[Added]** Two-way inbox: parent replies on WhatsApp land in a shared inbox for the front office.
- **[Core]** Bulk send to any filtered list (see [M25](#m25-bulk-operations-engine)).

**Edge cases**

- **Provider outage.** Messages stay queued and retry with back-off; urgent messages switch channel.
- **Invalid or landline numbers** are flagged at entry and in a "fix contacts" report.
- **Duplicate sends** (job retried after a crash). Each message has an idempotency key.
- **Long Urdu SMS** splits into multiple parts and costs more; the composer shows part count and cost before sending.
- **Messages to a deceased student's family or a blocked guardian** are suppressed automatically.

---

### M20 Staff Management

**Features**

- **[Core]** Staff list with roles, status, and contact details.
- **[Core]** Super Admin adds staff, assigns roles, blocks or deactivates accounts, and deletes accounts.
- **[Added]** Staff profile: CNIC, qualifications, joining date, designation, department, subjects, emergency contact, photo, documents.
- **[Added]** Teaching assignments: class teacher of which section, subject teacher for which subjects in which sections. These drive access scopes and the timetable.
- **[Added]** Staff leave requests and approvals (detail in [M31](#m31-hr-staff-attendance-and-payroll)), feeding substitution planning.
- **[Added]** Staff children linked to staff for the Staff Child concession.
- **[Added]** Staff ID cards ([M07](#m07-id-cards)).
- **[Added]** Staff directory for internal use.
- **[Added]** Onboarding checklist and offboarding checklist (handover of classes, return of property, account deactivation).
- **[Added]** Staff attendance, leave, HR, and payroll are in [M31](#m31-hr-staff-attendance-and-payroll).

**Edge cases**

- **Delete vs deactivate.** "Delete" is a soft delete that hides the account but keeps every record they authored. Hard delete is never allowed for staff who have authored records.
- **Staff leaves mid-year.** Offboarding reassigns class teacher roles, subjects, timetable periods, and pending mark entries before deactivation; the system lists what is still assigned.
- **Rehired staff.** Reactivate the old account instead of creating a duplicate (detected by CNIC).
- **Staff member is also a parent.** One login, two views (see [3.4](#34-role-edge-cases)).
- **Blocking a teacher in the middle of mark entry.** Unsaved work in their session is discarded; saved drafts remain for the replacement.

---

### M21 Parent Portal

**Features**

- **[Core]** Multiple children on one account with a child switcher; a combined home view showing each child's today status.
- **[Core]** Real-time attendance status and monthly calendar.
- **[Core]** Digital homework diary.
- **[Core]** Fee challans to download, payment history, receipts, and online payment.
- **[Core]** Term report cards and result history.
- **[Added]** Timetable and exam date sheet.
- **[Added]** Announcements, events, PTM booking, consent forms.
- **[Added]** Leave requests and withdrawal requests.
- **[Added]** Profile change requests.
- **[Added]** Messages from the school, and parent-to-class-teacher messaging during office hours (08:00 to 16:00, Monday to Friday). Messages sent outside those hours are delivered at 08:00 the next working day.
- **[Added]** PWA install, push notifications, low-data mode.

**Edge cases**

- **Children with different guardians** (step-families). Each child shows only to their linked guardians.
- **One child withdrawn, another active.** Withdrawn child stays visible (read-only, fees and SLC) for a set period.
- **Guardian without a smartphone.** All key information also goes by SMS; challans can be printed at the office.
- **Restricted guardian** (custody order) cannot see that child at all.
- **Parent with children in two branches** sees all of them in one account.

---

### M22 Student Portal

**Features** (enabled per grade, for example Grade 6 and above)

- **[Added]** Timetable, homework, announcements, exam date sheet, results, attendance summary.
- **[Added]** Assignment submission ([M14](#m14-diary-and-homework)).
- **[Added]** No fee data and no messaging.

**Edge cases**

- Student and parent share one device. Logging out clears the session fully.
- Students cannot see other students' data, including positions beyond their own. The school's published top-3 list is the only exception.

---

### M23 Teacher Portal

**Features**

- **[Core]** Today screen: my timetable, my substitutions, attendance to mark, homework to post, marks pending.
- **[Core]** One-tap morning attendance.
- **[Core]** Diary posting for assigned sections and subjects.
- **[Core]** Award sheet entry for assigned subjects.
- **[Added]** Section list with student photos, parent phone (visible to the class teacher; masked for subject teachers, who call through the app's call button), medical alerts.
- **[Added]** Leave request; invigilation duties; announcements.
- **[Added]** Mobile-first layout usable with one hand.

**Edge cases**

- The teacher never sees fees, concessions, or ledgers (Policy P4).
- A teacher with no class teacher role does not see the attendance button.
- A teacher assigned to 8 sections can switch sections in two taps.

---

### M24 Dashboards, Reports and Exports

**Dashboards**

- **[Core]** Strength chart: active students by class, section, and gender, with totals; trend over sessions. (Legacy "Strength Chart".)
- **[Added]** Principal dashboard: strength, today's attendance, fee collection today and this month, outstanding dues, results summary, pending approvals.
- **[Added]** Accounts dashboard: collections by day and method, defaulters ageing, concessions given, online vs counter.
- **[Added]** Academic dashboard: attendance trends, result trends, homework activity.

**Reports (all exportable to Excel and PDF)**

- Students: class lists, roll lists, phone lists, new admissions, withdrawals, category-wise, birthday list, missing documents, missing B-Form.
- Finance: daily collection, monthly collection, fee register, defaulters by month, concessions register, write-offs, advance credit balances, receipt register, reversals, online settlement reconciliation, income by head. (Legacy "Fee List for Excel".)
- Attendance: daily, monthly register, chronic absentees, section comparison.
- Academic: broadsheets, result analysis, toppers, subject-wise, teacher-wise.
- Admin: messages sent and cost, audit summaries, user activity.

**Edge cases**

- Reports respect the viewer's scope; a Vice Principal for Primary never gets Secondary rows in an export.
- Large exports (whole-school ledger for several years) run as background jobs and arrive as download links.
- Every export is logged (who exported what) because exports leave the system.
- Excel files use proper number and date types, not text, so the auditor can sum columns.

---

### M25 Bulk Operations Engine

All bulk actions share one engine so they behave the same way.

**Supported bulk operations**

- **Students:** promote, assign or change sections, generate ID cards, export data, send notifications, update a field (for example transport route), import from Excel/CSV.
- **Fees:** generate monthly challans for a class or the whole school, apply fee revisions, apply or end concessions, extend due dates, waive fines, send reminders.
- **Academics:** generate report cards, publish results, import marks from Excel.
- **Staff:** import staff, assign roles.

**Engine features**

- Preview with counts and a sample before running ("this will create 1,514 challans totalling PKR X").
- Dry run that reports errors without saving.
- Background job with progress bar, cancel button, and email/in-app notice when done.
- Per-row result file: success, skipped (with reason), failed (with reason).
- Idempotent: rerunning the same job does not double-create.
- Undo for operations that support it (promotion, section changes, unpaid challan batches) within a window.
- Import templates with validation: required columns, formats, lookups (class names, roll numbers), duplicate detection.
- Approval step for high-impact jobs (whole-school fee revision, whole-school broadcast).

**Edge cases**

- Two people start the same bulk job at once. The second one is blocked while the first is running.
- Import file in a different encoding (Urdu text from older Excel). Detect and convert; show a preview.
- Excel dates and phone numbers mangled by Excel (leading zeros dropped, scientific notation). Import normalises `3001234567` to `03001234567` and rejects ambiguous values.
- Job server restarts mid-job. Job resumes from the last checkpoint.

---

### M26 Audit Logs

**Features**

- **[Core]** Log important actions: who, what entity, which record, what changed (before and after), when, from which IP/device, and why (reason field where required).
- **[Core]** Coverage at minimum: student profile edits, guardian links, admissions, withdrawals, promotions, fee structure, concessions, challans, payments, reversals, waivers, marks entry and edits, mark locks and unlocks, result publishing, attendance edits after the window, role and permission changes, logins and failed logins, exports, broadcasts, settings changes.
- **[Added]** Audit viewer with filters by user, entity, date, and action; "history" tab on every student, challan, and award sheet.
- **[Added]** Logs are append-only. Nobody, including Super Admin, can edit or delete them from the app.
- **[Added]** Retention: financial and academic audit logs kept 10 years; login logs 1 year.
- **[Added]** Alerts on sensitive events: marks changed after publish, large waiver, reversal after closing, role escalation.

**Edge cases**

- Bulk jobs log one summary entry plus per-record entries, so a 1,500-row change remains traceable without flooding the viewer.
- Changes made directly in the database (for example by IT during maintenance) are captured by database triggers, not only app code.

---

### M27 Legacy Data Migration

**Features**

- **[Core]** Import all existing MS Access data: students (all active plus withdrawn), guardians, classes, sections, fee structures, concessions, challans and receipts history, arrears, and results if available.
- **[Added]** Mapping tool from Access tables and columns to the new model; repeatable scripts.
- **[Added]** Data cleaning report: duplicates, missing B-Forms, invalid phones, inconsistent class names, negative balances.
- **[Added]** Trial migrations into a staging environment; the school verifies samples.
- **[Added]** Reconciliation: student count per class, total outstanding per class, and total collections per month must match the legacy system before go-live.
- **[Added]** Parallel run for one billing month, where both systems are used and the results are compared.
- **[Added]** Legacy roll numbers are kept as permanent roll numbers.

**Edge cases**

- Same student entered twice in Access with spelling differences. Flag and merge with Registrar review.
- Students with roll numbers that clash with each other in the legacy data. Resolve before import; never silently renumber.
- Missing history for some months. Import as an opening balance per student instead of invented challans.
- Legacy files are kept read-only in archive storage for reference.

---

### M28 System Administration

**Features**

- **[Core]** Automated daily encrypted backups, off-site, with point-in-time recovery; tested restore monthly.
- **[Added]** Environment separation: development, staging, production.
- **[Added]** Health page: database, job queue, messaging providers, payment gateways, storage usage.
- **[Added]** Integration settings: SMS, WhatsApp, payment gateways, email (secrets kept server-side only).
- **[Added]** Feature flags per module and per grade.
- **[Added]** Data retention and archiving rules: old sessions archived but searchable.
- **[Added]** Maintenance mode with a banner and scheduled window.

**Edge cases**

- Restoring a backup must not resend messages or reprocess payments; jobs created before the restore point are marked as replayed.
- A secret (gateway key) is rotated without downtime.

---

### M29 AI Assistance Layer

AI runs across the whole platform to remove repetitive work from administrators and to make every role's experience feel effortless and premium. It is built on the existing `llm/` FastAPI service (multi-provider gateway with failover, intent detection, RAG).

#### M29.1 Non-negotiable principles

1. **Manual always works.** Every feature in this document is fully usable without AI. AI appears as a suggestion, a pre-fill, a draft, or a shortcut button next to the normal manual controls. If the AI service is slow, down, over budget, or switched off, the manual flow is unchanged and nothing is blocked.
2. **A human confirms every change.** AI never saves money records, marks, attendance, concessions, promotions, or outgoing parent messages on its own. It prepares a preview; a person with the right permission clicks to accept, edit, or reject.
3. **Same permissions as the user.** AI reads data only through the same RLS-scoped API, with the signed-in user's own token. It can never show a user anything they could not open themselves.
4. **Numbers come from the database, not the model.** Figures in AI answers (balances, counts, percentages) are produced by database queries and inserted into the answer. The model writes the words around them.
5. **Privacy by default.** CNIC, B-Form, medical, and custody fields are masked before any text goes to an external model provider. Only providers with no-training and zero/short-retention terms are used. No school data is used to train models.
6. **Every AI action is audited.** The audit log ([M26](#m26-audit-logs)) records the feature used, the data scope, the suggestion, and whether the user accepted, edited, or rejected it.
7. **Switchable.** The Website Owner decides which AI features a school may have. Within that, the school's Super Admin turns AI on or off globally, per feature, and per role. Any user can hide AI suggestions from their own screens.
8. **Bilingual.** AI understands and writes English, Urdu, and Roman Urdu, and answers in the user's language.

#### M29.2 Premium experience features (all roles)

- **Command bar (Ctrl+K / search icon):** type or speak what you want ("open Ayesha Khan's profile", "October defaulters Grade 5", "print challans for 7-B") and jump straight there. Works as plain navigation even when AI is off.
- **Smart defaults everywhere:** forms pre-fill from context (current session, last used class, family details already on file).
- **Inline suggestions** that can be accepted with Tab or one click, and ignored without any effect.
- **Voice input** on phone screens for teachers and parents (Urdu and English speech-to-text).
- **Read-aloud** of messages and report summaries in Urdu for parents who prefer listening.
- **Polished UI:** light and dark themes, keyboard shortcuts on every admin screen, instant feedback, skeleton loading, and undo on non-financial actions.

#### M29.3 AI features by role

**Super Admin and Principal**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| Ask the school | Plain-language questions ("How many Grade 5 girls haven't paid October fees?", "Which sections fell below 85% attendance this week?") answered with a table, chart, and export button. Built on a fixed catalogue of safe, read-only report queries, never free-form SQL. | All reports in [M24](#m24-dashboards-reports-and-exports) |
| Morning briefing | At 09:30, a one-screen summary: today's attendance, sections not yet marked, yesterday's collections, pending approvals, exams this week, and anything unusual. | Principal dashboard |
| Anomaly alerts | Flags unusual events: many reversals by one cashier, large waivers, marks edited after lock, cash short on several days, a section's attendance suddenly dropping. Each alert links to the records. | Audit viewer and reports |
| Circular and announcement writer | Turns bullet notes into a clear notice in English and Urdu with the right tone; checks dates against the calendar. | Manual editor in [M18](#m18-announcements-and-events) |
| Fee revision simulator | Calculates the effect of a proposed revision on every student (deterministic), then explains the impact in plain words: total income change, families most affected. | Bulk fee revision preview |
| Enrollment forecast | Predicts next session's strength per class from promotions, withdrawals, and inquiry trends, and suggests how many sections to open. | Strength chart |
| Monthly management report | Drafts a narrative PDF report (academics, attendance, finance, admissions) for meetings, built on real figures. | Exported reports |

**Admin Officer / Registrar / Receptionist**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| Document scan to form | Photograph or upload a B-Form, CNIC, previous result card, or leaving certificate; fields are pre-filled. Low-confidence fields are left blank and highlighted, never guessed. | Typing the admission form |
| English–Urdu name filling | Typing the English name suggests the Urdu spelling and the reverse. | Typing both names |
| Smart duplicate and sibling finder | Fuzzy matching on names (Muhammad / Mohammad / M.), father name, CNIC, and phone finds likely duplicates and siblings during admission and migration. | Exact search |
| Data quality assistant | Weekly scan for invalid phones, missing documents, missing B-Forms, mismatched spellings; proposes fixes as a bulk list to approve. | Missing-data reports |
| Section balancing | Suggests section splits at promotion balanced by gender, results, and strength, keeping twins together or apart as the parent asked. | Manual drag-and-drop |
| Admissions inquiry chat | Website and WhatsApp chat answers admission questions (fees, age criteria, documents, test dates) and books a campus visit or test slot into the inquiry register. | Phone and walk-in inquiries |
| Certificate drafting | Drafts SLC, character, and bonafide certificate text from the student record for review. | Templates filled by hand |

**Accountant and Cashier**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| Bank and gateway reconciliation | Matches bank statement lines and gateway settlements to challans using amounts, dates, references, and names; exact matches are proposed for one-click approval, uncertain ones are listed with reasons. Target: 80%+ matched without manual searching. | Manual matching screen |
| Smart counter lookup | Find a student by loose text ("Ali s/o Ahmed class 4") when the roll number isn't known. | Roll number entry |
| Recovery assistant | Ranks defaulters by amount, age, and payment history; drafts polite, personalised reminders in the guardian's language with the payment link; suggests installment plans for long-pending families. | Defaulter list and template broadcast |
| Collection forecast | Estimates this month's expected collection and shortfall by class. | Collection reports |
| Daily closing explainer | When the cash count differs from the system, lists likely causes (unprinted receipts, reversed receipts, manual book entries pending). | Closing report |
| Concession case summary | Summarises a need-based concession application and its documents for the Principal's decision. | Reading the file |

**Exam Controller and Timetable Coordinator**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| Timetable in plain words | Requests like "keep Mr. Imran free on Friday after break" or "give 8-A two science doubles" become solver constraints; the solver (deterministic) builds the timetable and AI explains any conflicts. | Constraint forms and drag-and-drop editor |
| Substitution auto-plan | When leave is approved, a full substitution plan for the day is ready before school opens, ranked by subject match and fair load. One click to publish. | Substitution manager |
| Date sheet builder | Proposes a date sheet that spaces out heavy subjects, avoids holidays, and respects room capacity. | Manual date sheet |
| Marks anomaly check | Before lock, flags likely typos (85 vs 58), a column pasted into the wrong subject, marks above typical range, or identical marks across many students. | Manual verification |
| Result analysis narrative | Explains results by subject, section, and teacher with trends, weak topics, and students needing support. | Broadsheets and charts |

**Teachers**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| Quick attendance by voice or photo | Say "absent 12, 15, 27" or snap the paper register; absences are pre-ticked for the teacher to confirm and submit. | One-tap list |
| Diary writer | Type or say a few words ("maths ex 4.2 Q1-5 tomorrow"); AI writes a clear bilingual diary post with subject and due date filled. | Manual diary form |
| Marks from paper | Photograph a handwritten mark list; marks are filled into the award sheet with low-confidence cells highlighted. | Spreadsheet entry |
| Report-card remarks | Personalised remark drafts from each student's marks, attendance, and behaviour log; the teacher edits or rewrites. | Remark bank and free text |
| Lesson, worksheet, and quiz generator | Creates lesson plans, worksheets, and quizzes for the class's grade and syllabus chapter, with answer keys. | Teacher's own material |
| Question paper drafts | Drafts a paper from chosen chapters, marks distribution, and difficulty mix; the teacher edits before submitting to the Exam Controller. | Uploading a written paper |
| Assignment feedback helper | For Grade 6–10 submissions, suggests written feedback; the teacher decides the mark. | Manual checking |
| Parent reply drafts | Suggests a courteous reply to a parent message in the parent's language. | Typing a reply |

**Parents**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| School assistant (portal and WhatsApp) | Answers "Is school open tomorrow?", "How much do I owe?", "What is Ayesha's homework?", "When are exams?" from the parent's own children's data and school policies, in English, Urdu, or Roman Urdu. Hands off to the office with one tap. | Portal screens and office phone |
| Weekly child summary | Every Saturday: a short, friendly summary per child of attendance, homework, upcoming tests, results, and fees. | Portal screens |
| Report card explainer | Plain-language strengths, areas to improve, and simple home-study tips for each result. | Report card PDF |
| Easy leave request | "Ali has fever, he won't come for two days" becomes a filled leave request to confirm. | Leave form |
| Voice and read-aloud | Ask by voice; hear answers and notices read in Urdu. | Reading the screen |

**Students (Grade 6–10)**

| Feature | What it does | Manual equivalent kept |
|---|---|---|
| Study helper | Explains concepts from their own syllabus, gives practice questions, and checks understanding. On graded assignments it guides with hints and never hands over the final answer. | Books and teachers |
| Revision planner | Builds a day-by-day revision plan from the published date sheet. | Self-planning |

#### M29.4 How it is built

- **`llm/` service** gains task endpoints (`/ai/ocr`, `/ai/draft`, `/ai/ask`, `/ai/reconcile`, `/ai/remarks`, and so on). The existing gateway's provider failover keeps AI available when one provider is down.
- **Next.js** calls `llm/` from the server only, passing the user's Supabase JWT. `llm/` reads data from Supabase with that same JWT, so RLS applies.
- **Tools, not raw database access:** the model can call only a fixed list of read-only tools (for example `get_student_dues`, `get_section_attendance`, `run_report(template, filters)`). Any write goes back to the UI as a preview for a human to confirm.
- **Knowledge base:** school policies, calendar, fee rules, syllabus, and the user guide are indexed for RAG; Postgres `pgvector` stores embeddings.
- **Deterministic first:** where a rule or algorithm is exact (fee calculation, timetable solving, ranking, reconciliation exact-match), code does the work and AI only explains or translates requests.
- **Bulk AI work** (weekly summaries for 2,600 guardians, remarks for 1,500 students) runs in the job queue with rate limits and checkpoints.
- **Cost control:** monthly AI budget set by Super Admin; per-user rate limits; caching of repeated answers; a cheaper model for simple tasks. At 80% of budget, Super Admin is alerted; at 100%, non-essential AI features pause and manual flows continue.

#### M29.5 Edge cases

- **AI unavailable or slow (over 5 s).** AI buttons show "AI unavailable, continue manually"; forms remain fully usable.
- **Low-confidence OCR** leaves fields blank and highlighted; it never fills a guessed CNIC, B-Form, or mark.
- **No data for a question.** The assistant says the information is not available and offers the office handoff; it never invents figures.
- **Parent asks about a child not linked to them** or about another family. The scoped API returns nothing and the assistant declines.
- **Prompt injection** in uploaded documents, parent messages, or assignment files is treated as plain data. Tools are read-only, so injected text cannot change records.
- **Inappropriate or biased output.** Content filters run on all generated text; remarks and parent messages always need human review before sending. Ranking and balancing never use religion or admission category.
- **Student safety.** The study helper refuses unsafe topics. Messages showing signs of self-harm or abuse are escalated to the Principal as the designated safeguarding lead, with no automated reply beyond a supportive message and helpline information.
- **Wrong language reply.** The assistant follows the user's language setting and the language of the question.
- **Budget exhausted** mid-month: non-essential AI pauses as described above; OCR and reconciliation suggestions continue only if the Super Admin allows overspend.

#### M29.6 Success measures

| Measure | Target |
|---|---|
| Admission data entry time with document scan | From about 10 min to under 3 min per student |
| OCR field accuracy on clear scans | 95% or higher |
| Bank/gateway lines auto-matched | 80% or higher |
| Diary post time for teachers | Under 30 s |
| Report-card remarks drafted for a section of 30 | Under 2 min to review and finalise |
| Parent questions answered without office call | 60% or higher |
| Manual flow availability when AI is off | 100%, verified by tests with AI disabled

---

### M30 Extension Modules

All of these are part of the single build and go live with everything else.

| Extension | Key features | Key edge cases |
|---|---|---|
| **Transport** | Routes, stops, vehicles, drivers, student assignment, transport fee head, pickup/drop alerts | Student changes route mid-month (fee pro-rating); vehicle breakdown broadcast to one route |
| **Library** | Catalogue, issue/return by ID card QR, due dates, fines, clearance for SLC | Lost book; book issued to a withdrawn student |
| **Inventory & School Shop** | Uniform, books, stationery stock; sales linked to challans | Size exchange; stock running out mid-admission season |
| **Health / Clinic** | Visit log, medication given, parent notification, vaccination records | Allergy alert at sick-bay visit; confidential notes |
| **Visitor & Pickup Log** | Gate entry, authorized pickup verification by photo | Unauthorised person attempts pickup; alert to Principal |
| **Alumni** | Graduates directory, certificates on request | Old student needs a duplicate SLC years later |
| **Multi-branch** | Branch switcher, consolidated reports, inter-branch transfer keeping the roll number | Fee structures differ by branch; teacher in two branches |
| **Board registration** | Grade 9–10 board registration data export | Name/DOB mismatch with B-Form |

---

### M31 HR, Staff Attendance and Payroll

Built in line with Policy P3: every staff feature is transparent to the staff member, nothing is punitive, and pay never changes automatically because of attendance, lateness, or performance data.

**Features**

- **[Added]** Staff attendance register: staff check in and out with one tap in the staff app or at the reception tablet. No GPS tracking, no camera capture, no biometric data. Staff see their own record at all times.
- **[Added]** Leave management: leave types (casual, sick, annual, maternity, paternity, Hajj, unpaid), yearly entitlements, balances, carry-forward rules, approval by Vice Principal or Principal, and automatic hand-off to the substitution manager ([M15](#m15-timetable-system)).
- **[Added]** Staff self-service: own profile, documents, leave balance, attendance record, payslips, tax certificate, and timetable in one place.
- **[Added]** Salary structure per staff member: basic pay, allowances (house rent, conveyance, medical, special), annual increments with effective dates, and arrears for back-dated increments.
- **[Added]** Lawful and agreed deductions only, each shown line by line on the payslip: income tax withholding per current FBR salary slabs, EOBI contribution, provident fund (if the staff member is enrolled), and repayment of a salary advance or loan on the schedule the staff member signed.
- **[Added]** Unpaid leave is the only attendance-related pay change, and it happens only after the staff member's own unpaid leave request is approved. Lateness and check-in times never affect pay.
- **[Added]** Monthly payroll run: draft, review by Accountant, approval by Principal, lock, then payslips released to staff. Bank transfer sheet in the format of the school's bank, plus cash/cheque payment register.
- **[Added]** Salary advances and loans: request, approval, agreed instalments, balance tracking.
- **[Added]** Annual tax certificate per staff member and payroll reports (monthly payroll register, department-wise cost, EOBI and tax summaries) exportable to Excel.
- **[Added]** Professional development: training records, certificates, workshops attended, and a supportive yearly self-review with the Principal's written feedback, shared with the teacher. No scores, rankings, or league tables of teachers.
- **[Added]** Staff contracts and documents with renewal reminders (contract end, probation end).
- **[Added]** Final settlement on leaving: pending salary, leave encashment as per policy, advance recovery, and a clearance letter.

**Edge cases**

- **Forgot to check in.** Staff mark it themselves with a note; no approval chain, no penalty.
- **Increment approved after payroll lock.** Arrears are added to the next month's payslip as a separate line.
- **Staff joins or leaves mid-month.** Salary is pro-rated by calendar days in that month.
- **Tax slabs change mid-year** (federal budget). New slabs apply from their effective month; annual tax is recalculated and spread over the remaining months.
- **Payroll rerun after lock.** Only by Principal with reason; the old run is kept and the new run supersedes it; staff are told if their payslip changed.
- **Salary is confidential.** Only Super Admin, Principal, and Accountant (payroll) see salary data. Teachers see only their own. Audit log records every view of another person's salary.
- **Staff on long leave** keep their account; access to class data pauses for the leave period and returns automatically.

---

### M32 Website Owner Platform Console

The Website Owner is our team, which runs the platform and distributes it to schools. This console is separate from every school's admin area and is locked down (mandatory 2FA, IP allow-list, short sessions).

**Platform roles**

| Role | Can do | Cannot do |
|---|---|---|
| **Website Owner** | Everything in this console: schools, plans, entitlements, limits, billing, releases, templates, platform users, providers | Read a school's student, fee, marks, or staff records without a school-approved support session |
| **Platform Admin** | Create and onboard schools, edit entitlements and limits, manage templates and presets | Billing configuration; school data |
| **Platform Support** | View tickets; request and use support sessions | Change entitlements; billing |
| **Platform Billing** | Plans, prices, subscriptions, invoices, school payment status | Entitlements; school data |
| **Platform Ops** | Health, logs, backups, provider status, maintenance windows | School data; billing |

**Features**

- **[Added] School (tenant) management:** create a school, school code, subdomain and custom domain, contacts, contract dates, number of branches, status (`trial`, `active`, `read_only`, `suspended`, `archived`, `deleted`), notes.
- **[Added] Onboarding wizard:** creates the school, its first Super Admin account, applies a plan and a settings preset, loads default templates, and optionally starts a data migration ([M27](#m27-legacy-data-migration)).
- **[Added] Plans and packages:** the Website Owner defines plans (for example Basic, Standard, Premium, Enterprise) as bundles of features and limits, with a price model (per student per month, flat per month, or per year). Any school can also get custom entitlements outside its plan.
- **[Added] Feature entitlements per school:** every module and sub-feature in the feature catalogue (the same catalogue used by [M33](#m33-feature-and-configuration-center)) is set per school to one of:
  - **Granted** — the school's Super Admin may switch it on or off.
  - **Granted, locked on** — always on for that school (used for things the school must not disable).
  - **Trial until a date** — granted, then reverts automatically.
  - **Not granted, visible** — shown greyed out in the school's settings as "Not in your plan".
  - **Not granted, hidden** — not shown to the school at all.
- **[Added] Limits per school:** maximum active students, staff accounts, branches, storage, SMS and WhatsApp quotas, AI budget, and concurrent bulk jobs.
- **[Added] Usage metering:** per school and per month: active students, active users, messages sent by channel, AI usage and cost, storage, PDF jobs. Usage feeds billing and limit alerts.
- **[Added] Subscription billing for schools:** invoices, due dates, payment recording, reminders, grace period, and automatic status changes on non-payment (see edge cases). Invoices downloadable as PDF.
- **[Added] Global templates and presets:** default report cards, challans, certificates, ID cards, message templates in each language, grading schemes, fee head sets, and settings presets. Schools receive copies they can edit; template updates are offered to schools, never forced over their edits.
- **[Added] Shared or own providers:** each school either uses the platform's SMS, WhatsApp, email, AI, and payment-gateway accounts (cost billed through usage), or connects its own credentials.
- **[Added] White-label options:** per-school branding on web and documents. Mobile apps: one platform app where the user picks their school (by school code or phone number lookup), and for Enterprise schools a separately branded app built from the same code.
- **[Added] Release management:** roll new features out to selected schools first, publish release notes inside each school's admin area, and schedule maintenance windows per school or for all.
- **[Added] Support desk:** schools raise tickets from their admin area. To look inside a school's data, Platform Support requests a **support session**; the school's Super Admin approves it with a scope (which modules, read-only or edit) and a time limit (default 2 hours). Everything done in the session is logged and visible to the school.
- **[Added] Emergency access:** for a platform outage only, two platform users must approve together; the school is notified automatically and the session is fully logged.
- **[Added] Platform health dashboard:** per-school performance, error rates, job queue lag, provider status, storage, and backup status.
- **[Added] Platform audit log:** every action by any platform user, append-only.
- **[Added] School data export and offboarding:** full export of a school's data (Excel/CSV per module, PDFs of documents, and a database dump) at any time on request; after cancellation the data is kept read-only for 90 days, then deleted with a deletion certificate.
- **[Added] Settings copy:** copy a school's full configuration as a starting point for a new school or a new branch.

**Edge cases**

- **Owner removes a feature a school is using.** The school sees a 30-day notice banner. After that, the module becomes read-only: data stays viewable and exportable, nothing is deleted. Granting it again restores full use.
- **Plan downgrade puts a school over a limit** (for example 1,800 students on a 1,500-student plan). Existing students and data are untouched. New admissions are blocked once the limit is reached, with a clear message to the Super Admin, and the Website Owner is alerted.
- **Trial ends without a plan.** The school becomes read-only for 30 days, then suspended.
- **School does not pay its subscription.** After the grace period the school becomes `read_only` for admin work. Safety- and money-critical flows keep working: daily attendance and absence alerts, parents viewing data, and parents paying school fees. Staff see a banner. Nothing is deleted.
- **Dependent features.** Granting "AI parent assistant" without "Parent portal" is blocked; the console lists what else must be granted.
- **Two platform users edit the same school's entitlements at once.** Entitlements are versioned; the second save is rejected and shows the newer version.
- **School asks to leave.** Full export is delivered within 7 days.
- **Custom domain certificate fails.** The school's subdomain keeps working and the Super Admin is told.
- **Owner looks at school statistics.** The console shows only counts and usage totals, never names or records.

---

### M33 Feature and Configuration Center

This is the school Super Admin's control room. It lets a school run the platform as a simple system or as a complete one, with clicks instead of code. Super Admin can delegate parts of it (for example fee settings to the Accountant) through custom permissions.

**Control layers** (each layer works inside the one above it)

1. **Website Owner entitlement** — what the school is allowed to have ([M32](#m32-website-owner-platform-console)).
2. **School setting** — what the school switches on, and how each rule works.
3. **Branch, class-level, and role overrides** — for example period-wise attendance only for Grade 6 to Grade 10, or student portal only in one branch.
4. **Personal preferences** — language, notification channels, hiding AI suggestions.

**Features**

- **[Added] Setup wizard with one-click presets:**
  - **Essentials** — students, admissions, fees and counter, daily attendance, basic reports. All advanced menus hidden.
  - **Standard** — Essentials plus exams and report cards, diary, timetable, announcements, messaging, parent portal.
  - **Complete** — every feature the school is entitled to, switched on.
  - **Custom** — start from any preset and fine-tune.
- **[Added] Feature switches:** one searchable list of every module and sub-feature, grouped by area. Each switch shows what it does, which roles it affects, what it depends on, and what turning it off means for existing data. Switches can be scheduled for a future date and overridden per branch or class level.
- **[Added] Clean interface:** menus, dashboards, mobile app screens, reports, and notifications adapt to what is switched on. A school on Essentials never sees empty widgets or menus for features it does not use.
- **[Added] Impact preview** before saving: "Turning on period-wise attendance for Grade 6–10 adds 8 roll calls per section per day for 24 teachers." "Turning off Online Payment hides the Pay button for 2,600 guardians."
- **[Added] Validation:** combinations that cannot work together are blocked with an explanation (for example period-wise attendance without the timetable, or online payment without fees).
- **[Added] Versioning and rollback:** every change records who, when, why, and the before/after; changes can take effect from a chosen date; any earlier version can be restored.
- **[Added] Export and import of settings** as a file, to copy configuration between branches (and, through the Website Owner, between schools).
- **[Added] Demo copy:** each school gets a demo space with sample data to try settings and train staff without touching real records.
- **[Added] Locked settings:** platform rules (audit logging, no hard delete of financial records, data isolation, minimum password and 2FA rules, minimum data retention) appear with a lock and the reason.

**Settings catalogue** (every item below is a setting; The Smart School's value is in [Section 12](#12-final-decisions-register))

| Area | What the school controls |
|---|---|
| **Modules** | On/off for every module M03–M31 and every AI feature, within entitlements |
| **Academic structure** | Session start and end months; terms (2 terms, 3 terms, semesters, quarters, or none); class names and order; class levels; weekly off days; working Saturdays; school timings per level |
| **Student identity** | Roll number mode (permanent for life, new each session, or per class); format (prefix, year, branch code, padding); reuse of cancelled numbers; separate admission number on/off |
| **Admissions** | Form fields shown/required, custom fields, required documents, placement test on/off, age rules, categories, online pre-registration on/off, welcome message on/off |
| **Attendance** | Mode per class level (daily, twice daily, period-wise, hybrid); day-status rule; statuses; edit window and approvals; parent alert timing and channels; quiet hours; chronic thresholds; gate scan; leave requests; exam-eligibility minimum; activity attendance |
| **Fees** | Fees module on/off; billing frequency (monthly, two-monthly, quarterly, termly, annual); combined-month pairs; fee heads; due day; late fine type, amount, cap, grace days, exemptions; partial payments at counter and online; allocation order; concession types and values; stacking method (highest single, add up with cap, or fixed order); sibling order rule; mid-month admission and withdrawal rules; vacation discounts; advance-payment discount; rounding (1, 5, or 10); receipt numbering; payment channels; who pays gateway fees; currency, number format, and time zone |
| **Recovery** | Reminder channels, frequency cap, combined family reminders, installment plans; whether unpaid fees withhold report cards, admit cards, or the SLC |
| **Exams and results** | Exam types; grading scheme (letter bands, GPA, or descriptive) per class level; pass mark; promotion rules; weightage per exam type; positions shown per class; ranking method; re-sit and absence rules; grace mark limits; second-teacher verification; report card template and layout designer |
| **Timetable** | On/off; bell schedules; periods per day; auto-generate; substitution manager; teacher load limits |
| **Diary and homework** | On/off per level; attachments; parent acknowledgement; digest time; student submissions |
| **Communication** | Channels on/off (SMS, WhatsApp, email, push); platform-shared or own provider accounts; templates; languages; parent–teacher messaging and its hours; two-way inbox; emergency broadcast roles |
| **Portals** | Parent portal on/off and what parents see (fees, results, positions, attendance detail); student portal on/off and grades; teacher portal features |
| **Staff and HR** | Staff check-in on/off; leave types and entitlements; payroll on/off; allowed deductions; appraisal on/off |
| **AI** | Master switch; each AI feature on/off; which roles get it; monthly budget; language; masking level (can be stricter than the platform minimum, never weaker) |
| **Branding** | School name in each language, logo, colours, document headers and footers, signatures, custom domain request |
| **Security** | 2FA per role, password rules, session timeouts, IP allow-list for admin and cashier screens, data retention periods (not below the legal minimum) |
| **Roles** | Edit permissions of any school role; create custom roles; delegate parts of this Configuration Center |
| **Language and locale** | Languages offered (English, Urdu, and others), right-to-left support, date format, first day of week |

**Feature switch catalogue**

Every feature in this document ships in the one codebase and is controlled only by switches. Giving a school a feature, or taking it away, is never a code change, a redeploy, or a separate build: the Website Owner grants it ([M32](#m32-website-owner-platform-console)) and the school's Super Admin switches it on or off here. Each row below is a module switch; each item in the right column is its own sub-feature switch. New features added to the platform later join this catalogue with their own switch, off by default for existing schools.

| Module switch | Sub-feature switches |
|---|---|
| Admissions (M03) | Inquiry register · online pre-registration · placement test · document uploads · sibling detection · custom challan builder · welcome message · admission letter |
| Student records (M04) | 360° profile tabs (each tab separately) · confidential notes · behaviour and achievements log · parent change requests · phone list actions · Urdu name fields |
| Promotion and sections (M05) | Batch promotion · result-based suggestions · auto-balance sections · undo window · alumni on graduation |
| Withdrawal and certificates (M06) | Parent withdrawal requests · clearance checklist · SLC · character certificate · bonafide certificate · deposit refund on withdrawal |
| ID cards (M07) | Student cards · staff cards · QR scan profile · reprint charging |
| Fee structure and concessions (M08) | Each concession type separately · per-student overrides · approval workflow · bulk revision |
| Billing and challans (M09) | Monthly challans · combined-month challans · vacation discounts · annual funds · late fines · arrears carry-forward · advance billing · ad-hoc charges · bank file reconciliation |
| Cash counter (M10) | Counter screen · partial payments · family payment · denomination count · manual receipt book entry · cheques |
| Online payment (M11) | Each gateway separately (1Bill/PSID, Easypaisa, JazzCash, card) · pay-all-children checkout · convenience fee |
| Defaulters and recovery (M12) | Defaulter lists · reminder broadcasts · installment plans · write-offs · escalation stages · withdrawn-student ledger · each consequence (report card, admit card, SLC) |
| Attendance (M13) | Each attendance mode · absent alerts · parent leave requests · late recording · gate QR scan · chronic absence alerts · activity attendance · subject-wise percentage · exam eligibility minimum |
| Diary and homework (M14) | Diary · attachments · scheduled posts · parent "seen" · daily digest · student submissions |
| Timetable (M15) | Timetable editor · auto-generate · substitution manager · rooms and labs · temporary overrides · calendar feed · parent/student view |
| Examinations (M16) | Date sheets · invigilation duties · seating plans · admit cards · question paper workflow · exam attendance |
| Marks and results (M17) | Award sheets · moderation and grace marks · positions · remarks · co-curricular grades · cumulative results · re-evaluation requests · result publishing to parents · transcripts |
| Announcements and events (M18) | Announcements · acknowledgements/consent · events calendar · PTM booking · emergency broadcast |
| Messaging (M19) | Each channel (SMS, WhatsApp, email, push) · two-way inbox · channel fallback · spend report |
| Staff management (M20) | Staff profiles · teaching assignments · onboarding/offboarding checklists · staff directory |
| Parent portal (M21) | Portal itself · each section shown to parents (attendance, diary, fees, payments, results, timetable, announcements, leave, messages) · parent–teacher messaging |
| Student portal (M22) | Portal itself · grades it applies to · each section shown |
| Teacher portal (M23) | Each tool shown on the teacher's today screen · parent phone visibility |
| Dashboards and reports (M24) | Each dashboard · each report group · Excel export · PDF export · export watermark |
| Bulk operations (M25) | Each bulk operation separately · Excel import · undo · approval step for high-impact jobs |
| Audit logs (M26) | Audit viewer for school roles · alerts on sensitive events (logging itself is locked on) |
| Legacy migration (M27) | Migration tools · parallel-run comparison |
| AI (M29) | Master AI switch · each AI feature in M29.3 separately · voice input · read-aloud · command bar AI mode |
| Extensions (M30) | Transport · library · inventory and shop · health/clinic · visitor and pickup log · alumni · board registration (each with its own sub-feature switches) |
| HR and payroll (M31) | Staff check-in · leave management · payroll · advances and loans · tax certificates · professional development · staff self-service |
| Multi-branch | Branch management · per-branch overrides · consolidated reports |
| Languages | English · Urdu · additional languages |
| Mobile apps | Parent app access · student app access · staff app access · offline attendance |

**Edge cases**

- **Turning a module off when it has data.** Data is never deleted. Menus and screens disappear, historical records stay in reports and exports as read-only, and turning the module back on restores everything.
- **Turning off a feature others depend on.** For example turning off Fees also affects Online Payment, Defaulters, and fee AI. The system lists every dependent feature and asks for confirmation before switching them off together.
- **Rule change mid-session** (grading, fine, attendance mode, concession). Takes effect from the chosen date. Records made earlier keep the rule version they were made under.
- **Permission granted for a switched-off feature.** Ignored; the API refuses the action.
- **Mobile apps and feature changes.** Apps refresh flags when opened and every 15 minutes. A switched-off feature disappears on refresh; queued offline actions for it are rejected with a clear message.
- **Two Super Admins edit the same settings section at once.** The second save is rejected and shows the newer version.
- **Channel switched off during a broadcast.** Messages already queued for that channel are cancelled and reported; messages already sent are listed.
- **Branch override and school setting disagree.** The branch override wins for that branch; the settings screen shows where overrides exist.
- **Feature not entitled.** Shown greyed "Not in your plan" or hidden, as the Website Owner decided.
- **Preset applied over a customised setup.** The wizard shows exactly which settings will change and keeps a version to roll back to.

---

## 5. Cross-Cutting Edge Cases

These apply across modules.

**Time and calendar**

- All dates use Asia/Karachi. Jobs that run "at midnight" use school-local midnight.
- Session boundary: a payment on 31 March for April fees belongs to the new session's ledger for that month but the old session's cash book for that day.
- Leap years and month lengths in per-day fines and pro-rating.

**Concurrency and integrity**

- Money operations run inside database transactions with row locks.
- Unique constraints prevent duplicate active challans per student-month, duplicate attendance per student-day, and duplicate receipt numbers.
- Optimistic locking (version column) on profile and award-sheet edits so two editors cannot silently overwrite each other.

**Deletion and history**

- Nothing that affects money, marks, or attendance is hard-deleted. Soft delete with reason.
- Every core record keeps `created_by`, `created_at`, `updated_by`, `updated_at`.

**Identity and contacts**

- Phone numbers normalised to `03XXXXXXXXX` / `+923XXXXXXXXX`.
- CNIC and B-Form validated as 13 digits, stored without dashes, displayed with dashes.
- Names stored in English (required) and Urdu (entered when available); search covers both.

**Access**

- Every API call checks permissions server-side and in RLS.
- Parents and students never receive another student's data even in error messages or autocomplete.

**Connectivity**

- Teacher attendance works offline and syncs later.
- Cash counter does not collect money offline (see [M10](#m10-cash-counter-and-collections)).
- Pages load fast on 3G and low-end Android phones.

**Printing**

- All print layouts work on A4 and Legal, and on thermal 80 mm for receipts.
- Reprints are marked "COPY" or "DUPLICATE".

**Localisation**

- English and Urdu UI; RTL layout; Urdu font that renders in PDFs.
- Number and currency formatting: `PKR 12,500`.

---

## 6. Core Data Model

Main entities and relations. Exact columns are defined during Phase 1.

```text
platform_user ── platform_role            plan ── plan_feature (feature_key, limit)
feature_catalogue (feature_key, area, depends_on[], default_state)
school (tenant: code, subdomain, custom_domain, status, plan)
  ├─ school_entitlement (feature_key, state, limit, trial_until, version)
  ├─ school_subscription ── platform_invoice ── platform_payment
  ├─ usage_meter (metric, month, value)
  ├─ school_setting (key, value, scope: school / branch / class_level, effective_from, version, changed_by, reason)
  ├─ support_session (requested_by, approved_by, scope, expires_at)
  └─ platform_audit_log (append-only)

school ─┬─ branch (one at go-live)
        ├─ academic_session (Apr–Mar)
        ├─ class ─── section (per session) ─── class_teacher (staff)
        ├─ subject ─── class_subject (per session)
        ├─ fee_head ─── fee_structure (class × session × head × amount, effective_from)
        ├─ concession_rule
        ├─ calendar_day (working / holiday / closed / exam)
        └─ bell_schedule ─── period

student (permanent roll_no, b_form, names, dob, gender, status, photo)
  ├─ enrollment (student × session × class × section, from_date, to_date, outcome)
  ├─ guardian_link (student × guardian × relation × is_primary × portal_access × pickup_allowed)
  ├─ student_concession (rule × from_month × to_month × approval)
  ├─ document (type, file, verified_by)
  ├─ medical_info, note (confidential flag)
  └─ withdrawal (reason, last_day, slc_serial, clearance)

guardian (cnic, names, phones, email, language, channel_pref) ── user_account
staff (cnic, profile, status) ── user_account ── role_assignment (role × scope × from × to)
  ├─ staff_checkin (date, in, out, note), staff_leave (type, from, to, status), leave_balance
  ├─ salary_structure (component, amount, effective_from), increment, advance_loan (instalments)
  └─ payroll_run (month, status) ── payslip ── payslip_line (earning / deduction)
activity_group ── activity_attendance (separate from daily attendance)
family (group of guardians and students for sibling rules and combined payments)

challan (number, student, session, months[], status, due_date, version, supersedes_id)
  └─ challan_line (fee_head, gross, concession, net)
payment (receipt_no, method, amount, collected_by, counter, gateway_txn_id, status)
  └─ payment_allocation (payment × challan_line × amount)
ledger_entry (student, date, debit, credit, source)       ← single source for balances
advance_credit, refund, write_off, installment_plan, cash_closing

attendance (student × date, status, marked_by, section_id)   unique(student, date)
leave_request (student or staff, from, to, status)
diary_post (section[] × subject × teacher × content × attachments) ── diary_seen

timetable_version (status, effective_from) ── timetable_slot (section × day × period × subject × teacher[] × room)
timetable_override, substitution, room, teacher_constraint

exam (type, session, weightage) ── exam_paper (class × subject × date × time × components)
  ├─ invigilation_duty, seating_assignment, exam_attendance
  └─ mark (student × paper × component, value, status, entered_by)
result (student × exam or term, totals, grade, position, remarks, published_at, withheld)

announcement (audience rules, channels, schedule) ── announcement_ack
message (template, recipient, channel, status, cost, idempotency_key)
job (type, params, status, progress, result_file)
audit_log (actor, action, entity, entity_id, before, after, reason, ip, at)  append-only
```

---

## 7. Capacity, Performance and Scale (1,500+ Students)

The platform is sized and tested for **1,500+ students handled at once** in every screen, batch, and report, with headroom to 10,000+ students across branches. "At once" means three things, each with a hard target below: showing all records together, processing all records in one operation, and serving all families at the same time.

### 7.1 Sizing basis

| Item | Go-live sizing | Design ceiling |
|---|---|---|
| Active students | 1,500 | 10,000 |
| Guardians (accounts) | 2,600 (about 1.75 per student) | 17,500 |
| Staff accounts | 120 | 800 |
| Sections | 50 (about 30 students each) | 350 |
| Concurrent users at peak | 1,000 | 5,000 |

### 7.2 Yearly data volume at 1,500 students

| Data | Rows per year | 10-year total | Notes |
|---|---|---|---|
| Attendance | 1,500 × 220 days = 330,000 | 3.3 million | One row per student per school day (Policy P2) |
| Challans | 1,500 × 12 = 18,000 | 180,000 | Plus about 90,000 challan lines per year |
| Payments and allocations | about 25,000 | 250,000 | Counter and online |
| Ledger entries | about 60,000 | 600,000 | Debits and credits |
| Marks | 1,500 × 9 subjects × 8 exams ≈ 108,000 | 1.1 million | Components counted separately |
| Diary posts | about 25,000 | 250,000 | Attachments in Storage |
| Messages | about 150,000 | 1.5 million | Alerts, reminders, broadcasts |
| Audit log | about 1.5 million | 15 million | Partitioned by month |

Postgres handles these volumes easily on a single primary when the indexes in 7.4 exist. The largest table (audit log) is partitioned by month so it never slows the working tables.

**File storage at 1,500 students:** photos 1,500 × 200 KB ≈ 300 MB; documents 1,500 × 5 × 500 KB ≈ 3.75 GB; generated PDFs (challans, report cards, receipts) about 5 GB per year. Plan for 25 GB in year one, growing about 8 GB per year. Old PDFs move to cold storage after 2 years and are regenerated on demand from stored data if the file is missing.

### 7.3 "All 1,500 at once" targets

Every target is measured on the production environment with a seeded dataset of **4,500 students** (3× go-live), so 1,500 is comfortably inside the tested range.

| Operation on 1,500+ students | Target |
|---|---|
| Open the student directory showing all 1,500 rows (virtual scroll, sort, filter) | First paint under 1 s; scrolling at 60 fps |
| Search by roll number, name, father name, CNIC, or phone | Under 200 ms |
| Open a 360° student profile | Under 500 ms |
| Import 1,500 students from Excel (validate + save) | Under 60 s |
| Generate 1,500 monthly challans (rows + merged PDFs) | Under 2 min |
| Generate 1,500 report cards (PDF) | Under 5 min |
| Generate 1,500 ID cards (print sheets) | Under 5 min |
| Promote the whole school (1,500 enrollments) | Under 60 s |
| Apply a fee revision to all 1,500 students | Under 60 s |
| Defaulter list across all 1,500 students | Under 1 s |
| Export full student data or full fee register for 1,500 students to Excel | Under 30 s |
| Queue a broadcast to all families (2,600 guardians) | Under 10 s to queue; delivery paced by provider limits, about 15 min for WhatsApp |
| Strength chart and Principal dashboard | Under 1 s |
| Morning roll call: 50 sections submitting within 15 minutes | Each submit under 500 ms; absent alerts queued within 5 s |
| Result day: 1,000 parents logging in within 10 minutes | Report card opens under 2 s |
| Fee due date: 300 online payments within one hour | Each confirmation within 30 s of gateway success |
| Cash counter | Under 10 s per student end to end |

### 7.4 How the platform meets these targets

**Database**

- Indexes: unique `students(roll_no)`; `students(b_form)`; trigram (`pg_trgm`) indexes on English and Urdu names and father name for fuzzy search; `guardians(phone)`, `guardians(cnic)`; `enrollments(session_id, section_id)`; unique `attendance(student_id, date)` plus `attendance(section_id, date)`; unique active challan per `(student_id, session_id, month)`; `challans(status, due_date)`; `payments(created_at, counter_id)`; `marks(exam_paper_id, student_id)`; `ledger_entries(student_id, created_at)`.
- Balances come from a maintained `student_balance` table updated in the same transaction as each ledger entry, so defaulter lists never sum the whole ledger.
- Dashboards (strength chart, collections, attendance summary) read from summary tables refreshed by triggers or every 5 minutes, not from raw tables.
- Audit log and messages partitioned by month.
- Keyset pagination on all server lists; no `OFFSET` scans.
- Connection pooling through Supabase's pooler in transaction mode, so 1,000+ concurrent users share a small number of database connections.
- RLS policies use indexed columns (`school_id`, `branch_id`, `section_id`, guardian-student link table) and cached role claims, so security checks add no table scans.

**Bulk work**

- All operations over many students run in the job queue ([M25](#m25-bulk-operations-engine)), never inside a page request.
- Writes are done in chunks of 500 rows per transaction, with a checkpoint after each chunk so a restart resumes where it stopped.
- PDF generation runs in parallel workers (4 workers at go-live), each writing to Storage; the merged section PDF is assembled at the end.
- Messages are sent by a rate-limited dispatcher that respects each provider's per-second limits and retries with back-off.

**Frontend**

- The directory, award sheet, and counter grids use virtualised tables, so 1,500 rows render as only the visible rows.
- Search runs server-side with debouncing; the browser never downloads the full student list for search.
- Static assets served through a CDN; pages for parents are small and cache-friendly for low-end Android phones on 3G/4G.
- Teacher attendance and award sheets cache their section list locally so a slow network does not block the screen.

**Infrastructure at go-live**

- Supabase on a paid plan with dedicated database compute of at least 2 vCPU and 4 GB RAM, point-in-time recovery enabled, and daily off-site backups.
- Next.js hosted on Vercel (or equivalent) with automatic scaling.
- Job workers sized for 4 parallel PDF workers and 1 message dispatcher.
- Upgrade path to 10,000 students: raise database compute to 4 vCPU / 16 GB, add a read replica for reports and exports, and raise PDF workers to 8. No schema change is needed.

### 7.5 Load and scale testing (mandatory before go-live)

- Seed staging with 4,500 students, 7,800 guardians, 150 sections, and 3 years of history.
- Run k6 load tests for: morning roll call (150 teachers in 15 minutes), result day (3,000 parents in 10 minutes), fee due date (900 online payments in one hour), counter rush (6 cashiers in parallel for 2 hours).
- Run every bulk job in 7.3 on 4,500 students and confirm it finishes inside 3× the 1,500 target.
- Monitor p95 latency, database CPU (must stay under 70%), connection count, and job queue lag. A failed target blocks go-live until fixed.

### 7.6 Other non-functional requirements

| Area | Requirement |
|---|---|
| Availability | 99.5% during school hours (07:00–17:00 PKT) |
| Backups | Daily full plus point-in-time recovery; RPO ≤ 15 min, RTO ≤ 4 h; restore tested monthly |
| Browser support | Last 2 versions of Chrome, Edge, Safari, Firefox; Android 9+ Chrome; iOS 15+ Safari |
| Accessibility | WCAG 2.1 AA for portals; minimum 44 px tap targets on teacher screens |
| Data retention | Student master records and results kept permanently; financial and attendance records kept 10 years; login logs 1 year |
| Monitoring | Error tracking, uptime checks, slow-query log, and job-failure alerts sent to IT Admin and Super Admin |

### 7.7 Platform scale (many schools)

| Item | Target |
|---|---|
| Schools on shared infrastructure | 100 schools at an average of 1,500 students (150,000 students) |
| Largest single school | 10,000+ students |
| Concurrent users across the platform | 25,000 |
| Feature-flag and settings lookup | Under 1 ms (cached per school, refreshed on change) |

- **Indexes start with `school_id`** on every tenant table, and high-volume tables (attendance, messages, audit log) are partitioned, so one school's growth does not slow another.
- **Fair job queue:** bulk jobs are scheduled per school with a concurrency cap, so one school's 10,000 report cards cannot block another school's challans.
- **Per-school rate limits** on APIs, messaging, and AI.
- **Dedicated option:** a very large school or an Enterprise plan can be placed on its own database project with the same code; the Website Owner moves it without the school noticing.
- **Load test:** 20 schools running their morning roll call and fee batches at the same time, on top of the single-school tests in 7.5.

---

## 8. Security and Privacy

- **Authentication:** strong passwords, OTP, 2FA for privileged roles, session timeouts (shorter for cashier and admin screens).
- **Authorisation:** role and scope checks in the API plus Postgres Row Level Security on every table.
- **Data isolation (Policy P4):** tested with automated tests per role. For example, a parent token requesting another student's report must return "not found".
- **Children's data:** minimum data collected; photos and documents in private storage with short-lived signed URLs; no public links.
- **Secrets:** gateway and messaging keys stay server-side; never in `NEXT_PUBLIC_` variables.
- **Payments:** card data never touches the school system; gateway-hosted checkout only; webhook signatures verified.
- **Transport and storage:** HTTPS everywhere; encrypted backups.
- **Exports:** logged; PDFs and Excel files of student, contact, and fee lists carry a watermark with the exporting user's name and time.
- **Rate limiting** on login, OTP, search, and public forms.
- **Pakistani data protection** expectations and school policy respected; a privacy notice for parents at admission.
- **Tenant isolation:** every query is filtered by `school_id` through RLS; automated tests prove a user of one school cannot read another school's data, even with a crafted request.
- **Platform team access:** platform users never see school records by default. Access happens only through school-approved support sessions or dual-approved emergency access, all logged and visible to the school.
- **Incident response:** documented steps for suspected breach, including who to inform at the school.

---

## 9. Legacy Screen Mapping

Every legacy MS Access button has a home in the new system.

| Legacy button | New module | Feature |
|---|---|---|
| Student Data | [M04](#m04-student-records-and-directory) | Roll-number directory, search, 360° profile |
| New Admission | [M03](#m03-admissions-and-initial-challan) | Admission form plus custom 3-part challan |
| Due Date | [M09](#m09-billing-and-challans) | Due date rules and late fines |
| Name List / Roll No List | [M04](#m04-student-records-and-directory) | Printable class registers |
| Phone List | [M04](#m04-student-records-and-directory), [M19](#m19-notifications-and-messaging) | Contact directory with call/SMS/WhatsApp |
| Scholarship | [M08](#m08-fee-structure-and-concessions) | Concession rule manager |
| Daily Collection | [M10](#m10-cash-counter-and-collections) | Daily closing with cash/bank breakdown |
| Strength Chart | [M24](#m24-dashboards-reports-and-exports) | Live strength dashboard |
| Award Sheet | [M17](#m17-marks-results-and-report-cards) | Spreadsheet marks entry and broadsheet |
| Left Students / Admn Whdrl | [M06](#m06-withdrawal-and-school-leaving-certificates), [M12](#m12-defaulters-and-recovery) | Withdrawal, SLC, withdrawn arrears |
| Change Fee | [M08](#m08-fee-structure-and-concessions) | Bulk fee revision |
| Change Classes | [M05](#m05-session-promotion-and-sections) | Session promotion keeping roll numbers |
| Fee List for Excel | [M24](#m24-dashboards-reports-and-exports) | Excel exports |
| Create Section / Section List | [M02](#m02-school-setup-and-configuration) | Section configuration with teacher allocation |
| Monthly Challans (Apr–Mar) | [M09](#m09-billing-and-challans) | Single and batch monthly challans |
| Jan_Feb Challan | [M09](#m09-billing-and-challans) | Combined two-month challans |
| Annual Funds | [M09](#m09-billing-and-challans) | Annual funds challans |
| May / Jun / Jul Discounts | [M09](#m09-billing-and-challans) | Vacation discount engine |
| Receivings (Apr–Mar) | [M10](#m10-cash-counter-and-collections) | Roll-number counter with 12-month strip |
| Defaulter Lists (Month-wise) | [M12](#m12-defaulters-and-recovery) | Month-wise defaulters plus reminders |

---

## 10. Delivery Roadmap

The system is built once and goes live complete. The phases below are build stages before that single go-live, not versions. Each stage ends with a demo and sign-off by the school; nothing goes to live users until stage 6.

| Phase | Focus | Modules | Exit criteria |
|---|---|---|---|
| **0. Foundation** | Project setup and design | Architecture, multi-tenant Supabase schema, RLS framework, auth, roles and scopes, feature catalogue, entitlement and settings engine, Website Owner console (M32) basics, Configuration Center (M33) shell with presets, audit log triggers, UI kit (English/Urdu), job queue, PDF service | Two test schools run side by side with no data leakage; a feature switched off disappears from menus, APIs, and apps; staff can log in with roles; design system approved |
| **1. Core Setup and Admissions** | School structure and students | M01, M02, M03, M04, M07, M20 (basic), M26; AI: command bar, document scan to form, English–Urdu names, duplicate/sibling finder | Admission end-to-end with roll number, challan PDF, welcome SMS; directory and search; ID cards; admission works identically with AI off |
| **2. Fee Billing and Counter** | Money | M08, M09, M10, M24 (finance reports), M25 (fee bulk ops); AI: smart counter lookup, fee revision simulator, closing explainer | Batch monthly, Jan_Feb, annual, vacation discounts; counter under 10 s; daily closing matches cash; Excel exports |
| **3. Academics and Attendance** | Daily teaching tools | M13, M14, M15, M16, M17, M23; AI: voice/photo attendance, diary writer, marks from paper, remarks, marks anomaly check, timetable requests, substitution auto-plan, date sheet builder, lesson/quiz/paper generators | Morning roll call with alerts; diary; full timetable with substitutions; exams, award sheets, report cards |
| **4. Recovery, Portals and Communication** | Parents and outreach | M11, M12, M18, M19, M21, M22, Principal dashboard; AI: reconciliation, recovery assistant, circular writer, parent assistant (portal and WhatsApp), weekly child summary, report card explainer, easy leave request, admissions inquiry chat | Online payments reconciled; defaulter broadcasts; parent portal with multi-child; announcements and events |
| **5. Extensions, HR and Mobile Apps** | Full coverage | M30 modules, M31 HR/attendance/payroll, activity attendance, native Android and iOS apps, M06, M28; AI: student study helper, revision planner, enrollment forecast, collection forecast, monthly management report, assignment feedback helper, data quality assistant, section balancing, Ask the school, morning briefing, anomaly alerts, certificate drafting | Every module in this document accepted in UAT; apps approved on Google Play and the App Store |
| **5b. Platform completion** | Selling to many schools | Full M32 (plans, billing, usage, support sessions, releases, white-label), full M33 settings catalogue, demo spaces, onboarding wizard | A new school can be created, configured from a preset, and used end to end without developer help |
| **6. Migration and Single Go-Live** | Real data and rollout | M27, M05 (first live promotion), training for every role | Legacy data reconciled; parallel run for one month passes; load tests in Section 7 pass; full regression passes with AI switched off; whole system goes live together |

**Suggested build order inside each phase:** database and RLS first, then API/server actions, then UI, then PDFs and notifications, then tests and audit checks.

---

## 11. Testing and Acceptance

- **Configuration matrix tests:** the full suite runs on the Essentials, Standard, and Complete presets and on The Smart School's configuration; every module is tested switched off to prove nothing else breaks; every attendance mode, grading scheme, and fee rule option has its own tests.
- **Tenant isolation tests:** two or more schools in every test run; any cross-school read is a failure.
- **Unit tests** for fee calculation, concession stacking, late fines, pro-rating, payment allocation, grading, ranking, and timetable clash detection. These are pure functions with table-driven tests covering every edge case in this document.
- **Database tests** for RLS: one test per role proving what it can and cannot read or write.
- **Integration tests** for admission → challan → payment → ledger → receipt; attendance → alert; marks → lock → publish → report card.
- **Payment gateway sandbox tests** including duplicate webhooks, missing webhooks, refunds.
- **AI tests:** the full regression suite runs once with AI switched off to prove every manual flow works; AI permission tests prove a user's assistant cannot reach data outside their scope; OCR and reconciliation accuracy are measured on a labelled sample set; prompt-injection tests on uploaded documents and parent messages.
- **Load tests** for the morning attendance peak and the fee closing peak.
- **Migration rehearsals** with reconciliation reports signed by the Accountant.
- **User acceptance testing** with the Principal, one Accountant, one Cashier, three teachers, and five parents before each phase sign-off.
- **Print tests** on the school's actual printers (challan, receipt, ID card, report card).

---

## 12. Final Decisions Register

Platform decisions (D51 onwards) are fixed for the platform. School decisions (D1–D50) are The Smart School's configuration and the default values for every new school; each one is a setting in the Configuration Center ([M33](#m33-feature-and-configuration-center)), which any school's Super Admin can change. Changes are audit-logged and apply only to records created afterwards.

### 12.1 Decisions

| # | Topic | Final decision |
|---|---|---|
| D1 | Roll number format | Plain integer. Legacy numbers kept. New admissions continue from the highest legacy number + 1. |
| D2 | Roll number reuse | Never reused. Cancelled admissions keep their number as "void". Re-admitted students get their original number back. |
| D3 | Currency | PKR, whole rupees, `bigint`. Round half-up per line. |
| D4 | Partial payments | Allowed at the counter. Not allowed online. |
| D5 | Payment allocation | Oldest unpaid month first; within a month, fee heads before late fine. Overpayment becomes advance credit. |
| D6 | Due date and late fine | *Default:* due on the 10th; PKR 100 flat + PKR 10 per day after, capped at PKR 500 per challan. Orphan and 100%-concession students exempt. Holiday due dates move to the next working day. |
| D7 | Sibling concession | Eldest active child pays full. *Default:* 2nd child 10%, 3rd and later 15%, on tuition only. |
| D8 | Other concessions | *Default:* Staff Child 50%, Orphan 100%, Kinship 25%, Merit 25% (80–89.99%) or 50% (90%+), need-based per case. Tuition only. |
| D9 | Concession stacking | Highest single concession per fee head wins; concessions never add up. |
| D10 | Mid-month admission | On or before 15th: full month. After 15th: 50% tuition. Annual funds always full. |
| D11 | Mid-month withdrawal | Last day on or before 10th: month waived. After 10th: full month. |
| D12 | Vacation discounts | *Default:* May 25%, June 50%, July 50%, August 25% of tuition, all classes, applied after concession. |
| D13 | Combined challans | Jan_Feb and Jun_Jul built in. Accountant can add more pairs. |
| D14 | Advance payment | Allowed up to session end; no advance discount. |
| D15 | Gateway fees | 1Bill/PSID free for parents. Wallet and card convenience fee paid by the parent and shown before payment. |
| D16 | Payment channels | Counter (cash, cheque, bank deposit), 1Link 1Bill/PSID, Easypaisa, JazzCash, debit/credit card via a bank-hosted gateway. |
| D17 | Defaulter consequences | Report cards and admit cards never withheld for fees. SLC requires fee clearance unless the Principal overrides with a reason. |
| D18 | Fee reminders | One combined reminder per guardian; at most 2 per week; suppressed for families on a current installment plan. |
| D19 | Attendance | Once per day. Teacher edit window until 12:00; later edits need Vice Principal approval. Alerts only between 08:00 and 20:00. |
| D20 | Chronic absence alert | Below 75% in a month, or 3 consecutive absences. |
| D21 | Staff attendance | One-tap self check-in in the app or at reception; no GPS, camera, or biometrics; never affects pay. |
| D22 | School week | Monday to Thursday regular day; Friday short day; Saturday and Sunday off; make-up Saturdays set in the calendar. |
| D23 | Pre-primary assessment | Playgroup, Nursery, Prep: descriptive grades (Excellent, Very Good, Good, Needs Improvement); no marks, no positions. |
| D24 | Grading (Grade 1–10) | A+ 90–100, A 80–89.99, B 70–79.99, C 60–69.99, D 50–59.99, E 33–49.99, F below 33. |
| D25 | Pass and promotion | 33% per subject. All passed: promoted. 1–2 fails: promoted-conditionally. 3+ fails: detained, Principal confirms. |
| D26 | Annual result weightage | Monthly tests 10%, mid-term 30%, final term 60%. |
| D27 | Positions | Grade 1–10: top 3 in section and class shown; standard competition ranking for ties. |
| D28 | Exam absence | Counted as zero. Medical certificate within 3 school days gives a re-sit within 2 weeks. |
| D29 | Student portal | Grade 6 to Grade 10. No fee data, no messaging. Assignment submission on. |
| D30 | Teacher-own-child marks | Allowed; a second teacher of the same subject must verify before lock. |
| D31 | Parent–teacher messaging | On, office hours 08:00–16:00 Monday to Friday; out-of-hours messages held until next working day. |
| D32 | Homework notifications | In-app per post; one WhatsApp/SMS digest per guardian daily at 16:00. |
| D33 | Messaging providers | WhatsApp Business Platform (Cloud API through an approved provider) as primary; branded (masked) SMS through a PTA-compliant local aggregator as fallback; email for statements. Monthly spend alert at a Super Admin-set budget. |
| D34 | Counter offline | No offline money entry. Pre-numbered manual receipt book, entered later with Accountant approval. |
| D35 | Receipt numbers | One sequence per counter (`C1-`, `C2-` …) and `ON-` for online. Never reused. |
| D36 | ID cards | A4 sheets of 10 and single CR80. Lost card reprint charged; school-caused reprint free. |
| D37 | Multi-branch | `branch_id` on all records from day one; global roll numbers; branch UI appears when a second branch is created. |
| D38 | Data retention | Students and results permanent; finance and attendance 10 years; audit logs 10 years; login logs 1 year. |
| D39 | Language | English and Urdu UI, RTL for Urdu; templates in both languages. |
| D40 | Apps | Web app (installable PWA) plus native Android and iOS apps (React Native / Expo) for parents, students, and staff, all at go-live. |
| D41 | Extensions | Transport, Library, Inventory and School Shop, Health/Clinic, Visitor and Pickup Log, Alumni, and Board Registration are built and go live with everything else. |
| D42 | Capacity | Built, load-tested, and accepted for 1,500+ students with tests run at 4,500 (Section 7). |
| D43 | AI features | The full AI Assistance Layer in [M29](#m29-ai-assistance-layer) is built with its modules and goes live with everything else. |
| D44 | AI and manual work | Every feature works fully without AI. AI only suggests, pre-fills, and drafts; a person confirms every saved change and every outgoing parent message. |
| D45 | AI data access | AI reads only through the user's own RLS-scoped access, uses read-only tools, masks CNIC/B-Form/medical/custody fields, and uses providers with no-training terms. |
| D46 | AI controls | Global, per-feature, and per-role switches for Super Admin; personal hide option for every user; monthly AI budget with alert at 80% and pause of non-essential AI at 100%. |
| D47 | Payroll | Full payroll in [M31](#m31-hr-staff-attendance-and-payroll): salary structure, increments, FBR tax, EOBI, provident fund, agreed loan instalments, payslips, bank transfer sheet. No deductions from attendance, lateness, or performance. |
| D48 | Unpaid leave | Only an approved unpaid leave request reduces pay, pro-rated by calendar days. |
| D49 | Activity attendance | Separate sign-in lists for clubs, sports, labs, after-school classes, and trips; never changes daily attendance. |
| D50 | Staff development | Training records and a supportive yearly self-review with Principal feedback; no teacher scores or rankings. |
| D51 | Platform model | One multi-tenant platform serving many schools from one codebase; each school isolated by `school_id` and RLS. |
| D52 | Website Owner control | The Website Owner grants features per school as Granted, Granted-locked-on, Trial, Not granted (visible), or Not granted (hidden), and sets per-school limits. |
| D53 | School control | Each school's Super Admin switches every granted feature on or off and sets every business rule in M33, with presets Essentials, Standard, Complete, and Custom. |
| D54 | Locked platform rules | Audit logging, no hard delete of financial records, tenant and role data isolation, minimum security rules, and minimum data retention cannot be switched off by any school. |
| D55 | Attendance modes | Daily, twice daily, period-wise, and hybrid, selectable per class level and branch. The Smart School uses Daily. |
| D56 | Feature removal | Switching off or losing a feature never deletes data; the module becomes hidden or read-only and returns fully when switched back on. |
| D57 | Platform team access | No default access to school data; only school-approved, time-limited support sessions or dual-approved emergency access, all logged. |
| D58 | School subscription | Plans priced per student per month, flat monthly, or yearly; non-payment leads to read-only after a grace period, with attendance alerts and parent fee payment kept working. |
| D59 | Mobile apps | One platform app with school selection for all schools; separately branded apps for Enterprise schools. |
| D60 | Feature delivery | Every feature is controlled by switches in the feature catalogue; no per-school code changes, builds, or deployments are ever needed to add or remove a feature. |
