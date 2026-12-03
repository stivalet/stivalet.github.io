# stivalet.github.io

Personal site of Bertrand Stivalet, CISO at MKS PAMP (Geneva). Served by GitHub Pages: https://stivalet.github.io/

- Plain HTML/CSS/JS: no build step, no framework, no dependencies.
- No cookies, no analytics, no third-party requests; fonts are self-hosted (SIL OFL, see `assets/fonts/`).
- Strict Content-Security-Policy (`script-src 'self'`, no inline styles or scripts).

To update content, edit `index.html`. To preview locally:

```bash
python3 -m http.server 8000
```

then open http://localhost:8000.
