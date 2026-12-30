# PopperzIn: project guide

Read this first. It tells a new chat, an AI coding tool or a developer in VS Code everything needed to go on with this project.

## The project in short

PopperzIn is a firecracker shop in India. This repository holds its website, its admin dashboard, its small server and its Android app.

| What | Where |
|---|---|
| Live website | https://popperzin.vercel.app |
| Admin dashboard | https://popperzin.vercel.app/admin |
| Code | https://github.com/adhil-bit/aps-firwork (public), branch `main` |
| Hosting | Vercel project `popperzin`; every push to `main` deploys by itself |
| Database | Cloudflare D1, database `popperzin`, reached over Cloudflare's API |
| Copy without a server, and the 26 earlier designs | GitHub Pages, branch `gh-pages`: https://adhil-bit.github.io/aps-firwork/client.html |

## Rules that must not be broken

1. **Enquiry only.** Online sale of firecrackers is not allowed in India. No cart, checkout, payment, order button or public price, and no words such as "buy now" or "order online". Visitors make a list and send it to the shop on WhatsApp; they collect at the shop.
2. **Prices in the dashboard are private.** `api/_lib/catalogue.js` `open()` removes them. Keep it that way.
3. **No secrets in this repository; it is public.** Tokens, the setup code, passwords and the Android signing key stay out.
4. **Do not invent facts** about the shop: address, phone, licence, reviews, years. Unknown details show as "To be added".
5. No garland crackers (ladi) in the range, and nothing about how crackers are made.
6. Sample photos come from Wikimedia Commons. Their credits on the page must stay for as long as the photos are used.
7. Text typed by strangers (enquiries) is shown with `textContent`, never as HTML.

## Taste and wording the owner asked for

- **White theme by default**, with a sun and moon icon button for the dark theme. The choice is kept on the device (`popperzin-theme`) and shared by the website and the dashboard.
- **Logo:** the owner's own (30 December 2026): POPPERZ in wide modern letters, IN on a green cart with coloured sparks, a yellow stroke, and "FIREWORK & CELEBRATIONS". In the pages it is the `#logo` symbol: letters as shapes from the owner's PDF, cart picture `site/media/brand/cart.webp`. Letters are dark on white and white on dark; never redraw it. In sentences the name is written PopperzIn.
- **Languages** (30 December 2026): English by default, Malayalam with the EN / മ button in the header (`popperzin-lang` on the device). Page texts: the list `ML` in `index.html`, keyed by the English text; when an English text changes, change its key too. Shop texts: optional fields `nameMl`, `descMl`, `helpMl` beside the English ones, filled in the dashboard; when empty the English shows. The main name stays English, so enquiries, search and the WhatsApp message are in one language. The dashboard itself is in English.
- **Sending:** no phone number box. "Send on WhatsApp" opens `wa.me/<shop WhatsApp number>` with the list written, and a copy is saved for the dashboard. Without a WhatsApp number in Shop, nothing can be sent.
- **Fonts:** Poppins for everything, headings in SemiBold. The wide letters belong to the logo only; the owner did not like them for headings (30 December 2026).
- **Colours:** green `#17803a` on white, `#55cc72` on dark `#0a0f0c`, soft yellow `#fbf6cf` for the enquiry part. All set as variables at the top of `index.html` and `admin.css`.
- **Shop listing** (30 December 2026, "like Flipkart, Amazon, Meesho"): round category pictures, then one box for each category with 4 small square pictures and a More button. More opens the full category as its own screen, address `#c/<category id>` (`~combos` for combos, `~other` for products without a category), closed by the phone's back button. A tap on a picture shows the details, + adds to the enquiry list. No prices there.
- The owner sets the order in the dashboard: Products, Website order (categories, products inside each, combos). It is the order of the arrays in the product list document.
- While there are no enquiries at all, the dashboard shows **sample numbers**, marked as such, made in the browser (`makeSample` in `admin.js`). They are never written to the database.
- Realistic 3D motion; the opening film stays **under 10 seconds** and must never lag.
- Dashboard look (30 December 2026, after a picture from the owner): floating rounded bars. On top the logo, the most used pages and the tools (add product, sun and moon switch, search, bell, shop); at the left a **rail of icons**, the active one in a filled circle; on phones the rail is a bar at the bottom. Then number cards, a line chart and a ring chart.
- The dashboard numbers are real enquiries. Money there is an **estimate from the private shop prices**, never called sales, revenue or orders. Chart colours `--c1` to `--c7` were checked for colour-blind readers; keep their order.
- The owner works on a phone. Check every change at 390 and 360 px wide, with no sideways scroll. Plain, short English.

## Folders

