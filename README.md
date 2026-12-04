# TaskFlow — one-page landing site

A static, single-page marketing site for **TaskFlow**, a fictional AI product that automates
team busywork: requests and meeting commitments become owned tasks, with deadlines guarded
before they slip.

Plain HTML, CSS and JavaScript. **No build step, no dependencies, no framework, no external
fonts or trackers** — Netlify can serve the folder exactly as it is.

## What's in it

```
index.html            Header, hero, six features, pricing, contact form, footer
styles.css            Design system (tokens, layout, components, responsive rules)
app.js                Sticky-header nav, mobile menu, smooth section scrolling,
                      monthly/annual pricing toggle, contact-form behaviour
validation.js         Form rules as pure functions (shared with the tests)
assets/favicon.svg    Logo mark used as the favicon
assets/og-image.svg   Social preview image (1200x630)
netlify.toml          Publish dir, catch-all rewrite, security headers
tests/validation.test.mjs   Unit tests for the form rules and the pricing figures
README.md             This file
```

### Sections and anchors

| Section | Anchor | Notes |
| --- | --- | --- |
| Header | `#top` | Sticky; logo, 3 nav links, primary CTA, burger menu under 900px |
| Hero | — | CSS/SVG product mock, no stock photography |
| Features | `#features` | Six cards, each with an inline SVG icon |
| Pricing | `#pricing` | Three tiers, Team flagged "Most popular", monthly/annual toggle |
| Contact | `#contact` | Name, email, subject, message; inline validation |
| Footer | — | Smaller nav + fictional-product note |

Section headings carry `scroll-margin-top: calc(var(--header-h) + 24px)`, and every in-page
link is handled by `app.js`, which scrolls to `target.top - headerHeight - 16`. The header
height is measured at runtime and published as `--header-h`, so the anchor lands below the
sticky header at any viewport width instead of hiding underneath it.

## Run it locally

Any static file server works; there is nothing to install.

```bash
# from this folder
python3 -m http.server 8080
# then open http://localhost:8080
```

`npx serve .` or `php -S localhost:8080` work too. Opening `index.html` straight from the
filesystem also works, but a server is closer to how Netlify serves it.

## Tests

```bash
node tests/validation.test.mjs
```

Covers the form matrix (empty submit, malformed emails, whitespace-only fields, too-short
message, valid values) and checks that every price card's monthly/annual figures and the
yearly total agree with each other.

The interaction matrix (nav links, burger menu, pricing toggle, form errors and success,
layout at 1440/1024/768/390 px) is exercised in a headless browser during the build of this
project; see the handover notes for the results.

## Deploy to Netlify — as a preview, never as production

`netlify.toml` is ready: publish directory `.`, no build command, catch-all rewrite to
`/index.html`, and security headers (CSP, frame denial, nosniff, referrer policy,
permissions policy).

**Use a deploy preview or a draft deploy. Do not publish to production without the owner's
go-ahead.**

### Option A — branch deploy / deploy preview (recommended)

1. Put this folder at the root of a branch, e.g. `taskflow-landing`, in the site's repository.
2. Push the branch and open a pull request into the default branch.
3. Netlify builds it as a **Deploy Preview** (URL like
   `https://deploy-preview-12--your-site.netlify.app`), or as a branch deploy if branch
   deploys are enabled (`https://taskflow-landing--your-site.netlify.app`).
4. Leave the pull request unmerged: merging into the production branch is what publishes live.

### Option B — draft deploy from the CLI

```bash
npx netlify-cli login          # whoever owns the Netlify account signs in
npx netlify-cli link           # pick the existing site
npx netlify-cli deploy --dir . --alias taskflow-preview
```

`netlify deploy` without `--prod` uploads a **draft deploy**: it is not published to the
site's main URL. The command prints a permalink plus the alias URL
`https://taskflow-preview--your-site.netlify.app`. Never add `--prod` for this handover.

Drag-and-dropping the folder onto the Netlify dashboard **publishes to production** — it is
not a preview, so don't use that route for review.

## Fictional content

Everything commercial on this page is invented for a portfolio demo:

- TaskFlow does not exist; there is no product, company or support team behind it.
- Prices ($19/$49/$99 monthly, $15/$39/$79 annual per seat) and plan limits are illustrative.
- The customer names in the logo strip (Northwind, Helio Labs, Kestrel, Orbital Pay,
  Lumen Health, Fathom) are fictional, as are the task lines in the hero mock and the
  "9h 40m saved" figure.
- The claims about response times, SOC-style controls and connected-tool counts are copy,
  not commitments. Replace them before any real launch.

## Limitation: the contact form has no backend

The form validates entirely in the browser and then shows a success state. Nothing is sent,
stored or emailed — there is no endpoint and no data leaves the page. The page says so in
small print under the button.

To make it real, point the form at a form service (Netlify Forms, Formspree, Basin) or your
own endpoint, and keep `validation.js` as the client-side layer. For Netlify Forms, add
`data-netlify="true"` and a hidden `form-name` field to the `<form>`; the success panel in
`app.js` should then only appear after a successful response.

## Accessibility and browser notes

- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `<h1>`, a skip link, and
  `aria-hidden` on decorative SVG and the floating UI cards.
- Form errors are announced (`aria-live` per field plus a `role="status"` summary), linked
  with `aria-describedby`, and marked with `aria-invalid`; focus moves to the first invalid
  field on submit.
- Focus is visible on every interactive element (`:focus-visible`), the burger menu reports
  `aria-expanded` and closes on Escape, and motion is disabled under
  `prefers-reduced-motion`.
- Fonts are the operating system's own stack — nothing loads from Google or any CDN.
- Tested in Chromium at 1440, 1024, 768 and 390 px wide. Modern evergreen browsers
  (Chrome, Edge, Firefox, Safari 15+) are the target.
