# Made by Saawan

Independent static portfolio hosted on GitHub Pages, with Pages CMS for content editing.

## Publishing content

1. Sign in to https://app.pagescms.org/ and open `ebesaawan/madebysaawan` on `main`.
2. Choose **Thoughts** or **Work**, edit an entry or create a new one, and save.
3. GitHub Actions regenerates and deploys the site. Check the repository Actions tab for progress.

Thoughts entries live in `content/thoughts/*.json` and Work entries in `content/work/*.json`. Each entry's filename is its URL slug. The article cover is optional, and article bodies use HTML via the rich-text editor. Choose **Gallery Order** to reorder the artwork by dragging the referenced projects and saving. New or unlisted projects appear first (alphabetically among themselves); add them to Gallery Order to choose their exact position. Removing a reference does not delete a project. Deleted or renamed project references are ignored by the build. The original content files outside these collection folders are retained as a migration backup; the build no longer reads them. Do not edit those backup files.

## Development

Run `python3 build.py` to regenerate a clean `dist/` containing only public HTML and assets. Preview it with `python3 -m http.server 8000 --directory dist`.

For automatic deployment, set repository Settings → Pages → Source to **GitHub Actions**. The workflow is `.github/workflows/pages.yml`. The initial static pages at the repository root are retained as a fallback until the Pages source is switched.

The original logo and images are local. The supplied OpenType files for Suisse Int'l Light, Regular, Medium and Self Modern Book are in assets/fonts/. Keep the appropriate web-hosting and public-repository license permissions in place. About is noninteractive pending content. The gallery uses an accessible lightbox.
