# The String Studio website

    npm install
    npm run dev       # http://localhost:5173
    npm run build     # static site in dist/, ready for any host

- **Contact details:** top of `src/data.js`. WhatsApp, phone, location, email and social links. Only the social links listed there show in the footer.
- **Words and photos:** `index.html` for section copy, `src/data.js` for the wall, commissions and gallery.
- **Adding photos:** put the file in `../Assets`, add the first 8 characters of its name to `tools/photos.json`, run `python3 tools/prepare_images.py` (needs pillow and numpy), then list it in `src/data.js`.
- **3D scene:** `src/board.js` draws the board live with three.js as the visitor scrolls. `public/img/board.webp` is the still picture shown on devices without 3D. `tools/board_scene.py` is the earlier Blender version, also used for the nail and needle pictures.
- **Reduced motion:** visitors who ask their device for less motion get a still version. Preview it with `?still`.

Built with Vite, GSAP, Lenis and three.js. Headings and the lettering preview both use Chango, so the site speaks in the same letters the studio strings; reading text is Familjen Grotesk. Both are under the SIL Open Font License.

## Publishing

The site is on Cloudflare Pages at https://thestringstudio.pages.dev/ (project `thestringstudio`).

- From this computer: `npm run deploy`.
- Automatically on every push to `main`, once the repo has the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.

If the address changes, update the share tags at the top of `index.html`.
