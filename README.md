# hhhydrogen.github.io

Personal site of Hritwik Haldar, built like a night at the cinema.
Plain HTML, CSS and a little JavaScript. No build step, free to host on GitHub Pages.

## Pages

| File | Page |
|---|---|
| index.html | Home: the cinema screen and "Now showing" posters |
| about.html | The lead: bio and journey |
| research.html | The plot: a gentle research overview |
| filmography.html | Published papers |
| laurels.html | Awards, talks, teaching |
| offscreen.html | Films and Letterboxd |
| credits.html | Contact, with rolling end credits |

Shared styles are in `css/site.css`, shared behaviour is in `js/site.js`, and every illustration is an original SVG in `img/`. You're free to use them.

## Put it online (free, about 5 minutes)

1. Create a GitHub account called **hhhydrogen** (or use an existing one).
2. Create a new **public** repository named exactly **hhhydrogen.github.io**.
3. Choose **Add file > Upload files** and drag in **everything in this folder, keeping the `css`, `js` and `img` folders**. Then commit.
4. Go to **Settings > Pages** and set Source to **Deploy from a branch**, Branch **main**, folder **/ (root)**.
5. After a minute or two the site is live at **https://hhhydrogen.github.io**.

## Photos

`img/portrait.jpg` (About page) and `img/talk.jpg` (home and Laurels) are your own photos. The slide in the talk photo is blurred on purpose, so unpublished chemistry stays private. Replace either file with the same name to swap it.

## Film stats

The numbers on `offscreen.html` were counted from your Letterboxd profile on 18 Dec 2026. To refresh them, edit the `dist`, `months`, `directors` and `five` values written into that page, or ask Claude to recount.

## The ball mill

`js/mill.js` is a small physics simulation. Any `<canvas class="mill">` on a page becomes a mill. Add a range input, `.play` and `.reset` buttons and a `.meter` beside it, inside a `.mill-wrap`, to get the controls.

## Adding a paper later

Copy one `<article class="film">…</article>` block in `filmography.html` and change the year, title, authors, journal and DOI.
Use `role lead` with "Lead role" for first-author papers.

## Free photos, if you want real ones

Unsplash (unsplash.com) and Pexels (pexels.com) photos are free to use, even commercially, with no attribution needed. Search "cinema", "film reel" or "theatre seats", download one, put it in `img/` and point an `<img src="img/...">` at it.
