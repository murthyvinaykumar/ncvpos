# Tyndal Coffee POS
Next.js 14 · React · Tailwind · MongoDB. Billing, KOT, inventory, customers + loyalty, dashboard, reports, staff invites.
Tyndal Coffee details and logo are seeded automatically on first load (edit in Settings).

## Run locally
    npm install
    cp .env.example .env.local   # paste your MongoDB Atlas (free M0) connection string
    npm run dev

## Push to GitHub
    git init && git add . && git commit -m "Tyndal POS"
    git branch -M main
    git remote add origin https://github.com/murthyvinaykumar/tyndal-pos.git   # create the empty repo first
    git push -u origin main

## Deploy free
Vercel → Import the repo → add env vars MONGODB_URI and MONGODB_DB=tyndal → Deploy. In Atlas, allow network access 0.0.0.0/0.
