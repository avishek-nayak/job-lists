# Job Lists

A directory of work in India that you don't know exists: what each job is, what it pays, where it is
common, what you need, and how the person who added it got in.

## Run it

Needs Node 22.18 or newer. There is no database to install: data lives in `data/jobs.db`.

```bash
npm install
npm run seed                                    # optional: 24 starter entries
npm run admin -- you@example.com your-password  # create the admin account
npm run dev                                     # http://localhost:3000
```

## How it works

1. A contributor signs up and adds a job, with the steps they took to get it.
2. The entry waits at `/admin` until an admin approves it, or rejects it with a comment.
3. Approved entries show in the directory. Rejected ones go back to the contributor with the comment,
   to fix and submit again.
4. Editing an approved entry takes it out of the directory until it is approved again.

To make an existing account an admin, run `npm run admin -- their@email.com`.

Starter entries are written from general knowledge and labelled that way on the site. Check their pay
figures, or replace them, before you rely on them. An admin can take any of them down.

## Put it online

Run it on one server with a persistent disk (a VPS, Railway, Render or Fly.io with a volume). It will not
keep data on hosts with a temporary file system, such as Vercel.

- Set `DATABASE_PATH` to a file on the persistent disk, and back that file up.
- Run `npm run build`, then `npm start`, behind HTTPS. Login cookies need it.

Not built yet: password reset by email and email verification. An admin with server access can reset
their own password by running `npm run admin` again.
