# IPN Tiny Tools - ToC Builder: brief and status

Started 20 December 2026. Owner: Manohar Sreekanth.

## The idea

Build a set of small, single-purpose web apps for NGOs that come to India Partner Network, modelled on Aboard's **Tiny Little Office** (https://github.com/aboard-io/tinylittleoffice, MIT licence). Tiny Little Office is an office suite of ten small apps (word processor, outliner, presentation builder, spreadsheet, calculator, drawing tool, diagram maker, animator, calendar, trip planner) in which the document is stored in the page address: copying the link copies the document. It has no accounts and no backend; by default nothing is kept on a server, and saving keeps documents on the user's own device. It is built with Lit web components on Cloudflare Workers, local-first and installable as a PWA, and offers agent access through `/llms.txt`, an `npx tinylittleoffice` package and a Claude Code skill.

## Why it fits IPN's NGOs

- **No sign-up friction** for small teams with low digital confidence.
- **Privacy**: financial, governance and programme data never sits on a third-party server.
- **WhatsApp-native sharing**: a link is the document, sent the way NGOs already share things.
- **Curated templates as links**: IPN can publish vetted, pre-filled templates (through Resources or the Wednesday news digest). Opening one gives the NGO its own private copy, which keeps IPN as the "expert in the middle".

Relevant IPN facts (from the IPN Project Context): 50% of member organisations have budgets under ₹2 Cr; 42% focus on rural areas; 40% of assessed NGOs use pen-paper or Excel for data; 30% have no Theory of Change; content runs in English, Hindi, Kannada and Tamil.

**Limits of the approach**: anyone with the link has the document, so beneficiary data needs care; links grow with content, so these suit small, focused documents rather than large datasets.


## Status: Theory of Change builder (prototype v1.3, 20 Dec 2026)

**Live prototype:** https://claude.ai/artifact/BoroXFcvPKJqQdDjHCMNZo (private to Manohar until shared from its share menu). Public test builds: a GitHub Action (`.github/workflows/netlify-preview.yml`) publishes every push to Netlify. `main` goes to the site's main URL and every other branch gets its own preview URL, posted as a comment on the commit. It needs the repository secrets `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`; until they are added, the action fails and nothing is published. GitHub Pages stays off because it needs a paid plan for a private repo. Source: `toc-builder.html` in this project, also kept in the private GitHub repo https://github.com/Sattva-Consulting/ipn-toc-builder (with this brief as `docs/brief-and-status.md`; push both after every build).

**What it does**
- Five lanes: Problem, Activities, Outputs, Outcomes, Impact. Each lane has a guiding question and a placeholder hint.
- Cards are free text. Outputs and outcomes carry a "How you'll measure it" field.
- "Leads to…" on a card enters linking mode: cards in the next lane show "Link here" toggles; curved arrows connect linked cards (desktop). On narrow screens lanes stack and each card lists what it leads to instead of arrows.
- Assumptions list.
- Live checks with a progress bar: empty lanes; cards that lead nowhere in the next lane; outputs, outcomes and impact that nothing leads to; missing measures; no assumptions.
- English and Hindi interface (sample content stays in English).
- Undo/redo (buttons and Ctrl/Cmd+Z, Ctrl+Y outside text fields), New, Sample and "Copy link to ToC", which copies the shareable link straight to the clipboard. (The v1 Share link dialog and its "Open a link someone sent you" box were removed in v1.1; "Copy as text" was removed in v1.2.)
- Header (v1.2): the top label reads "IPN Theory of Change (ToC) Builder" (Hindi: "IPN थ्योरी ऑफ़ चेंज (ToC) बिल्डर"), with a small "What is ToC?" link beside it that opens IPN's resource page https://www.indiapartnernetwork.org/wp/resources/understanding-theory-of-change-toc/ in a new tab. The IPN logo sits at the top left on a white tile (embedded in the page as a 300px PNG, so it works offline) and links to the IPN home page.
- **Download** (v1.1) opens a menu of four formats, all generated in the browser with no library or server:
  - **PDF**: one page holding the drawn map (title, five lanes, cards with measures, arrows, assumptions, footer).
  - **PowerPoint (.pptx)**: one editable 16:9 slide with real shapes and curved connectors bound to the cards, so arrows follow when cards are moved; type shrinks to fit (9–16 pt) and the slide grows taller only if it must.
  - **Word (.docx)**: title, the map as a picture, then each lane as a heading with bulleted cards, their measures and "Leads to" lines, then assumptions; uses real Title/Heading 1/List Bullet styles.
  - **Image (PNG)**: the same drawing at 2× (3200 px wide), for WhatsApp.
  - Exports always use the light IPN palette, follow the interface language for labels, carry a "Made with the IPN Theory of Change builder" footer with the date, and mark the sample as "Sample for illustration". The dialog reminds users to keep beneficiaries' names and personal details out.
  - Saving: inside Claude the page uses the artifact `downloads` capability (declared on the artifact). Claude gives that capability only to people in Sattva's organisation, so outsiders opening the artifact see a picture to press-and-hold instead. Anywhere else (a static host or a local file) it is a normal browser download.
