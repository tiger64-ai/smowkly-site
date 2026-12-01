# Smowkly — Premium Clothing Website (Firebase-backed)

A premium clothing brand website. Products added in the **Admin Studio** are saved to **Firebase Firestore** and shown live to every visitor — the admin never edits code or exports CSV. Every **Buy Now** button opens your official Amazon store in a new tab.

> The site still keeps the old **published Google Sheet (CSV)** and `products.json` routes as automatic fallbacks, so it never looks empty even before Firebase is set up.

---

## File structure

```
smowkly-website/
├── index.html                  Customer website (all pages/sections)
├── admin.html                  Admin Studio — product entry + CSV export
├── products.json               Fallback catalog (8 sample products)
├── favicon.svg                 Browser icon
├── robots.txt / sitemap.xml    SEO files (replace YOUR-DOMAIN.com)
└── assets/
    ├── css/styles.css          All styling, colors, animations
    ├── css/admin.css           Admin Studio styling
    ├── images/Smowkly_LOGO.jpeg Original brand logo
    └── js/
        ├── config.js           EDIT THIS: brand, links, contact, images, reviews
        ├── fallback-products.js Local backup catalog (file:// preview)
        ├── data.js             CSV fetch + parse + Google Drive link converter
        ├── app.js              Routing, cards, filters, search, modal
        └── admin.js            Admin form, live preview, saved list, CSV export
```

---

## Quick start

1. Open the folder in VS Code.
2. Double-click `index.html` — the site works immediately with 8 sample products.
3. Double-click `admin.html` to open the Admin Studio.
4. For a local server (recommended), run in this folder:
   ```
   npx serve .
   ```
   Then open the URL it prints and add `/admin.html` for the admin studio.

---

## Connect Firebase (one-time — enables direct live publishing)

This is what makes "admin saves a product → every customer sees it" work.

