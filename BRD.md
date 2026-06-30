# Business Requirement Document (BRD)

## Project Name: Last-Minute Life Saver
### Hackathon: Vibe2Ship
### Problem Statement: The Last-Minute Life Saver

---

## 1. Document Control
*   **Version:** 1.1.0
*   **Date:** June 30, 2026
*   **Author:** Hackathon Project Team
*   **Status:** Approved / Release Ready

---

## 2. Executive Summary & Problem Statement

### 2.1. The Problem
Students, professionals, and entrepreneurs frequently miss critical deadlines, assignments, meetings, bill payments, interviews, and other vital commitments. Existing productivity tools rely on passive reminders (like static push notifications or basic email alerts) that are easy to ignore, swipe away, and do little to help users actually plan, execute, or complete their tasks. Consequently, when multiple high-stakes, close-proximity deadlines converge, users experience "urgency paralysis."

There is a critical, market-wide need for an active, AI-powered companion that proactively assists users in planning, prioritizing, and executing tasks before critical deadlines are missed.

### 2.2. Solution Overview
**Last-Minute Life Saver** is a full-stack AI-powered productivity web application that goes beyond traditional, passive reminder utilities. Instead of merely notifying users, it actively helps them understand what needs to be done, when, and in what order using the power of Google's Gemini AI.

The application integrates deeply with Google's ecosystem:
1.  **Reads Gmail** to automatically detect and extract deadline-related emails.
2.  **Uses Gemini 2.0 Flash** to intelligently prioritize tasks with explicit reasons and suggested time slots.
3.  **Schedules Work Blocks** directly on the user's Google Calendar with a single click.

The core philosophy is strictly **agentic**: the application takes meaningful action on behalf of the user rather than just showing raw information.
*   Scanning Gmail creates real, pre-populated tasks autonomously.
*   Prioritizing triggers Gemini to analyze, explain, and recommend work slots.
*   Syncing to Calendar creates color-coded calendar events complete with multi-stage reminders.

---

## 3. Product Vision & Goals
*   **Agentic Productivity:** Shift the user from passive observers of lists to active, automated executers with one-click workflows.
*   **Ecosystem Consolidation:** Unify the inbox (Gmail), the queue (Firestore database), the schedule (Google Calendar), and cognitive assistant (Gemini 2.0 Flash) into a cohesive interface.
*   **Zero-Friction Triaging:** Automate task discovery and prioritization so users spend mental energy on doing rather than managing.

---

## 4. Key Functional Modules & Detailed Requirements

### 4.1. Gemini AI Task Prioritization
*   **Requirement ID:** FR-1.1
*   **Description:** The system must allow users to select or add tasks with deadlines, then click **"Prioritize with Gemini"** to initiate a deep cognitive triage.
*   **Details:**
    *   **Core Engine:** Google's **Gemini 2.0 Flash**.
    *   **Inference Rules:** Gemini analyzes the task title, deadline, and context to assign priority levels (`urgent`, `high`, `medium`, `low`).
    *   **Outputs:** Generates a human-readable reason detailing *why* the priority was assigned, along with a suggested work time slot.
    *   **Local Fallback:** In the event of API quota limits, a smart deterministic scheduler automatically calculates priority based strictly on deadline proximity (see Smart Deadline Intelligence).

### 4.2. Agentic Gmail Deadline Extraction
*   **Requirement ID:** FR-2.1
*   **Description:** The system must scan the authenticated user's Gmail inbox for deadline-related emails from the past 7 days.
*   **Details:**
    *   **Autonomous Operation:** Scans are performed programmatically with a single click — no manual copying or text scraping required.
    *   **Query Filtering:** Utilizes Gmail query parameters looking for indicators such as `deadline`, `submit`, `urgent`, `due`, `reminder`.
    *   **Task Generation:** Automatically parses matching emails to create tasks in Cloud Firestore, pre-populating the title from the email subject line and flagging them as High Priority.

### 4.3. One-Click Google Calendar Auto-Scheduling
*   **Requirement ID:** FR-3.1
*   **Description:** The system must sync all triaged tasks directly into the user's Google Calendar.
*   **Details:**
    *   **Scheduler Mapping:** Events are scheduled based on the specific dates and time constraints defined by the user during task creation.
    *   **Visual Color-Coding:** Calendar events are styled and categorized based on priority levels:
        *   **Urgent:** Red Color Code
        *   **High:** Orange Color Code
        *   **Medium:** Yellow Color Code
        *   **Low:** Green Color Code
    *   **Smart Reminders:** Automatically appends push notification reminders to each calendar event at exactly **60 minutes** and **10 minutes** before the scheduled start time.

