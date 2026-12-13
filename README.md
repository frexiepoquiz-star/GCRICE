# Rice Store Catalog Website

A mobile-friendly product catalog for a rice store (bigasan). Customers scan a QR code, browse rice products, search, filter, sort, and view details. No login, no backend, no payments.

Built with React + Vite (JavaScript) and plain CSS.

---

## 1. One-time setup (install Node.js)

1. Go to https://nodejs.org and download the **LTS** version. Install it with the default options.
2. Open a terminal:
   - **Windows:** press the Windows key, type `Command Prompt`, press Enter.
   - **Mac:** open the `Terminal` app.
3. Check it worked by typing `node -v` and pressing Enter. You should see a version number.

## 2. Run the website on your computer

In the terminal, go into this project folder. If the folder is on your Desktop:

```
cd Desktop/rice-catalog
```

Then run (the first command only needs to be done once):

```
npm install
npm run dev
```

The terminal shows a link like `http://localhost:5173/`. Open it in your browser. Press `Ctrl + C` in the terminal to stop the site.

**Test on your phone (optional):** run `npm run dev -- --host`, then open the "Network" address it shows on your phone (phone and computer must be on the same Wi-Fi).

## 3. What to check before going online

- Search "A" shows Sample Rice A. Search "zzz" shows the empty message.
- Category buttons filter the products. Sorting changes the order.
- Tapping a product opens the details window. Esc or Close closes it.
- Resize the browser narrow to see the phone layout and the menu button.

## 4. Project structure

```
rice-catalog/
  index.html              page title and SEO description
  package.json            project settings
  vite.config.js
  public/
    favicon.svg           small browser tab icon (replace anytime)
    images/               PUT YOUR RICE PHOTOS HERE
      placeholder.svg     temporary "photo to be added" image
  src/
    data/
      products.js         EDIT: all products and prices
      siteInfo.js         EDIT: store name, about text, contact info
    components/           page sections (Header, Hero, Catalog, ...)
    index.css             colors and styling
    App.jsx, main.jsx     put the sections together
```

## 5. Replace the sample products

Open `src/data/products.js`. The 3 entries marked `isSample: true` are **fake samples**. Replace them with your aunt's real products. One product looks like this:

```js
{
  id: 'jasmine-1',            // unique, never repeat
  name: 'Jasmine Rice',
  description: 'Soft and fragrant.',
  category: 'Premium Rice',   // or null if you're not sure
  image: 'images/jasmine.jpg',
  pricePerKg: 60,             // or null -> shows "Price to be updated"
  pricePerSack: 1450,         // or null -> hidden
  sackWeightKg: 25,           // or null -> hidden
  availability: 'available',  // 'available', 'limited', 'out', or null
}
```

- Separate products with a comma. Copy a whole `{ ... },` block to add one.
- Delete a block to remove a product.
- Only enter prices you've confirmed. Use `null` (no quotes) for unknown values.
- Category buttons appear automatically from the categories you use. Products with `category: null` only appear under "All".
- Remove `isSample: true` from real products (or the "Sample" badge will show).

## 6. Replace photos

1. Take clear, well-lit photos (square or 4:3 landscape works best). Keep each file under about 300 KB so it loads fast on mobile data (free tools like squoosh.app can shrink them).
2. Copy the files into `public/images/` and use simple names like `jasmine.jpg` (no spaces).
3. In `products.js`, set `image: 'images/jasmine.jpg'`.
4. Use `image: null` to show the temporary placeholder.

## 7. Store information

Open `src/data/siteInfo.js`. Replace the store name, hero text and About text. Fill in address, phone, Facebook/Messenger links and hours. Anything left as `''` stays hidden. Also update the title in `index.html` (`<title>` and the description lines) to the real store name.

## 8. Deploy online (free, beginner-friendly: Netlify)

1. In the terminal run: `npm run build`. This creates a folder named `dist`.
2. Create a free account at https://www.netlify.com.
3. In Netlify, open **Sites** and drag the whole `dist` folder onto the "drag and drop" area.
4. Netlify gives you a public address (like `something.netlify.app`). Open it on your phone to confirm it works.
5. Optional: in **Site configuration** you can change the site name to something readable. Do this BEFORE making the QR code, because changing it later changes the URL.

**Updating later:** edit your files, run `npm run build` again, then in Netlify open your site's **Deploys** tab and drag the new `dist` folder in. The URL stays the same, so the QR code keeps working.

(Alternatives: Vercel or Cloudflare Pages, both with free tiers.)

## 9. Make the QR code

1. Copy the final public website address from Netlify. It must start with `https://`. Never use `localhost` or the `localhost` link from step 2. Those only work on your own computer.
2. Use a free **static** QR code generator (for example Canva's QR tool or goqr.me). Paste the address and download the image as PNG (or SVG for printing).
3. Test it: scan the printed or on-screen QR with at least two phones before printing in bulk.
4. Print it large enough, with a clear margin and dark-on-light colors.

Static QR codes contain the address itself, so they never expire and don't depend on the generator. Avoid "dynamic" QR services that need a paid subscription to keep working.