```
site/                 what visitors get (Vercel serves this folder)
  index.html          the whole website: markup, styles and script in one file
  admin.html/.css/.js the dashboard (no inline script allowed: strict CSP)
  data/catalogue.json starting products, used until the dashboard saves for the first time
  media/brand/        the cart from the logo
  media/thumb/        small square versions of the sample pictures, for the listing
  media/film/         9-second film: p = phone, l = wide, -lite = slow phones; first/end pictures
  sw.js, manifest.webmanifest   web app (installable, opens offline)
  download/popperzin.apk        signed Android app
api/                  Vercel functions, Node 22, no npm packages
  catalogue.js        GET, public product list without prices
  enquiry.js          POST, a visitor's list
  image/[id].js       GET, an uploaded photo
  admin/[action].js   everything behind the dashboard
  _lib/               db (Cloudflare D1), auth, http helpers, catalogue rules
android/              Android app source (one WebView activity), build.sh, README
tools/test/           local server, fake Cloudflare and 65 server checks
tools/film3d/         C ray marcher that rendered the 3D film
tools/sample-catalogue.json   the sample products, variants, modifiers and combos put into the live dashboard on 29 December 2026
vercel.json           output folder, /admin address, security headers
everything else       earlier designs (client.html lists them); not sent to Vercel
```

There is **no build step** and no framework: edit a file, push, done.

## Settings in Vercel (Settings, Environment Variables)

| Name | What |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | the account's 32 letters and digits, from the Cloudflare dashboard address |
| `CLOUDFLARE_API_TOKEN` | secret; a token with the permission Account, D1, Edit |
| `ADMIN_SETUP_CODE` | secret; 8 or more characters, used once to make the owner's login |

After changing one, press **Redeploy**. The server makes the database and its tables by itself on first use.

## Data

The product list is one JSON document in table `pz_doc`:

```
{ rev, shop{phone,whatsapp,address,hours}, categories[{id,name}],
  modifiers[{id,name,help,min,max,options[{id,name,price}]}],
  items[{id,name,category,desc,image,status,scene,price,variants[{id,name,price,status}],modifiers[id]}],
  combos[{id,name,desc,image,status,price,lines[{item,variant,qty}]}] }
```

Every `name`, `desc` and `help` may have `nameMl`, `descMl`, `helpMl` beside it (Malayalam, left out when empty).

- `status`: `active`, `soldout` or `hidden`. `price`: whole rupees or null, private. `scene` 0 to 4 links a product to its part of the 3D film.
- `image`: `sample:<id>`, `api/image/<id>` or empty.
- Saving sends the `rev` that was loaded; if someone saved in between, the server answers 409.
- Other tables: `pz_enquiry`, `pz_image` (photos as base64, 600 KB at most), `pz_admin` (one owner), `pz_session`, `pz_hit` (limits on tries).

## API

| Call | Who | What |
|---|---|---|
| `GET /api/catalogue` | everyone | products, combos, modifiers, shop details |
| `POST /api/enquiry` `{name,message,phone?,lines[{kind,id,variant,options["modifier:option"],qty}]}` | everyone | saves an enquiry; 8 an hour for one address |
| `GET /api/image/<id>` | everyone | photo |
| `/api/admin/session, setup, login, logout, password, catalogue, enquiries, stats, image` | owner | needs the header `X-Admin: 1`, and the sign-in cookie except for session, setup and login |

Sign-in: scrypt password, HttpOnly SameSite=Strict cookie for 7 days, limits on wrong tries.

## Work on it in VS Code

```
git clone https://github.com/adhil-bit/aps-firwork
cd aps-firwork
tools/test/run.sh          # runs the 65 server checks
tools/test/run.sh serve    # website and dashboard at http://127.0.0.1:8200 (setup code: test-code-123)
```

Needs Node 22, Python 3 and bash. Nothing to install. Local data is thrown away when it stops.

**Publish:** `git push origin main` (Vercel). For the GitHub Pages copy too: `git push origin main main:gh-pages`.

When a file under `site/media`, `site/fonts` or `site/icons` is replaced, give it a new name or raise `V` in `site/sw.js`, or people keep the old one.

## Android app

It opens the live website and carries the pictures, fonts and film inside, so they start at once. Website changes appear without a new app.
To make a new version: raise `versionCode` in `android/AndroidManifest.xml`, push to the branch `apk-source`, wait for GitHub Actions, take the unsigned file from the branch `apk-build`, sign it with the shop's key (`popperzin-signing-key.zip`, held by the owner) and save it as `site/download/popperzin.apk`. Details: `android/README.md`.

## Not done yet

- [x] The three settings are in Vercel (29 December 2026)
- [x] Make the owner's login at `/admin`
- [ ] Try the real database: add a product with a photo, send a test enquiry (saving products already works on the real one)
- [ ] **WhatsApp number** (dashboard, Shop): enquiries cannot be sent until it is there. Also phone, address and opening hours
- [ ] Have a Malayalam speaker read the Malayalam texts once
- [ ] Replace the sample products, prices, variants, modifiers and combos with the shop's own (the site says they are samples while sample photos are in use)
- [ ] Try the website and the Android app on real phones
- [ ] Vercel's free Hobby plan is meant for personal, non-commercial use; check whether the shop needs the Pro plan
- [ ] Own domain name, if wanted

## Message to start a new chat with

> Read AGENTS.md in https://github.com/adhil-bit/aps-firwork and follow its rules. Then help me with: ...
