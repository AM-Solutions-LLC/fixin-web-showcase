<p align="center">
  <img src=".github/assets/banner.svg" width="100%" alt="fixin Web. fixin in any modern browser, and the API every app shares. TypeScript, React, Express, PostgreSQL. Open beta at ams-fixin.com.">
</p>

<p align="center">
  <a href="https://ams-fixin.com"><img alt="fixin Web, open beta at ams-fixin.com" src="https://img.shields.io/badge/fixin%20Web-open%20beta-3E48DA?style=flat-square"></a>
  <img alt="TypeScript 5.9" src="https://img.shields.io/badge/TypeScript-5.9-3E48DA?style=flat-square&logo=typescript&logoColor=white">
  <img alt="React 19 and Vite 7" src="https://img.shields.io/badge/React%2019-Vite%207-3E48DA?style=flat-square&logo=react&logoColor=white">
  <img alt="API: Express 5 and PostgreSQL" src="https://img.shields.io/badge/API-Express%205%20%C2%B7%20PostgreSQL-3E48DA?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Runs in any modern browser" src="https://img.shields.io/badge/runs%20in-any%20modern%20browser-24292F?style=flat-square">
</p>

<img align="right" width="112" src=".github/assets/fixin-web-icon.png" alt="The fixin Web icon: a white globe and a blue cursor between blue brackets, on black.">

