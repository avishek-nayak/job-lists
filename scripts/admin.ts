// Creates an admin, or turns an existing account into one.
//   npm run admin -- you@example.com            (promote an existing account)
//   npm run admin -- you@example.com password   (create one, or also reset its password)
import { db } from "../lib/db.ts";
import { hashPassword, MIN_PASSWORD } from "../lib/password.ts";

const email = process.argv[2]?.trim().toLowerCase();
const password = process.argv[3];

if (!email?.includes("@") || (password !== undefined && password.length < MIN_PASSWORD)) {
  console.error(`Usage: npm run admin -- <email> [password of ${MIN_PASSWORD}+ characters]`);
  process.exit(1);
}

const user = db().prepare("SELECT id FROM users WHERE email = ?").get(email);
if (user) {
  db().prepare("UPDATE users SET is_admin = 1 WHERE id = ?").run(user.id);
  if (password) {
    db().prepare("UPDATE users SET password = ? WHERE id = ?").run(await hashPassword(password), user.id);
    db().prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
  }
  console.log(`${email} is now an admin.`);
} else if (password) {
  db()
    .prepare("INSERT INTO users (email, name, password, is_admin) VALUES (?, 'Admin', ?, 1)")
    .run(email, await hashPassword(password));
  console.log(`Created admin ${email}.`);
} else {
  console.error(`No account for ${email}. Add a password to create one.`);
  process.exit(1);
}
