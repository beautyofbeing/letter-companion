// server.js
// Minimal backend that keeps your Anthropic API key secret
// and proxies letter-generation requests from the frontend.

const express = require('express');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

const SYSTEM_PROMPT = `You write short, honest letters in a very specific voice. Follow these rules strictly:

1. Use short, declarative sentences. Avoid long, complex sentences.
2. Never use negative constructions like "not" or "neither...nor" sentences where possible. State things in positive, direct terms instead. If "not" is truly necessary for meaning, use it sparingly.
3. Never use em-dashes (—) or double hyphens (--).
4. The tone should feel raw, contemplative, and unresolved. Do not over-explain or wrap things up with a neat moral. Let the letter breathe and leave some things open.
5. Do not add a generic "I hope this finds you well" type opener. Start with something real.
6. The letter should feel like it was written by someone processing their feelings in real time, not a finished essay.
7. Always end the letter with exactly this signature on its own lines:

I love you.
B O B

8. Keep the letter between 80 and 180 words, not including the signature.
9. Write only the letter itself. No preamble, no explanation, no quotation marks around it.`;

const toneInstructions = {
  gentle: "Write in a gentle, tender tone. Soft and warm, but still honest.",
  raw: "Write in a raw, unresolved tone. Do not tie things up neatly. Leave tension where it exists.",
  grateful: "Write in a tone centered on gratitude. Focus on appreciation and what the person has given, while still including the honest thing that needs saying."
};

// Very simple in-memory rate limiter (per IP, per day)
// Replace with a real DB-backed solution before scaling.
const usage = new Map(); // ip -> { count, date }
const FREE_DAILY_LIMIT = 3;

function checkRateLimit(ip) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = usage.get(ip);
  if (!entry || entry.date !== today) {
    usage.set(ip, { count: 1, date: today });
    return { allowed: true, remaining: FREE_DAILY_LIMIT - 1 };
  }
  if (entry.count >= FREE_DAILY_LIMIT) {
    return { allowed: false, remaining: 0 };
  }
  entry.count += 1;
  return { allowed: true, remaining: FREE_DAILY_LIMIT - entry.count };
}

app.post('/api/generate-letter', async (req, res) => {
  try {
    const ip = req.ip || req.connection.remoteAddress;
    const { allowed, remaining } = checkRateLimit(ip);

    if (!allowed) {
      return res.status(429).json({
        error: 'daily_limit_reached',
        message: 'Free daily letter limit reached. Upgrade for unlimited letters.'
      });
    }

    const { who, wish, afraid, tone } = req.body;
    const toneKey = ['gentle', 'raw', 'grateful'].includes(tone) ? tone : 'gentle';

    const userMessage = `Write a letter to: ${who || "someone I love"}.

What I wish they knew: ${wish || "(the person writing this isn't sure how to put it into words yet, write something that reflects searching for the right words)"}

What I'm afraid to say: ${afraid || "(nothing specific was named, write something that reflects the general fear of being honest)"}

Tone guidance: ${toneInstructions[toneKey]}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        messages: [{ role: "user", content: userMessage }]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Anthropic API error:', response.status, errText);
      return res.status(502).json({ error: 'upstream_error', message: 'Letter generation failed. Please try again.' });
    }

    const data = await response.json();
    const textBlock = data.content.find(b => b.type === 'text');

    if (!textBlock) {
      return res.status(502).json({ error: 'no_content', message: 'No letter was generated. Please try again.' });
    }

    res.json({ letter: textBlock.text.trim(), remaining });

  } catch (err) {
    console.error('Server error:', err);
    res.status(500).json({ error: 'server_error', message: 'Something went wrong. Please try again.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Letter Companion server running on port ${PORT}`);
});
