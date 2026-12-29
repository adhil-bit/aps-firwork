# PopperzIn

| Folder | What it is |
|---|---|
| `site/` | **The website that goes live**: the 9-second opening film, products, combos, enquiry list, web app and the Android download |
| `site/admin.html` | The dashboard, at `/admin` on Vercel: enquiries, products with variants, combos, modifiers, shop details |
| `api/` | The small server behind both, for Vercel: catalogue, enquiries, photos, sign-in |
| `android/` | The Android app |
| everything else | Earlier designs, listed on `client.html` |

**Enquiry only.** Online sale of firecrackers is not allowed in India, so the website has no cart, payment or public prices.
Prices typed in the dashboard are for the shop only; the server never sends them to visitors.

## Put it on Vercel, with Cloudflare as the database

Products (as JSON), enquiries, sign-in and photos are kept in one Cloudflare **D1** database called `popperzin`.
The server makes the database and its tables by itself on first use. The website's own files stay on Vercel.

1. **Cloudflare token.** In Cloudflare open **My Profile, API Tokens, Create Token, Create Custom Token**.
   Permission: **Account, D1, Edit**. Account resources: only the shop's account. Copy the token; it is shown once.
2. **Vercel.** On vercel.com choose **Add New, Project** and pick this repository. Open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `CLOUDFLARE_ACCOUNT_ID` | the 32 letters and digits after `dash.cloudflare.com/` in the dashboard's address |
   | `CLOUDFLARE_API_TOKEN` | the token from step 1 |
   | `ADMIN_SETUP_CODE` | any secret words, 8 characters or more |

3. Press **Deploy**. No other setting needs changing (`vercel.json` has them).
4. Open `/admin`, type your email, a new password (12 characters or more) and the setup code. This works once; after that the code opens nothing.

Keep the token and the setup code only in Vercel: never in this repository, which is public.

After that, every push to `main` updates the site.

Without a server (for example on GitHub Pages) the website shows the products in `site/data/catalogue.json`, enquiries are not sent,
and the dashboard opens as a demo that keeps changes in that browser only.

## The earlier designs

**Page to show a client:** `client.html` lists all 26 designs, numbered.

The website for Popperz. It is a plain static site: no build step, no libraries, nothing to install.

- **`landing-1.html`: the first landing page.** A film of fireworks over a terrace, a fuse that burns as you scroll and
  sets off each kind of firework, and an enquiry list that the visitor sends to the shop on WhatsApp.
- **`themes.html`: the ten earlier designs**, kept for comparison (see further down).

![Landing page on desktop](previews/landing.jpg)

| Phone, first screen | Phone, main sections |
|---|---|

## The landing page

**Enquiry only.** Online sale of firecrackers is not allowed in India, so the page has no cart, prices,
checkout or payment. Visitors build a list and send it as a WhatsApp message; the sale happens at the shop.
Please keep it that way when editing.

**The films and pictures are computer-made**, rendered for this site. They are not recordings, and the page
says so. They show each kind of firework, not a particular product.

### Edit it

| To change | Edit |
|---|---|
| Phone, WhatsApp number, address, opening hours | `js/content.js`, the `contact` block. Used by both pages. While a value is empty the page shows a "to be added" line. |
| What each firework is, what you see, how it is used; the safety rules | `js/content.js` (`range` and `safety`) |
| Headline, buttons, how it works, questions, enquiry message, footer | `js/landing-content.js` |
| Colours, type and layout | `css/landing.css` |
| Films and pictures | `media/` (see below) |

Until a WhatsApp number is filled in, the enquiry list offers **Copy list** instead of sending. Once
`contact.whatsapp` has a number (with country code, for example `+91 98765 43210`) the **Send list on WhatsApp**
button appears and opens a chat with the list already written.

Garland crackers (ladi) are left off the landing page because joined crackers were banned in the Supreme Court's
2018 ruling. The switch is `showGarland` at the top of `js/landing-content.js`; leave it `false` unless you are
sure they may lawfully be shown.

### Media

