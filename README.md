# APS Fireworks

A one-page 3D website for APS Fireworks, in **ten designs** to choose from.
It is a plain static site: no build step, no libraries, nothing to install.

![All ten designs](previews/all-themes.jpg)

## Compare the ten designs

Open the site and use the bar at the bottom of the screen: the arrows step through the designs,
and tapping the name opens a picker with all ten. On a keyboard the left and right arrow keys do the same.
Each design has its own address, so a link can be sent to someone else, for example `index.html#temple-night`.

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

To look at it on your own computer instead, just open `index.html` in a browser.

## Change the text and contact details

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
| `index.html` | The page |
| `css/style.css` | Base layout, then one section of styles per design |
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
