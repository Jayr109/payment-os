# Payment OS

A full-stack point-of-sale system for a campus restaurant, built as a semester team
project for CSCE 331 (Foundations of Software Engineering) at Texas A&M.

Four role-specific interfaces over one PostgreSQL database, with an AI assistant and
full multilingual support.

## What it does

| Interface | Purpose |
|---|---|
| **Customer kiosk** | Self-service ordering — browse the menu, build an order, check out |
| **Cashier** | Fast order entry for staff working the counter |
| **Manager dashboard** | Sales reporting, inventory, menu and employee management |
| **Login** | Role-based access routing each user to the right interface |

**AI chatbot** — Google Gemini, integrated for natural-language menu questions and
ordering help.

**Multilingual** — a translation layer covering the customer-facing flows, so the
kiosk is usable by non-English speakers.

## Stack

Next.js (App Router) · TypeScript · PostgreSQL · Tailwind CSS · Google Generative AI
(Gemini) · Radix UI · TanStack Table · React Hook Form

API routes live under `src/app/api`; each interface is a route group under `src/app`.

## Team

Built by **Team 84**. Commit counts across the full history:

| Contributor | Commits |
|---|---|
| BlakeleyNicholson | 67 |
| **Jay Rasmuson** | 45 |
| Mtgmemes | 18 |
| gabp04-tamu | 16 |
| CaptainGold1 | 1 |

This repository is a personal mirror of the original team repository, kept so the work
remains reachable after graduation. **It is a team project, not solo work** — the full
commit history of every contributor is preserved here intact.

---

MVP hosted at: [csce331-project3.blakeleynicholson.com](https://csce331-project3.blakeleynicholson.com) OR [csce-331-team-84-project-3.vercel.app](https://csce-331-team-84-project-3.vercel.app) 

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Useful Resources

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [TailwindCSS Docs](https://tailwindcss.com/docs/styling-with-utility-classes) - tailwind CSS documentation.
- [ReactJS Reference](https://react.dev/reference/react) - ReactJS documentation.
- [**FOR BACKEND** - Next.js API Routes docs](https://nextjs.org/blog/building-apis-with-nextjs#12-app-router-vs-pages-router)

## Getting Started

Running the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Then, open [http://localhost:3000](http://localhost:) (may be 3001, etc. if you have another instance running, check terminal) to view the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.