# MILOS Lab website (milos-lab.org)

One static page (`index.html` + `assets/`) for the Machine Learning Optimization and Systems
Laboratory at UT San Antonio. Same visual family as markopoulos.us (Charter serif, navy `#022b6d`,
system-ui UI, soft tinted news cards, same dark-mode `theme` key).

## How it syncs with markopoulos.us — edit only the personal page
At load the page fetches **https://markopoulos.us/** (GitHub Pages sends
`Access-Control-Allow-Origin: *`, verified Dec 5 2026), parses it with `DOMParser`, and builds:

| Lab section | Pulled from markopoulos.us |
|---|---|
| Projects & sponsors | Funding → *Current Grants* (cards) / *Past Grants* (list): title, sponsor, dates, role, award #, project link (no $ amounts); “Sponsors include …” sentence |
| People | Student Mentoring → Doctoral *Current* / *Graduated*, M.S./B.S. *Current* (degree, start, research, co-advisor, bold distinctions, LinkedIn, dissertation, first position); M.S./B.S. alumni from the collapsed *Graduated* list (`details.alumni-ms`) |
| PI bio | Brief Biography paragraph (with live counts). The lab page cuts it before the “He is an IEEE Senior Member …” sentence (memberships and education stay on markopoulos.us); `shortBio()` in `src/milos.js` |
| Publications | Journal / Conference / Chapters + Patents; advisee (†) names highlighted; grouped by year; filters: type, student-led, search (no topic tagging: papers are never auto-classified) |
| News | Same builder as the personal News column, **lab-filtered**: papers, patents, grants, student joins/graduations, paper awards & advisee distinctions, invited talks/tutorials/panels, conference organization. Personal service roles, positions, teaching, personal honors are excluded |
| Teaching | Teaching → *Courses at UT San Antonio* (cards: course numbers, level, 3-line descriptions, terms, student rating) and *Courses at RIT* (collapsed list). Short course descriptions are lab-side (`COURSE_INFO` in `src/milos.js`). |

Optional hooks on markopoulos.us entries (not required; none added yet):
`data-lab="skip"` hide an entry from the lab page · `data-lab="news"` force an entry into lab News
(e.g., a personal honor) · existing `data-news="skip"`, `data-date`, `data-news-text` are honored.
`data-fullname="First Last"` on a student `<li>` gives the lab page the full name (used for Levreese Davis).
The M.S./B.S. alumni list is no longer stored on the lab page; it is read from markopoulos.us.

**Lab-only content lives here** (edit `src/`): mission, research-area cards (descriptions only; no links to papers, no topic tags), application areas,
facilities, Join-us text, sponsor logos, contact/location, and `PEOPLE` in `src/milos.js`
(family name → full name + photo).

**Behavior notes:** every external link opens in a new tab (`fixLinks()` enforces it after each render); News shows the latest 6 posts and the rest scroll inside a fixed-height box (newest first, year headings); sponsor logos (NSF, AFOSR, NGA, AFRL, DoD, NIH) are in `assets/sponsors/`. The NGA seal is the public-domain U.S. Government seal from Wikimedia Commons (`US-NationalGeospatialIntelligenceAgency-2008Seal.svg`); note 10 U.S.C. §425 restricts use of the seal in ways that imply NGA endorsement — it is used here only to acknowledge sponsorship. A new student added on markopoulos.us appears automatically
with an initials avatar; to add a photo, drop `assets/people/<name>.jpg` and add one line to `PEOPLE`.

### Fallback / SEO
`src/build.py` embeds a snapshot of the personal page (`<template id="cv-snapshot">`) and
pre-renders the page with headless Chrome, so the shipped HTML already contains all
publications, people, projects and news (search engines, no-JS, offline). In the browser the page
renders from the snapshot instantly, then replaces it with the live markopoulos.us data
(8 s timeout). Footer dot: green = live, amber = snapshot.

## Build
```
python3 src/build.py                          # snapshot from ../markopoulos-site/index.html
python3 src/build.py --cv https://markopoulos.us/   # snapshot from the live site
```
Re-running is only needed to refresh the snapshot or after editing `src/`. The optional
`.github/workflows/refresh-snapshot.yml` does it weekly if the site is on GitHub.

## Local test (two ports)
```
python3 src/serve_cors.py ../markopoulos-site 8766 &   # personal site, with CORS like GitHub Pages
python3 src/serve_cors.py . 8767 &                      # lab site
open "http://127.0.0.1:8767/index.html?source=http://127.0.0.1:8766/index.html"
src/shots.sh                                            # screenshots into review-shots/
```
`?source=` is honored only on localhost; production always uses the `<meta name="milos-source">` URL.

## Hosting (findings, Dec 5 2026)
- `milos-lab.org` DNS is on Google Domains name servers (now Squarespace Domains). Apex A records →
  Squarespace (198.185.159.144/145, 198.49.23.144/145), which 301-redirects to `www`.
- `www.milos-lab.org` CNAME → `ghs.googlehosted.com` = **Google Sites**.
- `markopoulos.us` is on **GitHub Pages** (185.199.108–111.153).

Recommended: host the lab page on GitHub Pages like markopoulos.us.
1. Create a repo (e.g. `milos-lab`), upload the contents of this folder, Settings → Pages → deploy from `main` / root.
2. Settings → Pages → Custom domain: `www.milos-lab.org` (tick *Enforce HTTPS* once the certificate is issued).
3. In the Google Sites editor, remove the custom URL `www.milos-lab.org` (Settings → Custom domains).
4. In Squarespace Domains DNS: change `www` CNAME from `ghs.googlehosted.com` to `<github-username>.github.io`;
   either keep the apex → www forwarding, or replace the apex A records with GitHub's
   185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153.
Alternative with zero DNS work: keep Google Sites and embed is NOT recommended (Google Sites cannot host custom JS pages).

## Round 4 notes (Dec 5 2026)
- Research areas: descriptions only. No link from an area to papers and no topic filter/tags in the publication list (keyword classification was unreliable and has been removed). “Trustworthy AI” now covers learning from limited/corrupted data.
- Logo: nav brand, hero mark, favicon. Past projects: timeline by start year with sponsor mark. Line-height: every `font:` shorthand now carries an explicit line-height (the shorthand resets it).
- Mozaffari advising period (2020 – 2022, until Prof. Markopoulos left RIT for UTSA) is read from the “partial advising, 2020 – 2022” note on markopoulos.us and shown as “advised 2020 – 2022 (partial)”.

## Layout inside the GitHub repo panagiotismarkopoulosphd/web
This site lives in `milos/` (served at https://markopoulos.us/milos/). Asset paths are relative, and `src/build.py` reads the personal page at `../index.html`. GitHub Pages allows one custom domain per repository, so to serve it at www.milos-lab.org it needs its own repo (see Hosting).

## Round 5 notes (Dec 5 2026)
- Hero: large logo at left, title + MILOS at right; lab description, affiliation chips and buttons span the full width under that pair. The San Pedro I photo moved to a new Facilities section (nav link included; the menu collapses below 1100px so nine items never wrap).
- Teaching is its own section (not under Join us). Playground links removed. Course descriptions are written to wrap to 3 lines at desktop card width.
- Student LinkedIn links sit at the bottom of each people card so they align across a row. Sponsor strip logos are 80px (was 64px); timeline tiles are 66px (was 52px).
