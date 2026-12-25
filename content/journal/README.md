# Journal posts

One post = one or two Markdown files in this folder, named `<slug>.lv.md` and/or `<slug>.en.md`
(the slug becomes the URL: `/zurnals/<slug>` and `/en/journal/<slug>`; lowercase letters, digits, hyphens).
A post written in only one language is shown in that language on both sites.

```markdown
---
title: Jaunā siena Grīziņkalnā
excerpt: Viena rinda, kas parādās sarakstā.
date: 2027-01-15
cover: blue-bull          # optional: slug of an artwork whose image becomes the cover
artworks: blue-bull, kilg # optional: artworks linked under the post
---

Post text in **Markdown**. Images: `![alt text](https://…)`. YouTube: paste the
`https://www.youtube.com/watch?v=…` link on its own line.
```

Commit the file (GitHub → Add file → Create new file works in the browser);
Cloudflare rebuilds the site in about two minutes. Posts dated in the future appear only
after a rebuild on or after that date.
