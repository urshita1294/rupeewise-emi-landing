# Rupeewise: EMI Planner Landing Page

A responsive fintech landing page with a live loan EMI calculator, built with **plain HTML, CSS and vanilla JavaScript** (no frameworks, no build step).

**Live demo:** _add link after deploying_ · **Case study:** [docs/case-study.md](docs/case-study.md)

> Rupeewise is a fictional product created for portfolio purposes.

## Features (planned)
- Hero section with a clear call to action
- EMI calculator: loan amount, interest rate and tenure with sliders and number inputs
- Results: monthly EMI, total interest, total payment
- SVG donut chart (principal vs interest) and a year-by-year repayment table
- Feature grid, "how it works" steps, FAQ accordion (`<details>`)
- Dark / light theme that remembers your choice
- Mobile-first, accessible (labels, keyboard use, contrast, reduced motion)
- SEO basics: meta tags, Open Graph, favicon

## Tech
HTML5 · CSS3 (Grid, Flexbox, custom properties) · JavaScript (ES6+)

## Run locally
Open `index.html` in a browser, or serve the folder:
```bash
python -m http.server 8000
# then visit http://localhost:8000
```

## Project structure
```
index.html
assets/
  css/styles.css
  js/app.js
  img/
docs/
  case-study.md
```

## Roadmap
- [ ] Page structure and design tokens
- [ ] EMI calculation + validation
- [ ] Donut chart and repayment table
- [ ] Dark mode, mobile menu, FAQ
- [ ] Accessibility and Lighthouse pass (target 95+)
- [ ] Deploy (GitHub Pages / Netlify) and add demo link

## License
MIT