- **Usage counts** (merged in PR 5): the page counts visits, clicks on "Copy link to ToC", clicks on Download and which format was picked, using GoatCounter (open source, no cookies, no personal data). The page sends its own tiny request (no third-party script) carrying only a fixed name such as `copy-link`, the screen width and the referring site's name; never the page title, the `#code` or anything typed. It counts only on the hosts in `STATS_HOSTS` (now `ipn-site.netlify.app`), so Claude, Netlify previews and local files are never counted, and it respects Do Not Track and Global Privacy Control. A "What this page counts" note under the page explains this in English and Hindi. The counts go to `ipn-toc-builder.goatcounter.com`, which must be registered on goatcounter.com before anything is recorded; add IPN's own domain to `STATS_HOSTS` when the tool moves there.
- Opens with a marked sample: a girls' learning and transition programme with two deliberate gaps (an output with no measure, an outcome nothing leads to) so the checks have something to show.

**How the link works**
- State (title, organisation, language, lanes, links, assumptions) → JSON → deflate-raw (CompressionStream) → base32 using `a–z2–7`, prefixed `tocz` (or `tocu` uncompressed). The result is letters and digits only, because the artifact host passes only a plain `#name` between its URL and the page.
- The page writes the code to its own hash with `location.replace`. "Copy link to ToC" builds the link from the page's own address plus `#code` when it runs standalone (a static host such as IPN's own site, or a local file), so it always points back to wherever the page is served. Inside Claude the frame's own address is not shareable, so it falls back to `HOME`, currently the Claude artifact URL above. GitHub Pages is on hold (it needs a paid GitHub plan for a private repo), so when the tool gets a permanent home, change `HOME` to that address.
- Incoming links are sanitised (ids, lengths, valid links only) and everything is escaped on render.
- The latest draft is also kept in the browser's localStorage; load order is hash, then local draft, then sample.

**Search and AI discovery (v1.3)**
- Site address: `https://ipn-site.netlify.app` (the Netlify main URL) is the canonical address for now. It is one setting: `DEFAULT_SITE` in `scripts/build-site.mjs`, or the repository variable `SITE_URL`, which the build writes into every tag and file. Move it to an IPN domain when IPN's web team can host it.
- The build (`scripts/build-site.mjs`, run by the Netlify workflow) publishes the English page at `/`, a Hindi page at `/hi/` (Hindi title, description and explainer; opens in Hindi unless a shared link says otherwise), and `robots.txt`, `sitemap.xml` (with hreflang), `llms.txt`, `site.webmanifest`, `_headers`, icons and the share image from `site/`. Branch previews get `noindex` and a disallow-all robots.txt so they don't compete with the main site.
- Head tags: search title "Free Theory of Change (ToC) Builder for NGOs | IPN", meta description, canonical, hreflang (en, hi, x-default), Open Graph and Twitter tags with a 1200×630 preview image (`site/og-image.png`) for WhatsApp and LinkedIn.
- Favicon from the IPN emblem: a 64px PNG inside the page, plus `favicon.ico`, a 180px Apple touch icon and a 512px icon on the site.
- A plain-text explainer below the tool, in English and Hindi (shown by interface language): what a ToC is, who the tool is for, six steps, and eight FAQs and a closing line crediting India Partner Network (free/no account, where it's saved, WhatsApp sharing, Hindi, downloads, ToC vs logframe, keep beneficiary details out, it doesn't write for you). It uses no IPN statistics.
- JSON-LD: Organization (IPN with its social profiles), WebApplication (free, en/hi), HowTo, and FAQPage in both languages, built from the visible text.
- Usage counts record the page path, so visits to `/` and `/hi/` are counted separately. Changing the site address also updates the counter's allowed host.
- Speed: Google Fonts now load without blocking first paint. The page is about 108 KB (43 KB gzipped).
- Still to do outside the code: host on an IPN domain, link to it from IPN's ToC resource page, and submit the sitemap in Google Search Console once the address is final.

**Design**: IPN navy header with editable title (Merriweather) and organisation; Problem lane in warm yellow, middle lanes light blue, Impact lane in navy; orange for focus, linking and the Download button.

**Open questions and next steps**
- Test a shared link on another person's device once the artifact is shared publicly.
- Open the PowerPoint and Word exports in real Microsoft Office and Google Slides/Docs (so far checked only with LibreOffice and python-pptx/python-docx). Rubik and Merriweather won't be installed on most NGO machines, so Office will substitute fonts; layout allows about 12% slack for this.
- Possible further export: an Excel logframe (indicator, baseline, target, source per output and outcome) for M&E teams.
- Try with two or three NGOs: do the checks help or nag? Is the language clear in Hindi?
- Possible additions: more languages (Kannada, Tamil, Marathi); IPN-curated starter templates by sector; a printable one-page view; outcome-to-outcome links for longer causal chains; a link to IPN's M&E assessment and resources.
- Decide where the tools are hosted for real users (for example, a Tiny-Little-Office-style static site on IPN's domain).
