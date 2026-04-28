# FlipScope

FlipScope is a local-first Next.js app for analyzing fix-and-flip house deals.

## Features

- Saved deal dashboard with profit, ROI, score, and recommendation badges
- Create/edit workflow for property, rehab, financing, cost, and notes inputs
- ARV-based offer ranges, break-even sale price, full project cost, and risk flags
- Printable one-page investor summary report
- SQLite persistence through Prisma with seed data for three example deals

## Getting started

```bash
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

The local SQLite database is stored at `dev.db` by default.
