# Job Lists

A directory of work in India that you don't know exists: what each job is, what it pays, where it is
common, what you need, and how the person who added it got in.

## Run it on your computer

Needs Node 22.18 or newer and a Postgres database (a free Neon one works).

1. Copy `.env.example` to `.env.local` and fill it in.
2. Run:

```bash
npm install
npm run setup  # creates the tables, starter entries and admin account
npm run dev    # http://localhost:3000
```

## How it works

1. A contributor signs up and adds a job, with the steps they took to get it.
2. The entry waits at `/admin` until an admin approves it, or rejects it with a comment.
3. Approved entries show in the directory. Rejected ones go back to the contributor with the comment,
   to fix and submit again.
4. Editing an approved entry takes it out of the directory until it is approved again.

Starter entries are written from general knowledge and labelled that way on the site. Check their pay
figures, or replace them, before you rely on them. An admin can take any of them down.

## Put it online with Vercel and Neon

1. Import this repository as a Vercel project.
2. In the project's Storage tab, create a Neon database and connect it. This sets `DATABASE_URL`.
3. In Settings, Environment Variables, add `ADMIN_EMAIL` and `ADMIN_PASSWORD` for Production, both as Secret.
4. Deploy. Each deployment runs `npm run setup` first, which only adds what is missing.

To change the admin password, change `ADMIN_PASSWORD` and redeploy. To add another admin, change both
values and redeploy; the first admin stays one.

Preview deployments use the same database if you connect Neon to the Preview environment too.

Not built yet: password reset by email and email verification.
