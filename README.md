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
- English and Hindi interface, undo and redo, "Copy as text" for proposals, and a share dialog.
- Opens with a clearly marked sample so first-time users see how it works.

The full design notes, how the link encoding works, and the current status and next steps are in [docs/brief-and-status.md](docs/brief-and-status.md).

## Files

| File | What it is |
|---|---|
| `toc-builder.html` | The whole app: one self-contained HTML file with no build step and no dependencies beyond Google Fonts. |
| `index.html` | Forwards the Pages root address to `toc-builder.html`, keeping the link's document. |
| `docs/brief-and-status.md` | The project brief and the status of the current prototype. Updated with every build. |

## Live app

https://sattva-consulting.github.io/ipn-toc-builder/

The app is served by GitHub Pages from the root of `main`. `index.html` forwards to `toc-builder.html` and keeps any `#` link, so both addresses open a shared Theory of Change. `.nojekyll` tells Pages to serve the files as they are.

## Running it

Open `toc-builder.html` in a browser. Nothing to install.

The Share button builds links on the address in the `BASE` constant in the HTML. It should be `https://sattva-consulting.github.io/ipn-toc-builder/toc-builder.html`; change it if the app is hosted somewhere else.

## Status

Prototype v1, December 2026. Not yet tested with NGOs. See the brief for open questions.
