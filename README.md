# The String Studio website

    npm install
    npm run dev       # http://localhost:5173
    npm run build     # static site in dist/, ready for any host

- **Contact details:** top of `src/data.js`. WhatsApp, phone, location, email and social links. Only the social links listed there show in the footer.
- **Words and photos:** `index.html` for section copy, `src/data.js` for the wall, commissions and gallery.
- **Adding photos:** put the file in `../Assets`, add the first 8 characters of its name to `tools/photos.json`, run `python3 tools/prepare_images.py` (needs pillow and numpy), then list it in `src/data.js`.
- **3D scene:** `tools/board_scene.py` renders the board sequence in Blender; frames live in `public/frames`.
- **Reduced motion:** visitors who ask their device for less motion get a still version. Preview it with `?still`.

Built with Vite, GSAP and Lenis. The lettering preview uses the Chango typeface (SIL Open Font License).

## Publishing

Every push to `main` builds the site and publishes it to https://odora0.github.io/the-string-studio/ (see `.github/workflows/deploy.yml`). If the address changes, update the share tags at the top of `index.html`.
