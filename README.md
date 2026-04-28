# FlipScope

FlipScope is a local-first underwriting and lead discovery platform for real estate investors.

## Features

- Pipeline dashboard for New, Analyzing, Offer, and Closed deals
- Settings-driven underwriting engine with max offer, risk, confidence, and sensitivity analysis
- Manual comparable sales with weighted ARV ranges based on distance, recency, and sqft similarity
- Mocked Deal Finder for distressed/off-market leads ranked by opportunity score
- Market metrics by ZIP/postal code for confidence and market risk adjustments
- Printable investment summary report
- SQLite persistence through Prisma with seed data for deals, comps, leads, markets, and settings

## Getting started

```bash
npm install
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

The local SQLite database is stored at `dev.db` by default.
