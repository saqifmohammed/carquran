# CarQuran local website

Single-screen product showcase with the supplied quiet night car image and an interactive Qur'an player. Desktop and phones use their respective supplied car images; both show the same landscape player layout fitted to the dashboard display.

## Run locally

From this directory:

```powershell
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:4173/>.

The player has 114 surahs, 11 reciters, search, playback controls, and dark/light appearance with nine accent colors. White is the default dark accent; the matching light accent is charcoal. The website uses the current CarQuran logo and surah artwork. Audio streams from MP3Quran; no recitation files are bundled. See the parent project's `CONTENT_SOURCE.md` for source details.

The Google Play and App Store badges are display-only until store releases exist. Privacy Policy, Terms & Conditions, Instagram, and YouTube are intentionally unlinked until the actual URLs are provided.

## GitHub Pages

The workflow in `.github/workflows/pages.yml` publishes the static `dist/` folder on pushes to `main`. In the repository's **Settings → Pages**, select **GitHub Actions** as the source. The local debug APK and earlier car image are excluded from the repository.

Bundled font and icon license notices are in `licenses/`.
