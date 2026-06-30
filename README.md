# Forge Coaching

A marketing website for Forge Coaching — custom strength, weight loss, and endurance coaching programs delivered in-person, online, or hybrid.

Built as a static, framework-free site: plain HTML, CSS, and vanilla JavaScript.

## Live Demo

https://pushpiyush.github.io/forge-coaching/

## Pages

| Page | Description |
|---|---|
| `index.html` | Landing page with hero section, value proposition, and key stats |
| `program.html` | Details on the coaching programs offered |
| `transformations.html` | Client transformation showcase |
| `contact.html` | Booking / contact page |

## Project structure

```
forge-coaching/
├── css/                 # Stylesheets
├── images/              # Site images
├── js/                  # Vanilla JS (nav toggle, hero particle effect, etc.)
├── index.html
├── program.html
├── transformations.html
└── contact.html
```

## Getting started

No build step or dependencies are required — it's plain HTML/CSS/JS.

1. Clone the repo:
   ```bash
   git clone https://github.com/pushpiyush/forge-coaching.git
   cd forge-coaching
   ```
2. Open `index.html` directly in your browser, or serve the folder locally for the best experience (so relative paths and fonts load correctly):
   ```bash
   npx serve .
   # or
   python3 -m http.server 8000
   ```
3. Visit `http://localhost:8000` (or the port shown).

## Tech notes

- Fonts: [Anton](https://fonts.google.com/specimen/Anton) and [Manrope](https://fonts.google.com/specimen/Manrope), loaded via Google Fonts.
- The hero section uses a `<canvas>`-based particle effect with a static fallback for accessibility/no-JS environments.
- No frameworks, bundlers, or package manager are used — edit the HTML/CSS/JS files directly.

## Deployment

Since this is a static site, it can be deployed to any static host (GitHub Pages, Netlify, Vercel, S3, etc.) by uploading the repository contents as-is.

## Contributing

This is currently a personal/business project. Feel free to open an issue or pull request if you spot a bug or have a suggestion.

## License

No license has been specified for this repository. All rights reserved unless stated otherwise.