### 4.4. Real-time Task Dashboard
*   **Requirement ID:** FR-4.1
*   **Description:** A fully responsive, premium dark-themed dashboard displaying live, real-time metrics and task details.
*   **Details:**
    *   **Visual Metrics:** Real-time counters showing *Total Tasks*, *Urgent Count*, and *High Priority Count*.
    *   **Task List Display:** Shows deadline badges, custom color accents, AI-generated reasonings, and recommended execution times.
    *   **State Syncing:** Real-time bidirectional data binding with Cloud Firestore so updates are synchronized across multiple concurrent sessions instantly.

### 4.5. Secure Google OAuth 2.0 Authentication
*   **Requirement ID:** FR-5.1
*   **Description:** Unified secure sign-in mechanism through Google accounts.
*   **Details:**
    *   **Identity Provider:** Firebase Authentication (Google Identity Provider).
    *   **Scope Approvals:** Requests comprehensive OAuth 2.0 scopes during initial sign-on:
        *   `https://www.googleapis.com/auth/calendar` (Google Calendar Access)
        *   `https://www.googleapis.com/auth/gmail.readonly` (Gmail Read-Only Inbox Access)
        *   `https://www.googleapis.com/auth/tasks` (Google Tasks Synchronization Scope)
    *   **UX Pattern:** Users authorize permissions in a single, safe, native Google pop-up window.

### 4.6. Smart Deadline Intelligence & Fallback
*   **Requirement ID:** FR-6.1
*   **Description:** Automatic client-side and server-side tracking of task status and urgency fallback rules.
*   **Details:**
    *   **Overdue Flagging:** Detects when a task's deadline is in the past and renders a visible, pulsing red **"Overdue"** badge on the dashboard.
    *   **Deadline Hour Math (Deterministic Fallback):**
        *   Due in **< 2 hours**: Priority level automatically escalates to **Urgent**.
        *   Due in **< 24 hours**: Priority level set to **High**.
        *   Due in **< 72 hours**: Priority level set to **Medium**.
        *   Due in **> 72 hours**: Priority level set to **Low**.

---

## 5. Technology Stack

*   **Framework:** **Next.js 14 (App Router)** - Full-stack React framework for optimized frontend page delivery and secure server-side API routes.
*   **Language:** **TypeScript** - Enforces strict static type safety across the entire client, database schemas, and API handlers.
*   **Styling:** **Tailwind CSS** - Modern, utility-first CSS framework configured for a gorgeous, responsive, ultra-smooth dark-themed interface.
*   **Database & Auth:** **Firebase SDK** - Real-time Cloud Firestore NoSQL storage paired with Firebase Authentication for Google OAuth 2.0.
*   **AI Engine SDK:** **Google Generative AI SDK (`@google/generative-ai`)** - Integration engine to handle secure, fast inference requests.
*   **API Client Library:** **googleapis** - Official Node.js Google APIs client to communicate securely with Google Calendar and Gmail servers.
*   **Containerization:** **Docker** - Lightweight container packaging for reliable execution on cloud platforms.
*   **Runtime:** **Node.js 20** - Secure, long-term support server-side runtime environment.

---

## 6. Google Cloud & Google Workspace Technologies Utilized

1.  **Google AI Studio:** Used as the primary playground, design hub, and diagnostic environment for prompt engineering. All AI prioritization templates and structuring instructions were designed, vetted, and optimized in AI Studio prior to system integration.
2.  **Gemini 2.0 Flash:** The state-of-the-art core AI model powering prioritization, contextual evaluation, reasoning generation, and smart schedule generation.
3.  **Firebase Authentication:** Secures user accounts and safely bootstraps the OAuth 2.0 credential handshakes for Gmail and Calendar APIs in one single consent screen.
4.  **Cloud Firestore:** Serverless, highly scalable NoSQL database deployed in the **asia-south1 (Mumbai)** region, providing near-zero latency and live synchronization of lists across sessions.
5.  **Google Calendar API:** Enables direct programmatic injection of calendar events, customized with priority colors and dual-stage notification schedules.
6.  **Gmail API:** Programmatically reads the user's inbox to locate, filter, and extract action-oriented deadlines autonomously.
7.  **Google Cloud Run:** Production serverless container environment. The application is packaged in a Docker container and deployed serverless in the **asia-south1** region.
8.  **Google Cloud Build:** Continuously compiles the container image whenever `gcloud run deploy` is executed, handling continuous integration tasks safely.
9.  **Google Artifact Registry:** Stores and registers high-security Docker container images in the **asia-south1** region.
10. **Google Tasks API:** Integrated within the initial OAuth requests to secure permissions for future task synchronization features between the app and native Google Tasks.

---

## 7. Deployment Details
*   **Hosting Location:** Google Cloud Run, asia-south1 (Mumbai) Region
*   **Live App URL:** [Shared Application Live Link](https://ais-pre-dvbgrtc2edtqhih5odsoda-155337734500.asia-east1.run.app)
*   **GitHub Repository:** [https://github.com/Simran-1210/LastMinuteLifeSaver](https://github.com/Simran-1210/LastMinuteLifeSaver)