| File | What |
|---|---|
| `media/hero-wide.mp4`, `hero-tall.mp4` (+ `.jpg` posters) | The hero film, 10 seconds, looping: 1600 x 680 for wide screens, 720 x 1024 for phones. Only one is loaded. |
| `media/rocket.mp4`, `flowerpot.mp4`, `chakkar.mp4`, `sparkler.mp4`, `cake.mp4` (+ `.jpg` posters) | One film per firework, 720 x 720. Loaded only when scrolled near, played only when on screen. |
| `media/*-object.jpg` | A close picture of each cracker. |
| `media/tex-concrete.jpg`, `tex-kraft.jpg` | Background textures. |
| `media/garland.*` | Only used if `showGarland` is turned on. |

All videos are H.264 without sound. People who ask their device for reduced motion get still pictures and a play button.

## The ten earlier designs

A one-page 3D site in **ten designs** to choose from, now at `themes.html`.

![All ten designs](previews/all-themes.jpg)

## Compare the ten designs

Open `themes.html` and use the bar at the bottom of the screen: the arrows step through the designs,
and tapping the name opens a picker with all ten. On a keyboard the left and right arrow keys do the same.
Each design has its own address, so a link can be sent to someone else, for example `themes.html#temple-night`.

| | Design | Address ends with | Desktop | Phone |
|---|---|---|---|---|
| 1 | **Cracker label**<br>Flat printed-label look in red, yellow and blue: a giant rocket over turning sun rays. Daylight. | `#cracker-label` | ![Cracker label on desktop](previews/01-cracker-label.jpg) | ![Cracker label on a phone](previews/01-cracker-label-phone.jpg) |
| 2 | **Temple night**<br>A lamp-lit gopuram under gold willow fireworks. | `#temple-night` | ![Temple night on desktop](previews/02-temple-night.jpg) | ![Temple night on a phone](previews/02-temple-night-phone.jpg) |
| 3 | **Diya courtyard**<br>Seen from above: a rangoli ringed with lit diyas and marigolds, with flower pots going off. | `#diya-courtyard` | ![Diya courtyard on desktop](previews/03-diya-courtyard.jpg) | ![Diya courtyard on a phone](previews/03-diya-courtyard-phone.jpg) |
| 4 | **Still water**<br>A lake at blue hour, one firework at a time, reflected in the water. Very quiet. | `#still-water` | ![Still water on desktop](previews/04-still-water.jpg) | ![Still water on a phone](previews/04-still-water-phone.jpg) |
| 5 | **Rooftop city**<br>From a terrace parapet: blocks of lit windows and a wide, many-coloured show. | `#rooftop-city` | ![Rooftop city on desktop](previews/05-rooftop-city.jpg) | ![Rooftop city on a phone](previews/05-rooftop-city-phone.jpg) |
| 6 | **Paper sky**<br>Cut-paper hills, houses and paper bursts in daylight. | `#paper-sky` | ![Paper sky on desktop](previews/06-paper-sky.jpg) | ![Paper sky on a phone](previews/06-paper-sky-phone.jpg) |
| 7 | **Chakkar**<br>One giant ground spinner throwing sparks across a single hot red field. | `#chakkar` | ![Chakkar on desktop](previews/07-chakkar.jpg) | ![Chakkar on a phone](previews/07-chakkar-phone.jpg) |
| 8 | **Showroom**<br>A white gallery with the fireworks on plinths and a night window behind. Light. | `#showroom` | ![Showroom on desktop](previews/08-showroom.jpg) | ![Showroom on a phone](previews/08-showroom-phone.jpg) |
| 9 | **Silver screen**<br>Black, white and silver only, framed like a film strip. | `#silver-screen` | ![Silver screen on desktop](previews/09-silver-screen.jpg) | ![Silver screen on a phone](previews/09-silver-screen-phone.jpg) |
| 10 | **Mela dusk**<br>A fair at dusk: a turning ferris wheel, stalls and festoon lights. | `#mela-dusk` | ![Mela dusk on desktop](previews/10-mela-dusk.jpg) | ![Mela dusk on a phone](previews/10-mela-dusk-phone.jpg) |

