# Mooncalf website prototype

A static site: plain HTML, CSS, and JavaScript, with no build step. It needs a web server that serves files and shows folder listings, as the Hell's Kitchen server does. GitHub Pages does not show folder listings, so The Minutes would not work there.

## Files

- `index.html`: the home page. It has the live moon arc, the star trail, the sections list, and the notice board.
- `who-we-are.html`: the template for inner pages. To make a new page, copy it and edit only what sits between the "Page content" comments. Then update the `<title>`, the `aria-current` link in the masthead, and the footer text. A copy keeps the lines it needs: `base.css` and `page.css` in the `<head>`, and `components/js/moon.js` before `</body>`. To add the new page to the menu, add its link to the masthead of every inner page. For a page without a drop cap, change `<div class="body">` to `<div class="body plain">`.
- `contact.html`: the contact page ("Closing Ceremony" on the home page, "Contact Us" in the menu).
- `minutes.html`: the issue archive, "The Minutes". See "How the issue list works" below.
- `pdfs/`: the issues, one folder per semester volume. The PDFs in the package are blank mock-ups.
- `notices.csv`: one row per notice. The columns are:
  - `style`: `typed` or `handwritten`.
  - `title`
  - `body`: a blank line inside the cell starts a new paragraph.
  - `contact`: an email address or a web link.
  - `show_until`: a date such as `2027-02-15`. The notice disappears after that day.
- `components/css/`: the styles. Every page loads `base.css` (fonts, colours, defaults) first.
  - `home.css`: the home page only.
  - `page.css`: the inner pages (Who We Are, The Minutes, Contact Us, and any page copied from them).
  - `minutes.css`: The Minutes only, on top of `page.css`.
  - To change a colour everywhere, edit the variables at the top of `base.css` (`--bg`, `--ink`, and so on).
- `components/js/moon.js`: the moon-phase calculation, shared by every page. Any element with a `data-moon` attribute is filled with tonight's moon glyph.
- `components/js/csv.js`: reads `notices.csv` for the home page.
- `components/js/home.js`: everything else on the home page: the moon arc, star trail, notice board, and prototype controls. It must load after `moon.js` and `csv.js`.
- `components/js/minutes.js`: builds The Minutes from the folder listings. It must load after `moon.js`.
- `components/fonts/`: the web fonts. Jost, Syne Mono, and Bodoni Moda are under the SIL Open Font License; the licences are in `components/fonts/licenses/`. Mooncalf 1921 and Mooncalf Moons are Mooncalf's own.

## How the issue list works

There is no list to keep up to date. The Minutes reads the folders themselves, the same way GDT's print-on-demand page does:

1. The browser opens the server's folder listing for `pdfs/` (the plain "Index of /pdfs/" page) and picks out the volume folders.
2. It opens each volume folder's listing and picks out the PDFs.
3. It reads the volume number, issue number, cover line, and any date from the names, sorts them, and draws the list.

So adding an issue is one step: put the PDF in its volume folder. It appears the next time someone loads the page. Renaming or deleting a file changes or removes it the same way.

### Naming

    pdfs/Volume01 Fall 2026/03-After the Midterms.pdf
    pdfs/Volume01 Fall 2026/2026-10-28 03-After the Midterms.pdf    (same issue, with its date)

- **Volume folders** are `Volume`, the number, then the semester: `Volume02 Spring 2027`. Start a new one each semester. Whatever follows the number is shown in small type beside "Volume 2", so it can be anything (`Volume03 (rebuilt from QuarkXPress)`), or left off entirely (`Volume04`). Underscores become spaces, and a leading dash or colon is dropped. Folders that don't start with `Volume` (or `Vol`) and a number are ignored.
- **Issue number:** the number before the dash. Letters are fine (`10a-`, `10b-`).
- **Cover line:** everything after the number. It's what the site shows as the issue's title.
- **Specials:** a file with no number, such as `Halloween Special.pdf`, is listed after the numbered issues.
- **Compilations:** a file starting `00` is listed last, as "All".

### Order

Order comes only from the numbers in the names, never from file dates. File dates can't be trusted: a back issue rebuilt years later from its original layout files gets a brand-new date.

- The highest-numbered volume is listed first and starts open; older volumes start closed.
- Within a volume: numbered issues in order (`9`, `10a`, `10b`, `11`), then specials, then compilations.
- The highest-numbered issue in the highest-numbered volume is marked "latest".

### Moons

Every issue gets a moon badge.

- **With a date:** if the file name starts with a date written `YYYY-MM-DD` and a space, the badge shows the real moon for that day, worked out by `components/js/moon.js`. Hovering over it shows the date and the phase, for example "Oct 28, 2026, full moon". Use the date the issue came out.
- **Without a date:** the badge shows a random moon. It's chosen from the volume and file name, so it stays the same on every visit and doesn't change if the date is added later. Nothing is shown on hover, since there is no real date behind it.
- **Blue moons:** about one issue in ten, chosen at random the same way, gets a cyan badge. Adding or changing the date doesn't change which issues are blue.

The date is optional and only affects the moon. Leaving it off is fine; the issue still lists in the right place. It's worth adding when the date is known, and worth looking up for back issues if anyone has the time.

### Requirements and fallbacks

- The server must show folder listings for `pdfs/` and its volume folders. Hellskitchen.org already does for GDT's PDF folders. Don't put an `index.html` in those folders, or the server shows that page instead of the listing.
- Without JavaScript, or if the list fails to load, The Minutes still shows a plain "Browse every PDF" link to `pdfs/`, which opens the server's own folder listing.

## Previewing on your computer

Opening the pages by double-clicking shows them, but the notice board and The Minutes stay empty: browsers won't let a page opened from your files read other files or folders. Run a tiny local server from this folder instead:

    python3 -m http.server

Then visit http://localhost:8000. Python's server shows folder listings, so The Minutes works locally just as it will online. Drop test PDFs into `pdfs/` and reload.

## Before going live

- Switch off prototype mode: in `index.html` and `minutes.html`, change `<body data-prototype="on">` to `data-prototype="off"`. That hides the controls panel and the grey "Prototype:" notes, and the home page always shows today's moon. Set it back to `"on"` to test dates.
- Replace the placeholder email address in `notices.csv` and `contact.html`.
- Replace the mock PDFs in `pdfs/` with real issues.
