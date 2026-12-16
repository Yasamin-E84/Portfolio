# Yasamin Soraghi — Portfolio & Client Guides

A bilingual developer portfolio, independent technology publication and client inquiry platform. Yasamin's interactive solar system and hand-drawn notebook now lead into frontend case studies, practical guides, carefully sourced technology notes and personal Signature Updates.

![Yasamin Soraghi portfolio preview](public/og.png)

**Live:** [Cloudflare site](https://yasamin-soraghi.pages.dev/) · [GitHub Pages mirror](https://yasamin-e84.github.io/Portfolio/) · [More work on GitHub](https://github.com/Yasamin-E84)

## Product features

- English and Persian routes with first-class RTL layouts
- Interactive Three.js portfolio, filtered work archive and responsive project mockups
- Client guides with examples, sources and FAQs
- Signature Updates for launches, milestones and open-source releases
- Private dark-mode CMS with drafts, publishing, scheduling, featured content and uploads
- Technical SEO metadata, canonical URLs, language alternates, RSS, sitemap and robots policies
- Website, Person, Organization, Article, Breadcrumb and FAQ JSON-LD
- Draft-only Activepieces webhook with a human editorial approval gate
- Privacy-aware visitor and project interaction insights
- Accessible navigation, reduced-motion support, optimized local fonts and lazy media

## Project requests

Start at [Pricing](https://yasamin-soraghi.pages.dev/en/pricing/) or [تعرفه‌ها](https://yasamin-soraghi.pages.dev/fa/pricing/). Start from scratch, adapt a small prototype or testing brief or edit a preset. Clients can remove features, change quantities, mix categories, describe unlisted work and give an optional budget. Only listed items count toward the estimate. The catalog in `lib/scope.ts` uses separate USD and IRR prices and delivery ranges. Both public sites use the same private API without changing sites. Clients log in at /en/client/ or /fa/client/ with their individual project code. The extra column stores selected options as flags, preserving the original bilingual flag (1). Extra revision (2), handover (4) and web launch support (8) use the shared estimate function.

1. Clients save the private code after submitting a brief. Track a project accepts this code on any device. It is a bearer credential. Only its keyed hash is stored. Keep the rate salt stable or existing codes will stop working.
2. Open Orders in the Worker admin. Use the private project chat to agree on changes and custom items. The open thread checks for messages every 15 seconds. Set the stage to Quote, enter the amount before discounts, and write the agreed scope and dates in the client update. Leave the payment destination empty until terms are agreed.
3. For IRR, enter the receiving card number privately on the individual order. For USD, confirm the exact amount and currency with the client, select **Request payment via Yekpay**, then save. The Worker uses the approved personal link stored in the `YEKPAY_PAYLINK` secret. Existing requests keep their original destination. Verify the transfer in your own account before confirming payment. Receipt images are removed on approval or rejection.
4. Set a paid project to Delivered to unlock a separate referral code. A new customer using it gets 5% off the first order. Check eligibility before quoting.
5. Order, incoming chat and receipt events appear in the existing inbox and mobile message feed. No tracking code, card or receipt image goes into these notifications.

Apply `0006_project_requests.sql`, `0007_project_chat.sql` `0008_project_scope.sql` and `0009_project_mail.sql` in order before rolling out the API. Full-length RWBY videos use the GitHub Pages mirror. Exclude `media/video/rwby/*.mp4` from the generated Worker assets using `.assetsignore`. Run `npm run build:pages:root` for Cloudflare Pages and `npm run build:pages` for the GitHub project path. Each build replaces the output folder.

### Delivery notifications

The mobile event feed distinguishes new requests, receipts, client replies and contact messages. It waits three seconds before advancing the cursor and includes ties at the end of a message batch. The installed Android client controls check frequency.

Private admin replies, changed quotes, payment requests and new client-facing notes enqueue mail in the same database transaction. Only the recipient, generic notification and client panel URL go to the sender. For a fresh installation, copy `scripts/project-mail/Code.gs` to the sender's private Apps Script project, update the endpoint and reply address, run configure once and store the logged SHA-256 fingerprint as the Worker secret `MAIL_SENDER_HASH`. Keep the secret key in Script Properties. The timer checks every minute within Google's quotas. An acknowledged item is deleted. A failed send becomes eligible again after backoff. Check Apps Script Executions and the count of pending rows in `project_mail` if delivery stalls.

## Architecture

| Layer | Responsibility |
| --- | --- |
| `content-engine/` | Publication model, validation, fallback content and D1 reads |
| `seo-engine/` | Entity consistency and JSON-LD graphs |
| `admin-components/` | Editorial management and operational dashboard |
| `automation/` | Source registry and Activepieces workflow recipe |
| `ai-prompts/` | Versioned quality and generation rules |
| `app/` | Next.js pages, metadata routes and protected APIs |
| `drizzle/` | Cloudflare D1 migrations |

The Cloudflare Worker hosts the complete dynamic application and CMS. Cloudflare Pages and GitHub Pages receive static exports with curated public content. See [architecture](docs/ARCHITECTURE.md).

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, Three.js, Zod, Cloudflare Workers, D1 and R2 through OpenNext.

## Local development

Use Node.js 22 or newer.

```sh
npm ci
copy .env.example .env.local
npm run dev
```

Open `http://localhost:3000/en` or `/fa`. The app falls back to checked-in publication content when no Worker binding is present.

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Cloudflare Worker

Create an ignored `.dev.vars` with the required secrets, then:

```sh
npm run build:worker
npx wrangler d1 migrations apply DB --local
npx wrangler dev --port 8787
```

Production requires `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `SESSION_SECRET`, `CONTACT_RATE_SALT` and `AUTOMATION_WEBHOOK_SECRET` as Worker secrets. Apply migrations before deploying. Never commit these values.

### Contact email notifications

Contact messages are saved to D1 first. The Worker can then send a private email notification through the Google Apps Script relay in `scripts/google-contact-relay/Code.gs`; a mail delivery problem never removes a saved message. Deploy the script as a web app that runs as Yasamin and is accessible to anyone with the link (the endpoint verifies a 32+ character shared secret). Set the script property `PORTFOLIO_WEBHOOK_SECRET`, then store the same secret and the `/exec` URL as the Worker secrets `CONTACT_EMAIL_WEBHOOK_SECRET` and `CONTACT_EMAIL_WEBHOOK_URL`. The relay sends to Yasamin’s Gmail and sets the visitor’s address as `Reply-To`. Keep the script URL and secret private. Google’s Apps Script email quota applies.

## Content operations

- [Editorial guide: articles and Signature Updates](docs/EDITORIAL_GUIDE.md)
- [Activepieces automation setup and client reuse](docs/CONTENT_AUTOMATION.md)
- [System architecture](docs/ARCHITECTURE.md)
- [Contribution rules](CONTRIBUTING.md)
- [Release history](CHANGELOG.md)

The automation system cannot publish. It accepts validated drafts, forces draft status, and leaves review, scheduling and publication to Yasamin in the admin.

## Creative work and licenses

The visual work is Yasamin's selected educational and personal portfolio material. Brand names and trademarks belong to their owners. Inclusion in this repository does not grant redistribution rights. Self-hosted fonts retain their license notices under `public/fonts/`.

## Payment options and project access

Apply the D1 migrations through 0010. Configure YEKPAY_PAYLINK and USDT_BSC_ADDRESS on the Worker. Keep receiving details out of static builds. In Orders, enter the agreed project total and choose the PayLink or domestic card as applicable. To offer USDT alongside either method, enter the agreed USD or IRR price of one USDT or the final USDT amount. The calculator applies the referral discount before conversion. Recheck the amount when editing a quote.

Only accept the quoted token on BNB Smart Chain. Review the actual transfer in your receiving wallet, including the contract, amount, destination and confirmations. A hash or image alone is insufficient. Reject incorrect evidence or confirm the deposit in Orders. Never ask for a seed phrase.

Lost-code requests go to the private contact inbox. Verify ownership through the email already on the order, open the correct project and select Replace lost code. The old code stops working immediately. Send the replacement only to the original address and dismiss the one-time display.

See [Android alerts](android/portfolio-alerts/README.md) for private push setup.

## Portfolio previews

Keep original artwork and film masters outside the repository. Run `node scripts/preview-mark.mjs input.png public/media/work.webp` or `node scripts/preview-mark.mjs input.mp4 public/media/video/work.mp4` with Sharp, FFmpeg and FFprobe available. Use a separate poster or export a frame from the marked video. The script preserves video dimensions and duration, and rejects oversized exports. Set USE_NVENC=1 for a compatible NVIDIA encoder.

The public files carry a repeated signature. Direct CMS uploads receive a viewer overlay only. For permanent marks, process files before uploading. Browser controls cannot block operating-system recording or prevent copies of public assets.
