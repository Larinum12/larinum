# Research notes: personal portfolio and freelance sites

Accessed 2026-12-19. Method: page text fetched via a text-only fetcher (no screenshots), so visual/motion observations are NOT verified; only structure, copy roles and links. Skipped: cassie.codes (now a farewell page, no portfolio). Search for Uzbek freelancer sites returned only marketplace profiles (Jobbers, Freelancehunt, Fiverr), not standalone sites; not used as examples.

## 1. First screen: identity and value
- Brittany Chiang: name, role ("Frontend Engineer"), one-line promise of what she builds. Three nav links only.
- Rauno Freiberg: name, one-line identity, then a list of short "Make it …" statements, a values statement instead of a bio.
- Paco Coursey / Jakub Krehel: name + current role + one sentence of credible context.
- Lukasz Adam: greeting, role ("Creator and Illustrator"), nav of 4 items.
- Pattern: name + role + one concrete sentence; no hero slogans. None showed a price or a CTA button above the fold.

## 2. Services without overload
- Lukasz Adam lists only three offers, each one line + link out.
- Paco groups into Building / Projects / Writing / Now / Connect: a single scrolling list, short descriptions.
- Takeaway: few categories, one line each; detail lives on a separate page.

## 3. Credibility with few/no clients
- Jakub.kr and Paco show own products/open-source projects as text lists with one-line descriptions rather than client case studies.
- Brittany Chiang uses cards: title, short description, tech tags, screenshot.
- Lukasz Adam uses third-party review screenshots (Gumroad) and a rating instead of case studies.
- Takeaway: own projects, tags, screenshots and external proof (reviews, public repos) substitute for client logos.

## 4. Contact conversion
- Lukasz Adam: short form (name, email, message) plus visible email and a promise of quick reply, the only example with a real form.
- Rauno: email with one-click copy and a "Copied" confirmation.
- Brittany: no email/form, only profile links (weak for a freelancer).
- Paco/Jakub: email + social links, no button.
- Uzum (uzum.uz) links to a Telegram channel in its footer area. None of the personal sites had a messenger-first CTA; this is a gap we can own for Uzbekistan/CIS. (Not verified whether any has WhatsApp.)

## 5. Multilingual usability
- uzum.uz: Russian/Uzbek switcher in the header; Uzbek under `/uz/` prefix; labels in each language's own name ("Русский", "Oʻzbekcha").
- olx.uz: compact switcher in the header ("O'Z" / "Рус"); Uzbek at `/oz/`, Russian unprefixed.
- tilda.education: header dropdown "Ru / En"; Russian at root, English under `/en/`.
- Whether any remembers the choice was not visible from page text (unverified).
- Pattern: separate URL per language, switcher in header, labels in the native language.

## 6. Interactions: clarity vs decoration
- Clarity: copy-to-clipboard email with confirmation (Rauno); skip-to-content link and numbered experience timeline (Brittany); header language dropdown.
- Decorative / unverified: motion and hover effects could not be assessed without rendering; do not assume.

## 7. Recommendations for this site
1. Hero = name + "what I make for whom" in one sentence + two buttons: "Написать в Telegram" and "Посмотреть работы". Copy per language, not translated word for word.
2. Show six services as one-line cards with a "from / what you get" hint; open detail on click, not all at once.
3. With no client work: label projects honestly as "own / test project", show goal, tools, process, screenshot; add a public repo or live demo link for each. No fake testimonials.
4. Contact: Telegram and WhatsApp buttons first, copy-email with confirmation, plus a short brief form (service, budget range, deadline, contact) that opens a prefilled message if backend is absent.
5. Languages: `/ru/`, `/uz/`, `/en/` URLs, header switcher labelled "RU / OʻZ / EN", save choice in localStorage, `hreflang` tags, never auto-redirect without a visible way back.

## Sources
- https://www.brittanychiang.com
- https://www.rauno.me
- https://paco.me
- https://www.lukaszadam.com
- https://jakub.kr (redirected from jakubkrehel.com)
- https://www.lynnandtonic.com (minimal: nav only, little usable)
- https://www.tilda.education
- https://uzum.uz
- https://www.olx.uz
- https://www.cassie.codes (skipped, farewell page)
