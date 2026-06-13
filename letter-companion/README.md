# Letter Companion

An AI tool that helps people write the honest letter they've been avoiding.
Answer three prompts, pick a tone, get a draft in a contemplative, raw, declarative
voice — built around the "I love you / B O B" signature style.

## What's in this project

```
letter-companion/
├── server.js          # Express backend (calls Claude API, keeps key secret)
├── package.json
├── public/
│   └── index.html     # Frontend (calls /api/generate-letter)
└── README.md
```

## How it works

1. User fills in: who the letter is for, what they wish that person knew,
   what they're afraid to say, and picks a tone (gentle / raw / grateful).
2. Frontend sends this to `/api/generate-letter`.
3. Backend calls the Claude API with a system prompt that enforces the voice:
   short declarative sentences, no "not/neither" constructions, no em-dashes,
   raw and unresolved tone, signed "I love you. / B O B".
4. Backend returns the letter. Frontend displays it with copy + regenerate buttons.

A simple in-memory rate limiter caps free users at 3 letters/day (per IP).
This is intentionally basic — swap for a real database before you have real traffic.

---

## Local setup

### 1. Install dependencies
```bash
npm install
```

### 2. Set your Anthropic API key
Get a key from https://console.anthropic.com (Settings -> API Keys).

```bash
export ANTHROPIC_API_KEY=sk-ant-...
```

(On Windows: `set ANTHROPIC_API_KEY=sk-ant-...` in cmd, or use a `.env` file
with a package like `dotenv` if you prefer.)

### 3. Run the server
```bash
npm start
```

Visit http://localhost:3000

---

## Deploying for free (worldwide access)

### Option A: Render.com (recommended, free tier)
1. Push this folder to a GitHub repo.
2. Go to https://render.com -> New -> Web Service -> connect your repo.
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variable: `ANTHROPIC_API_KEY` = your key
6. Deploy. You'll get a URL like `https://letter-companion.onrender.com`

Note: Render's free tier sleeps after inactivity — first request after sleep
takes ~30 seconds to wake up. Fine for early testing, upgrade later ($7/mo)
once you have paying users.

### Option B: Railway.app
Similar process — connect repo, set `ANTHROPIC_API_KEY` env var, deploy.
Railway's free tier has limited monthly hours but no sleep delay.

### Option C: Fly.io
More setup (CLI-based) but generous free tier and no sleep.

---

## Cost considerations

Each letter generation is roughly:
- ~400-600 input tokens (system prompt + user inputs)
- ~150-250 output tokens (the letter)

With Claude Sonnet pricing, that's a fraction of a cent per letter.
Even at 1,000 free letters/day, your API cost stays very low (a few dollars/month).
This means the free tier is sustainable as a growth/marketing tool —
the real cost is your time and the hosting, not the AI calls.

---

## Next steps to make this a real business

1. **Custom domain** — buy something like `lettercompanion.com` or
   `saywhatyoumean.com` (~$10-15/year from Namecheap, Cloudflare, etc.)

2. **Payments (for "unlimited" tier)** — Stripe Payment Links are the fastest
   way to add a $4.99 one-time or $9.99/month tier without writing checkout code.
   You'd gate the rate limiter based on a simple "unlocked" flag (stored via
   a Stripe webhook -> small database -> check on each request).

3. **Database** — swap the in-memory `Map()` in server.js for a real database
   (Supabase free tier, or SQLite file for very early stage) so usage limits
   and paid status persist across server restarts.

4. **Distribution** — record yourself using the tool, post as short-form video
   ("I built an AI that writes the letter you've been avoiding"). This concept
   travels globally without translation.

5. **PDF export / email delivery** — premium features that justify the paid tier.

---

## Customizing the voice

All voice rules live in `SYSTEM_PROMPT` inside `server.js`. Edit this to
adjust tone, length, signature, or add new tone options (update
`toneInstructions` and the frontend's tone buttons together).