The desktop pictures are 1280 × 800. The phone pictures show a 390 × 844 screen, saved at double size (780 × 1688) so they stay sharp.

## Put it online with GitHub Pages

1. Open the repository on GitHub and go to **Settings**, then **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Choose the **main** branch and the **/ (root)** folder, then press **Save**.
4. Wait a minute or two. The page shows the site address, which will look like
   `https://<your-user-name>.github.io/aps-firwork/`.

To look at it on your own computer instead, just open `landing-1.html` (or `themes.html`) in a browser.

## Change the text and contact details (both pages)

Everything the site says is in one file: **`js/content.js`**. Open it in any text editor
(GitHub's own pencil button works), change the text between the quotes, and save.

The phone number, WhatsApp number, address and opening hours are **not filled in yet**.
Until they are, the page shows a line such as "Phone number to be added". Fill them in here:

```js
contact: {
  phone: '',        // e.g. '+91 98765 43210'  -> becomes a tap-to-call link
  whatsapp: '',     // e.g. '+91 98765 43210'  -> becomes a WhatsApp chat link
  email: '',        // optional; the row is hidden while this is empty
  address: '',      // use \n for a new line
  mapLink: '',      // optional Google Maps share link
  hours: ''         // e.g. 'Monday to Saturday, 9 am to 8 pm'
},
```

The same file holds the headline for each design (`hero.themes`), the six product descriptions
(`range.products`) and the safety rules (`safety.rules`). Keep each product's `id` as it is:
it links the text to its 3D model. The site states no prices, licences or certifications;
add only what is true for the shop.

## Keep one design

When a design has been chosen, the simplest way to make it the one visitors see first is to move
its block to the top of the list in `js/themes.js` (the first theme is the default).
The other nine can stay, or be deleted along with their section in `css/style.css`.

## Files

| File | What it is |
|---|---|
| `landing-1.html` | The first landing page |
| `css/landing.css`, `js/landing.js`, `js/landing-content.js`, `media/` | Styles, logic, wording and films for the landing page |
| `themes.html` | The ten earlier designs |
| `css/style.css` | Ten designs: base layout, then one section of styles per design |
| `js/content.js` | All text and contact details |
| `js/engine.js` | The small WebGL engine: meshes, lighting, sky, glow sprites and the fireworks |
| `js/models.js` | The six product models and a few shared shapes |
| `js/themes.js` | The ten designs: 3D scene, sky, camera, firework show and product-stage dressing |
| `js/app.js` | Page logic: design switcher, product tabs, turntable, tap to launch |
| `fonts/` | Bundled fonts and their licences |
| `previews/` | The pictures on this page, plus small thumbnails used by the design picker |

## How the 3D behaves

- Tap or click the picture at the top to launch a firework there. In The range, pick a product and drag sideways to turn it.
- The animation pauses when the tab is hidden and lowers its own resolution if a phone struggles.
- If the visitor has asked their device for reduced motion, each scene is drawn once as a still picture.
- If WebGL is not available, the page still works as an ordinary readable page without the 3D pictures.
- For screenshots: in the browser console, `APS.renderAt('temple-night', 4.3)` stops the animation and draws that
  design at that many seconds; `APS.renderAt('showroom', 3, { product: 'cake' })` also picks a product; `APS.resume()` restarts it.

## Fonts

All fonts are bundled as Latin subsets under the SIL Open Font License 1.1, which allows redistribution:
Anton, Archivo Black, Bitter, Cardo, Crimson Text, DM Sans, Fira Sans, Gelasio, Inter, Montserrat, Poppins,
and a subset of Lora (renamed "Courtyard Serif", as its reserved font name requires).
Details and licence texts are in [`fonts/LICENSES.md`](fonts/LICENSES.md).

## 30 landing-page designs

Open `designs.html` to compare 30 realistic landing-page designs. A direct link to one looks like `designs.html#design-07`. All pictures are computer-made.