**fixin Web is fixin in a browser.** Upload, paste, drop or take a photo of something broken on a car, in a home or on a boat, and fixin tells you what it's looking at, how sure it is and how to fix it. Sign in with the same fixin account as the phone apps to read back the diagnoses your phone made and keep projects and worksheets in step. On the web, **the diagnosis runs on fixin's server, not in the browser**: the photo goes to fixin, which runs the same engines the apps use. fixin Web is in open beta at [ams-fixin.com](https://ams-fixin.com).

The same codebase holds the **fixin API**, the server that fixin Web, fixin for iPhone, fixin for Android and fixin Core all use for accounts, sync and backups.

> [!NOTE]
> This is a presentation repo. The source code of fixin Web and the fixin API is private. This page describes what they do and how they're built.

## What it does

- **Diagnose from a photo.** Pick a file, drag one in, paste from the clipboard or use the computer's camera. The result shows the domain, the path through the categories and a match word, *Strong*, *Possible* or *Low match*, never a percentage. Then comes the repair guide, and one click saves it as a worksheet.
- **Ask in words.** Pick car, home or boat, describe the problem, and the fixin assistant answers in prose. An answer carries no match word and says where it came from, so it can't be confused with an engine diagnosis.
- **Read back your phone's diagnoses.** Diagnoses the phone apps back up appear in a list grouped by date, each with its photo, match word and repair guide in three reading levels: Beginner, Intermediate and Pro / Tech. File one under a project or start a worksheet from it.
- **Projects and worksheets.** Create projects, set their status and file diagnoses under them. Worksheets show a progress ring, list part-finished ones first and save to your account at the first ticked step. Both sync with the phones through your account.
- **Vehicles and OBD-II recordings.** A read-only view of the vehicles and service manuals that fixin Core syncs, and of the OBD-II recordings the apps back up: how each one ended, readings outside normal ranges, trouble codes, each sensor's lowest, average and highest value on a chart, and CSV export. Units follow the browser's locale.
- **An assistant on every page.** A chat dock that can also work the site: open pages, create and update projects and worksheets, tick steps and show vehicles. Every action shows up in the chat with Undo, and deletes wait for a yes.
- **One account everywhere.** The same fixin account as the phone apps, with an Account page for your plan, payment history and account deletion.

## How it fits together

<p align="center">
  <img src=".github/assets/architecture.svg" width="100%" alt="Architecture diagram. Clients: fixin Web, a React app in the browser that runs no diagnosis itself; the assistant's tools, which run in the page with Undo and ask-before-delete; and the fixin apps for iPhone, Android and Windows, which diagnose on the device. All three talk to fixin's server, where the fixin API (Express and TypeScript, shared by every fixin app) sends web photos to a photo-diagnosis worker that runs the apps' engines, whose result leads to a repair guide in three reading levels. The API keeps accounts, projects, worksheets, vehicles and chats in PostgreSQL, keeps phone backups, OBD-II recordings and manuals in file storage, and calls a hosted language model for the assistant.">
</p>

The browser runs no diagnosis model. A photo goes to the fixin API, which passes it to a Python worker running the same engines as the apps, and the result comes back with its repair guide. The assistant's model is called by the API, but the tools it asks for run in the page, against the same project and worksheet stores as the rest of the site.

## The web and the phones

fixin Web is built to sit beside the phone apps, not to replace them, and it says so where they differ.

| | fixin Web | The phone apps |
| --- | --- | --- |
| **Where the diagnosis runs** | On fixin's server | On the device, so it works offline |
| **Diagnoses history** | Shows what the phones back up. A web scan isn't added to it | Write the history and back it up |
| **Diagnosis details** | Photo, match word, repair guide in three reading levels. Rows only the phones have are greyed out, marked *On the phone app* | The rows the web marks *On the phone app* |
| **Worksheets** | Tick steps and follow progress | Also edit, reorder and add steps, and export a PDF |
| **Projects** | Create, edit, set status, file diagnoses | The same, kept in sync through the account |

## The shared API

The fixin API is one TypeScript server for fixin Web, fixin for iPhone, fixin for Android and fixin Core. It handles accounts and sign-in, plans, phone backups, the sync of projects, worksheets and chats, and the assistant. It runs Express 5 on Node 24, keeps its data in PostgreSQL through Drizzle ORM, and logs with pino. Part of it is described by an OpenAPI spec, which generates typed React Query hooks and Zod schemas for the web.

Its tests use Node's built-in test runner: about 80 test files, grouped by area so each area runs on its own. Twelve of them run against a development PostgreSQL database, and one suite runs as a pre-build step, so the API won't build while it fails.

## Engineering highlights

- **A workbench, not a phone port.** A labelled sidebar replaces the phones' tab bar, and New scan comes first on every screen. Diagnoses, projects, worksheets and vehicles are master-detail views: each pane scrolls on its own, and the selection lives in the URL, so a view can be linked and Back works. Below 1024 px the panes fold back into the phone's one-column flow.
- **Honesty rules, written into the code.** A confidence becomes *Strong*, *Possible* or *Low match*, never a raw percentage. Ask answers carry no match word at all. Features only the phones have are shown disabled and labelled, not faked. The landing page leaves out the phones' "even offline" line, because on the web it wouldn't be true, and it has no invented metrics or testimonials.
- **An assistant that works the page, safely.** The server keeps the list of 18 tools, but the tools run in the browser through injected dependencies, so they're tested under `node --test` with fakes. The transcript is append-only, each chat keeps the tool set it started with, and billing, email, password, two-step sign-in and account deletion are out of its reach by design: it can only open those pages.
- **Kept in step with the phones.** Logic shared with the apps, such as match words, domain colours and formatting, is ported by hand, and each web file names the Swift or Dart file it came from. The Diagnoses list is rebuilt from the phones' backups, and a record still shows if its details can't be fetched.
- **Built for flaky conditions.** Project edits are queued in the browser per account, retried when the tab regains focus and sent at once when the page closes, until the server confirms them. Closing an announcement still sticks when the browser blocks session storage, and doesn't carry over into newly opened tabs.
- **Accessible by default.** A global reduced-motion rule, and in-page jumps that respect it. Home's yellow gets a contrast-corrected shade for text, and black instead of white on its fills: about 14:1 instead of about 1.5:1. Worksheet progress is an ARIA progressbar, sheets are `aria-modal` with Escape to close and a scroll lock, and the interface carries about 640 `aria-*` attributes.
- **One design system over shadcn/ui.** Design tokens live in CSS, and 20 fixin components sit on top of 55 shadcn/ui and Radix primitives. The primitives were recoloured by pointing shadcn's own CSS variables at fixin's colours, without touching a call site. One bug story: a utility class set `position: relative` at a higher specificity than Tailwind's `.absolute`, which quietly pushed the mobile drawer's close button half off-screen. The fix sits in the utility itself, so it can't come back.
- **Careful with dependencies, simple to ship.** pnpm holds back any package version less than 24 hours old, transitive dependencies are pinned through overrides, native binaries for other platforms are stripped, and a dependency-security regression suite checks the setup. The site, the API and photo diagnosis build into one multi-stage container on Node 24, with `tini` passing the stop signal on so requests in flight can finish.

## Tech stack

| | |
| --- | --- |
| **Web app** | React 19, Vite 7, TypeScript 5.9, wouter, TanStack Query, react-hook-form with Zod |
| **Interface** | Tailwind CSS 4, shadcn/ui and Radix UI, lucide icons, Recharts, sonner, vaul, cmdk |
| **API** | Node 24, Express 5, TypeScript, PostgreSQL 16 with Drizzle ORM, pino, bundled with esbuild |
| **Shared code** | pnpm workspaces; an OpenAPI 3 spec with Orval codegen for React Query hooks and Zod schemas |
| **Photo diagnosis** | A Python 3.11 worker on the server, with a TensorFlow Lite runtime and Pillow |
| **Tests** | Node's built-in test runner through `tsx --test`: about 80 API test files, plus web tests for pure logic |
| **Packaging** | One multi-stage container image with the site, the API and photo diagnosis |

## Selected code

A few short excerpts from the private source, trimmed in places. More in [samples/](samples/).

- A responsive master-detail layout ([`FxSplitView.tsx`](samples/FxSplitView.tsx))
- Scroll-spy for the sticky "on this page" index ([`useSectionScrollSpy.tsx`](samples/useSectionScrollSpy.tsx))
- The CSS specificity fix for the drawer's close button ([`specificity-fix.css`](samples/specificity-fix.css))
- The worksheet progress ring and its ARIA progressbar ([`ProgressRing.tsx`](samples/ProgressRing.tsx))
- Per-tab, per-user memory for dismissed announcements, with its test ([`announcement-session.ts`](samples/announcement-session.ts), [`announcement-session.test.ts`](samples/announcement-session.test.ts))

## More from fixin

| | |
| --- | --- |
| [fixin-showcase](https://github.com/AM-Solutions-LLC/fixin-showcase) | What fixin is and how it all fits together |
| [fixin-ios-showcase](https://github.com/AM-Solutions-LLC/fixin-ios-showcase) | fixin for iPhone and iPad |
| [fixin-android-showcase](https://github.com/AM-Solutions-LLC/fixin-android-showcase) | fixin for Android |
| [fixin-core-showcase](https://github.com/AM-Solutions-LLC/fixin-core-showcase) | fixin Core for Windows |
| [fixin-engines-showcase](https://github.com/AM-Solutions-LLC/fixin-engines-showcase) | The on-device diagnosis engines |
| [fixin-admin-showcase](https://github.com/AM-Solutions-LLC/fixin-admin-showcase) | The internal tools behind fixin |
| [fixin-simulators-showcase](https://github.com/AM-Solutions-LLC/fixin-simulators-showcase) | A software car for testing fixin without leaving the desk |

---

<sub>© 2026 AM Solutions, LLC, Seattle, WA. All rights reserved. fixin Web's source code is not public, and the text and images in this repository may not be reused without permission; see <a href="LICENSE">LICENSE</a>. iPhone, Android, Windows and the other product names here are trademarks of their owners.</sub>
