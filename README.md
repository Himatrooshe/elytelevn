# elyteelevn

Shop at `/` showing published products, and an admin panel at `/11` for orders, products and customers.
Checkout is cash on delivery. Delivery charges are set in `lib/shared.ts`.
Next.js, PostgreSQL (Drizzle ORM), ImageKit for photos.

## Run locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL
npm run db:migrate
npm run db:seed              # optional sample products and orders
npm run admin:create -- yourname
npm run dev
```

Open http://localhost:3000/11 and sign in with the username and password saved in `.admin-login.txt`.

- `npm run admin:create -- yourname --reset` sets a new password. Set `ADMIN_PASSWORD` first to choose it.
- Without `IMAGEKIT_PRIVATE_KEY`, photos are saved in `.uploads/` on this computer.

## Moving to production

1. Create a Neon database and set `DATABASE_URL` to its pooled connection string.
2. Set `IMAGEKIT_PRIVATE_KEY`.
3. Run `npm run db:migrate`, then `npm run admin:create` against the production database.
4. Add the same two variables to the hosting provider.

Photos uploaded while stored locally do not move to ImageKit. Upload them again in production.
Vercel's Hobby plan does not allow commercial use.
