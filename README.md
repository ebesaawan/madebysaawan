# Made by Saawan

Independent static portfolio. GitHub Pages can serve the files directly from the root of the default branch; no framework, build service or Framer runtime is required.

## Update content

- `content/work.json`: artwork titles and local image paths.
- `content/thoughts.json`: essay titles, dates, descriptions, cover images, and slugs.
- `content/<slug>.html`: article body.
- `assets/`: artwork, logo, CSS, and small interaction script.

Run `python3 build.py` after editing the content. Commit the generated pages along with the content. Preview with `python3 -m http.server 8000` from this folder.

GitHub Pages: Settings → Pages → Deploy from a branch → main → / (root). Do not change domain DNS until the test version has been reviewed.

The original gallery and essays are imported from the user's published Framer site. The original logo and images are local. The supplied OpenType files for Suisse Int'l Light, Regular, Medium and Self Modern Book are in assets/fonts/. Keep the appropriate web-hosting and public-repository license permissions in place. About is noninteractive, as on the source website, pending content. The gallery uses an accessible lightbox for viewing individual images.
