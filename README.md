# SimpleQR — by Jaiho TechServe

A browser-based QR code designer and scanner. Built with plain HTML, CSS and JavaScript. It does not require a backend, database, Node.js runtime or paid QR-generation API.

## Features

- Generate QR codes for websites, plain text, Wi-Fi networks, email, phone numbers and vCard contacts.
- Six starter templates: Classic, Fresh, Midnight, Warm, Ocean and Mono.
- Dot styles: Square, Rounded, Dots, Classy and Soft.
- Custom foreground and background colors, including a linear gradient for QR modules.
- Corner/finder-pattern styles.
- Optional center logo upload (PNG, JPG or WebP; up to 350 KB).
- Five layout frames: None, Outline, Scan Me, Bold Card and Ticket.
- Editable headline and supporting text, with text placement options.
- Download a composed design as PNG or SVG.
- Scan QR codes using a camera or an uploaded image.
- Save and restore up to eight recent designs in the current browser using localStorage.
- Responsive layout for desktop and mobile.

## Run locally

1. Unzip the project.
2. Open `index.html` in a modern browser.
3. Keep an internet connection available so the QR and scanner libraries can load from their CDNs.

For camera scanning, browsers generally require a secure context. Use `https://` after deployment or run a local static server on `localhost`. The image-upload scanner can work without camera permissions.

### Optional local server

You do not need Node.js. With Python installed, from the project folder run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Free static deployment

This project can be hosted as a static site on GitHub Pages, Cloudflare Pages or Netlify. Upload the complete `simpleqr` folder contents; no build command or server function is required.

### GitHub Pages

1. Create a GitHub repository, for example `simpleqr`.
2. Upload `index.html`, `css/`, `js/`, `assets/` and this README to the repository root.
3. In repository **Settings → Pages**, choose **Deploy from a branch** and select the default branch and `/ (root)`.
4. Save. GitHub Pages will publish the static site at the URL it provides.

For a custom domain such as `qr.yourdomain.com`, configure the domain in GitHub Pages and add the DNS records requested by GitHub.

## Project structure

```text
simpleqr/
├── index.html
├── README.md
├── assets/
│   └── favicon.svg
├── css/
│   └── style.css
└── js/
    └── app.js
```

## Libraries and licenses

The application uses these browser libraries from public CDNs:

- [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) — MIT License; QR generation and styling.
- [html5-qrcode](https://github.com/mebjas/html5-qrcode) — Apache-2.0 License; camera and image scanning.

The app itself is plain HTML, CSS and JavaScript. The third-party libraries are loaded from their pinned CDN versions in `index.html`; an internet connection is needed to load those scripts. If you need a fully offline package later, the corresponding licensed library files can be placed locally in the project and the script URLs changed.

## Privacy and current limitations

- QR content and logo files are processed in the browser. The application does not send them to a SimpleQR backend.
- Saved designs are stored in the browser's localStorage on that device. They are not synced to a cloud account and may be removed when browser data is cleared.
- This version creates **static QR codes**. The destination is encoded directly in the code. Changing the destination later requires creating and reprinting a new QR code.
- SimpleQR does not yet identify or centrally record who created a QR code. That future capability requires creator accounts and a backend or hosted database. Browser-local history is not a substitute for centralized creator tracking.
- Adding a logo, unusual shapes, low contrast or long content can reduce scan reliability. High error correction is selected automatically when a logo is added. Always test the exported file with multiple phones before printing or publishing.

## Brand

**SimpleQR**  
*QR codes, made simple.*  
A product of **Jaiho TechServe**.
