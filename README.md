# IPN Theory of Change builder

A small, single-page web app that helps nonprofits draw their Theory of Change: the problem they work on, what they do, what that produces, the changes it leads to, and the long-term impact they aim for. It is one of the **IPN Tiny Tools**, a set of single-purpose apps for the NGOs that use [India Partner Network](https://www.indiapartnernetwork.org/) (IPN), designed and built by Sattva Consulting.

## Why it exists

IPN works mostly with small and mid-size Indian nonprofits. Many are run by founders or small teams who share work over WhatsApp, work in Hindi or other regional languages, and keep their data on paper or in Excel. IPN's assessments found that 30% of these NGOs have no Theory of Change. This tool gives them a guided, low-effort way to write one, with checks that point out gaps instead of generating content for them.

## The approach

The tools follow the ideas of Aboard's [Tiny Little Office](https://github.com/aboard-io/tinylittleoffice): the document lives in the link. There are no accounts and no server. Copying the link copies the document, so an NGO can send its Theory of Change over WhatsApp the way it already shares things, and IPN can publish vetted starter templates as plain links.

Because anyone with the link has the document, the tool should never hold beneficiary personal data.

## What the app does

- Five lanes (Problem, Activities, Outputs, Outcomes, Impact), each with a guiding question.
- Cards linked with "Leads to…", drawn as arrows on desktop and listed on phones.
- A "How you'll measure it" field on outputs and outcomes, and a list of assumptions.
- Live checks with a progress bar: empty lanes, broken chains, missing measures, no assumptions.
- English and Hindi interface, undo and redo, "Copy link to ToC", and downloads as PDF, PowerPoint, Word or PNG.
- An explainer and FAQs below the tool, structured data and share previews, so search engines and AI assistants can find and describe it.
- Opens with a clearly marked sample so first-time users see how it works.

The full design notes, how the link encoding works, and the current status and next steps are in [docs/brief-and-status.md](docs/brief-and-status.md).

## Files

| File | What it is |
|---|---|
| `toc-builder.html` | The whole app: one self-contained HTML file with no build step and no dependencies beyond Google Fonts. |
| `scripts/build-site.mjs` | Builds the Netlify site: English page at `/`, Hindi page at `/hi/`, and the files in `site/`. Holds the site address setting. |
| `site/` | robots.txt, sitemap.xml, llms.txt, web manifest, Netlify headers, icons and the share preview image. `{{SITE}}` is filled in at build time. |
| `docs/brief-and-status.md` | The project brief and the status of the current prototype. Updated with every build. |

## Running it

Open `toc-builder.html` in a browser. Nothing to install.

To build the site as Netlify does, run `node scripts/build-site.mjs` and open `dist/`. The site address lives in `DEFAULT_SITE` in that script (or the `SITE_URL` repository variable).

## Test builds

Every push is published to Netlify by `.github/workflows/netlify-preview.yml`. `main` goes to the site's main URL; other branches get a preview URL of the form `https://<branch>--<site>.netlify.app`, which the action posts as a comment on the commit. The action needs two repository secrets, `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID`.

## Status

Prototype v1.3, December 2026. Not yet tested with NGOs. See the brief for open questions.