1. Go to <https://console.firebase.google.com> → **Add project** → give it a name → create it.
2. In the project, open **Build → Firestore Database** → **Create database** → start in **Production mode** → choose a region.
3. Open the **Rules** tab and paste these rules, then **Publish**:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /products/{productId} {
         allow read: if true;
         allow write: if true;
       }
     }
   }
   ```
   > `allow write: if true` lets your admin page publish. Anyone with the site URL could also write, so keep `admin.html` link private. For real protection later, add Firebase Authentication and change write rules to `allow write: if request.auth != null;`.
4. Go to **Project settings** (gear) → scroll to **Your apps** → click the **Web** icon `</>` → register an app → copy the `firebaseConfig` object.
5. Paste those values into `assets/js/config.js` under `firebase`:
   ```js
   firebase: {
     apiKey: '...',
     authDomain: '....firebaseapp.com',
     projectId: '...',
     storageBucket: '....appspot.com',
     messagingSenderId: '...',
     appId: '...'
   },
   ```
6. Open `index.html` and `admin.html`. The admin page shows **"Connected to Firebase"**. Add/edit/delete a product and refresh the website — it is live for everyone.

That's it. From then on the Admin Studio writes straight to the shared database.

---

## Admin Studio (add products without touching code)

Open `admin.html`. The form has three sections: basic information, product images, and full product details (fabric, fit, pattern, sizes, colors, highlights, wash care, manufacturer, net quantity and country of origin).

1. Fill the fields. The live preview on the right updates as you type.
2. Click **Save product**. With Firebase connected it is published to the website immediately for all visitors.
3. Use **Edit** / **Delete** in the **Saved products** list to change or remove products — deletes also remove them from the website.
4. **Backup JSON** / **Download full CSV** are now just optional backups.

**Important:** if Firebase is **not** configured, products stay in this browser's local storage only and are not visible to other visitors. The old workflow (export CSV → paste into Google Sheet) still works as a fallback. `admin.html` is set to `noindex` so search engines will not list it.

---

## A. Create the Google Sheet (product database)

1. Go to <https://sheets.google.com> → **Blank** spreadsheet.
2. Rename the first tab to `products`.
3. Put these exact headers in **row 1** (one cell per column):

```
id	name	gender	category	price	old_price	image1	image2	image3	image4	description	fabric	fit	pattern	sizes	colors	care	highlights	origin	manufacturer	net_quantity	badge	featured	in_stock	amazon_link
```

4. Add one product per row. Example row:

```
SM-M01	Mens Corduroy Drawstring Shorts - Sage Green	men	Shorts	595	4999	https://d1311wbk6unapo.cloudfront.net/NushopCatalogue/tr:f-webp,w-600,fo-auto/69d4ee33ff6d42b2001e39d4/cat_img/HPYQSN4EZ7-2026-04-14_N4_K6K4TPNIYO_2026_04_14.jpg					Soft corduroy shorts with an easy drawstring waist.	Cotton Corduroy	Regular	Solid	S,M,L,XL,XXL	Sage Green,Olive	Machine wash cold	"Soft corduroy,Drawstring waist,Everyday fit"	India	Smowkly	1 piece	Best Seller	yes	yes	
```

### Column rules

| Column | What to enter |
|---|---|
| `id` | Short unique code, e.g. `SM-M01` |
| `name` | Product name shown on the card |
| `gender` | `men` or `women` only |
| `category` | `T-shirt`, `Shirt`, `Jeans`, `Kurti`, `Dress`, `Trousers`, etc. Filters are built from this |
| `price` / `old_price` | Numbers only, no ₹ or commas. `old_price` higher than `price` creates the discount badge |
| `image1`–`image4` | Direct image URLs. `image1` is the main photo, `image2` appears on hover, all appear in the detail gallery |
| `description`, `fabric`, `care` | Plain text |
| `fit`, `pattern` | e.g. `Regular`, `Solid` — shown in the detail view |
| `sizes`, `colors`, `highlights` | Comma separated, e.g. `S,M,L,XL` / `Soft cotton,Breathable` |
| `origin`, `manufacturer`, `net_quantity` | e.g. `India`, `Smowkly`, `1 piece` |
| `badge` | `New`, `Best Seller`, or leave blank |
| `featured` | `yes` shows it in New Arrivals on the home page |
| `in_stock` | `yes` or `no` |
| `amazon_link` | Optional. Leave blank to use the single Amazon link in `config.js` |

---

## B. Publish the sheet as CSV

1. In Google Sheets: **File → Publish to web**.
2. In the *Link* tab choose the `products` sheet and **CSV** format.
3. Click **Publish**, confirm, and copy the generated URL. It looks like:
   `https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?gid=0&single=true&output=csv`
4. Open `assets/js/config.js` and paste it here:
   ```js
   sheetCsvUrl: 'PASTE_YOUR_PUBLISHED_CSV_URL_HERE',
   ```
5. Save and refresh the website. Done — the admin never touches the code again.

> Only the *published* sheet is read. Anyone with the link can read it, so do not put private data in it.

---

## C. Upload product images and get direct URLs

**Option 1 — Google Drive (easiest)**
1. Upload images to a Drive folder.
2. Right-click image → **Share** → **Anyone with the link** → **Viewer** → copy link.
3. Paste that normal `drive.google.com/file/d/.../view` link into `image1` etc.
4. The site converts it to a direct image link automatically (`data.js`).

**Option 2 — Imgbb / Cloudinary**
Upload and copy the *direct image URL* (ends in `.jpg`, `.png`, `.webp`). Paste into the sheet.

The demo images already in `products.json` and `config.js` are real Smowkly apparel photos taken from the existing store, so nothing sport-related is used. Replace them with your own product links when you set up the sheet.

Tips:
- Use portrait photos around 800×1000 px.
- Keep file names simple. Use the same style across the catalog.
- `image2` should be a second angle — it is used for the hover effect.

---

## D. Admin guide (non-technical)

**Recommended:** open `admin.html` and use the form. It builds the correct CSV row for you — no need to count columns by hand.

**Add a product:** fill the form → **Save product** → repeat for all products → **Download full CSV** → paste it into the Google Sheet starting at A1 → refresh the website.

**Edit a product:** click **Edit** on the saved list, change the fields, click **Update product**, then export the CSV again.

**Remove a product:** click **Delete** on the saved list, then export the CSV again. In the sheet you can also right-click a row → **Delete row**.

**Sold out:** set **In stock** to `no`. The card shows "Out of stock" and Buy Now is hidden.

**Different Amazon destination for one product:** fill that row's `amazon_link` in the admin form. Leave it blank to use the main store link from `config.js`.

**If the sheet breaks:** the site automatically shows the 8 sample products from `products.json`, so it never looks empty.

**Direct sheet editing is still supported:** change a cell and refresh. Price, photos, sizes, description — all update automatically.

---

## E. Deploy for free

`admin.html` deploys together with the site. After deployment, open `your-domain.com/admin.html` to manage products from any computer.

### Netlify (simplest)
1. Drag the entire `smowkly-website` folder onto <https://app.netlify.com/drop>.
2. Wait for the upload — your live URL appears instantly.
3. Rename the site in **Site settings → Change site name** if you want.
4. To update later: drag the folder onto the same site again, or connect GitHub and push changes.

### Vercel
1. Push the folder to a GitHub repository.
2. In <https://vercel.com>, choose **Add New → Project** → import that repo.
3. Framework: **Other / Static**. Build command: empty. Output directory: `.`.
4. Click **Deploy**.

### GitHub Pages
1. Push the folder to a repository.
2. Repo **Settings → Pages → Source: Deploy from a branch → main / root**.
3. Save. Your site is live at `username.github.io/repo-name/`.

---

## F. Connect a custom domain

**Netlify:** Site settings → **Domain management → Add custom domain** → enter your domain → add the shown DNS records at your registrar (usually a `CNAME` to your Netlify subdomain) → wait for DNS, then force HTTPS.

**Vercel:** Project → **Settings → Domains** → add domain → set the DNS records Vercel shows (A/CNAME) → verify.

**GitHub Pages:** Repo Settings → Pages → Custom domain → enter domain → add a `CNAME` record pointing to `username.github.io` → save.

After connecting, set `siteUrl` in `config.js` to your full domain (`https://yourdomain.com`) and replace `YOUR-DOMAIN.com` in `robots.txt` and `sitemap.xml`.

