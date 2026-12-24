// Builds the static site in dist/ (published to GitHub Pages) from toc-builder.html and the files in site/.
// No dependencies: run with `node scripts/build-site.mjs`.
//
// SITE_URL is the one setting to change when the tool moves to a new address
// (for example an IPN domain). It can also be set as an environment variable.
// BRANCH (set by the workflow) marks non-main builds as noindex, so preview
// URLs don't compete with the real site in search results.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, rmSync } from 'node:fs';

const DEFAULT_SITE = 'https://sattva-consulting.github.io/ipn-toc-builder'; // the address written in toc-builder.html
const SITE = (process.env.SITE_URL || DEFAULT_SITE).replace(/\/+$/, '');
const BRANCH = process.env.BRANCH || 'main';
const PREVIEW = BRANCH !== 'main';
const DATE = new Date().toISOString().slice(0, 10);

const swap = (s, from, to, label) => {
  const n = s.split(from).length - 1;
  if (n < 1) throw new Error(`build: couldn't find ${label || from}`);
  return s.split(from).join(to);
};

let en = readFileSync('toc-builder.html', 'utf8');
if (SITE !== DEFAULT_SITE) {
  en = swap(en, DEFAULT_SITE, SITE, 'site URL');
  // the usage counter only counts on the real site's host (STATS_HOSTS)
  en = swap(en, `'${new URL(DEFAULT_SITE).host}'`, `'${new URL(SITE).host}'`, 'STATS_HOSTS host');
}
if (PREVIEW) en = swap(en, '<meta name="robots" content="index,follow,max-image-preview:large">', '<meta name="robots" content="noindex">', 'robots meta');

// The Hindi page: same app, Hindi metadata, opens in Hindi, explainer shown in Hindi.
let hi = en;
const HI = [
  ['<html lang="en">', '<html lang="hi">'],
  ['<title>Free Theory of Change (ToC) Builder for NGOs | IPN</title>', '<title>मुफ़्त थ्योरी ऑफ चेंज (ToC) बिल्डर, NGO के लिए | IPN</title>'],
  ['<meta name="description" content="Draw your NGO’s Theory of Change in five lanes, from the problem to long-term impact, with checks that point out gaps. Free, no sign-up, in English and Hindi. Share it as a link or download it as PDF, PowerPoint, Word or Excel.">',
   '<meta name="description" content="समस्या से इम्पैक्ट तक, पाँच पंक्तियों में अपनी संस्था की थ्योरी ऑफ चेंज बनाएँ, और कमियाँ जाँचें। मुफ़्त, बिना साइन-अप, हिंदी और अंग्रेज़ी में। लिंक से साझा करें या PDF, PowerPoint, Word और Excel में डाउनलोड करें।">'],
  [`<link rel="canonical" href="${SITE}/">`, `<link rel="canonical" href="${SITE}/hi/">`],
  ['<meta property="og:title" content="Free Theory of Change (ToC) Builder for NGOs">', '<meta property="og:title" content="मुफ़्त थ्योरी ऑफ चेंज (ToC) बिल्डर, NGO के लिए">'],
  ['<meta property="og:description" content="Map your programme from problem to impact, with checks for gaps. No sign-up. English and Hindi. Share as a link or download as PDF, PowerPoint, Word or Excel.">',
   '<meta property="og:description" content="समस्या से इम्पैक्ट तक अपने कार्यक्रम का नक्शा बनाएँ और कमियाँ जाँचें। बिना साइन-अप, हिंदी और अंग्रेज़ी में। लिंक से साझा करें या PDF, PowerPoint, Word और Excel में डाउनलोड करें।">'],
  [`<meta property="og:url" content="${SITE}/">`, `<meta property="og:url" content="${SITE}/hi/">`],
  ['<meta property="og:locale" content="en_IN">\n<meta property="og:locale:alternate" content="hi_IN">', '<meta property="og:locale" content="hi_IN">\n<meta property="og:locale:alternate" content="en_IN">'],
  ['<section id="about" class="about band" data-show="en">', '<section id="about" class="about band" data-show="hi">'],
];
for (const [a, b] of HI) hi = swap(hi, a, b);

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/hi', { recursive: true });
writeFileSync('dist/index.html', en);
writeFileSync('dist/toc-builder.html', en); // keeps old links working; its canonical points to /
writeFileSync('dist/hi/index.html', hi);

for (const f of readdirSync('site')) {
  if (/\.(png|ico)$/.test(f)) { copyFileSync(`site/${f}`, `dist/${f}`); continue; }
  let t = readFileSync(`site/${f}`, 'utf8').replaceAll('{{SITE}}', SITE).replaceAll('{{DATE}}', DATE);
  if (PREVIEW && f === 'robots.txt') t = 'User-agent: *\nDisallow: /\n';
  writeFileSync(`dist/${f}`, t);
}
console.log(`Built dist/ for ${SITE}${PREVIEW ? ` (preview of ${BRANCH}, noindex)` : ''}`);
