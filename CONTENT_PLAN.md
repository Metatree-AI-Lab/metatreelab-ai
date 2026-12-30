# CONTENT_PLAN.md — Metatree Lab Insights

This is the operating plan for the **Insights** blog (`/insights/`). English only. Write one article at a time.

---

## Audience

**Business owners and founders of small-to-medium businesses (SMBs)** — not developers, not data scientists. They run agencies, retail/e-commerce brands, trades, clinics, property firms, professional-services shops, restaurants, and small manufacturers.

They search for **business outcomes**, not technology:

- "how to cut costs with AI" / "reduce overheads"
- "how to grow revenue / get more leads"
- "how does AI help [their industry]"
- "is AI worth it for a small business" / "AI ROI / pricing"
- "AI tools for [accountants / real estate / restaurants / law firms]"
- "real AI case studies" / "examples of small businesses using AI"
- the underlying fear: **"am I falling behind my competitors?"**

They do NOT search for "RAG pipeline", "vector database", "fine-tuning", or "prompt engineering". If a draft reads like it's for engineers, it's wrong for this blog.

## Content types & priority

Highest value first:

1. **Industry playbooks** — "How [industry] uses AI in 2026" / "AI for [industry]". Concrete, role-specific, outcome-led. (Highest demand, highest search volume.)
2. **Cost / ROI pieces** — what AI actually costs, what it saves, payback periods, with rough dollar/percentage figures.
3. **Case studies & pitfalls** — real cases only, plus honest "what goes wrong" pieces. These earn trust and citations.
4. **Getting-started roadmaps** — first-90-days, what to buy vs build, how to pick a tool.
5. Everything else (trends, comparisons) — only when the above are well covered.

## Topics

The first 30 topics are all written; the articles are in `src/content/insights/`. Before choosing a new one, check that folder for the same topic. Prefer new industry playbooks and fresh cost or ROI angles.

## Writing rules (human-quality first, not detector-gaming)

The goal is **genuinely useful, human-sounding writing** by a practitioner. Low AI-detection and high SEO follow from that — they are not the target.

- **Write from real expertise.** Use specifics with a source: dollar figures, percentages, named tools (Xero, Intercom, Dext, the OpenAI/Anthropic API, etc.), concrete roles and hours. Vague = bad.
- **Never invent a customer, a case or a result.** Use a real, public case with its source, or a worked calculation that states its assumptions.
- **Vary sentence rhythm.** Mix short punchy lines with longer ones. Read it aloud — if it drones, rewrite it.
- **Have an opinion.** End with a strong, specific conclusion, not a hedged summary. Take a side.
- **Structure with H2 / H3.** Scannable sections, short paragraphs, occasional lists. One clear takeaway.
- **Target one long-tail keyword per article** (the topic itself usually is it). Put it in the title, first paragraph, and one H2 naturally — never stuff it.
- **One relevant internal link** to a service or contact page (`/contact/`, `/services/`, `/work/`) with a useful anchor and a soft CTA (e.g. "book a free AI diagnostic").
- **Meta description 120-160 characters**, written for a human, includes the keyword.
- **Length:** ~700-1000 words.
- **Banned filler** — never write: "In today's fast-paced world", "ever-evolving landscape", "unlock the power of", "game-changer", "revolutionize", "delve into", "it's important to note", "furthermore/moreover" stacking, or paragraphs that open with "Additionally". Cut corporate speak ("synergy", "leverage", "empower", "seamless").
- **Honesty over hype.** Name what AI can't do and where it goes wrong. Skeptical, specific advice earns citations.

## Steps

1. Write with Sonnet 5.6 (`claude-sonnet-5-6`), as `src/content/insights/<slug>.md`. The frontmatter schema is in `src/content.config.ts`. Keep `author: "Lightman Wang"`; the byline and author card depend on it.
2. Add at least one chart or stat row with the `insights-visuals` skill. Its numbers must match the text.
3. Run `pnpm render:og:insights` and commit `public/og/insights/<slug>.png` with the article.
4. `pnpm check` and `pnpm build` must pass. Pushing to `main` publishes the article, so publish only when asked.