---

## G. Where to change things

| To change… | Edit |
|---|---|
| Original logo image | `assets/images/Smowkly_LOGO.jpeg` (path in `config.js` → `images.logo`) |
| Brand name, logo text, tagline, description | `assets/js/config.js` → `brand` |
| Amazon Buy Now destination | `assets/js/config.js` → `amazonStoreUrl` |
| Google Sheet URL | `assets/js/config.js` → `sheetCsvUrl` |
| Email, phone, WhatsApp, address, map, hours (already filled from the old Smowkly store) | `assets/js/config.js` → `contact` |
| Policy links (already pointing to smowkly.com) | `assets/js/config.js` → `policies` |
| Instagram / Facebook / YouTube / Pinterest | `assets/js/config.js` → `social` |
| Hero, category and about photos | `assets/js/config.js` → `images` |
| Customer reviews | `assets/js/config.js` → `testimonials` |
| Colors and fonts | `assets/css/styles.css` → `:root` at the top |
| Sample/fallback products | `products.json` **and** `assets/js/fallback-products.js` |
| Admin form fields and CSV column order | `admin.html` + `assets/js/admin.js` → `FIELDS` |

---

## H. Troubleshooting

- **Sample products still showing:** `sheetCsvUrl` is empty, or the published URL is wrong. Open the URL in a browser — it must show raw CSV text, not an HTML login page.
- **Images not loading:** use *Share → Anyone with the link*, or use a direct `.jpg/.png` URL.
- **Nothing changed after editing the sheet:** refresh with `Ctrl+F5`; publishing caches for a short time.
- **Buy Now must always open a new tab:** all buttons use `target="_blank" rel="noopener noreferrer"` and open the Amazon store from `config.js`.

No backend. No checkout. No pop-ups. Just a fast static site that stays updated from your sheet.
