# Changelog

All notable changes to the Lumière Restaurant Template are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [Unreleased]

### Changed
- The code and texts are now under the MIT License alone. The sample pictures and the fonts are not part of it

## [2.1.0] - 2026-12-24

### Added
- The top bar stays on the screen, with a booking button always in reach
- A flame in the bar marks the part being read
- Full-screen menu on phones, with pictures, opening status and phone number

## [2.0.0] - 2026-12-24

### Changed
- New design built on candlelight and the hours of one evening
- One source for all texts, prices and hours in `content/`, written to plain pages by `tools/build.mjs`
- Pictures as WebP in several sizes, fonts served from the site

### Added
- French and Arabic pages, with a right-to-left layout for Arabic
- Booking through WhatsApp or a form service, limited to opening hours
- Open or closed status, vegetarian filter, allergens, printed menu
- Tests

### Removed
- Awards, reviews and quotes that named real guides and organisations
- The success message of a form that sent nothing
- Newsletter form without a service behind it

## [1.0.0] - 2026-06-15

### Added

- Initial release of Lumière Premium Restaurant Website Template
- Fullscreen cinematic hero section with parallax and dual CTAs
- About section with restaurant story and philosophy cards
- Signature dishes section with 4 premium dish cards
- Full menu preview with tabbed categories (Starters, Mains, Desserts, Drinks)
- Chef showcase section with portrait, quote, and awards
- Masonry gallery with lightbox (keyboard navigation support)
- Reservation form with client-side validation
- Testimonials section with 3 review cards
- Awards & recognition section
- Location section with Google Maps embed
- Newsletter subscription form
- Comprehensive footer with social links
- Mobile-first responsive design (12-column grid)
- CSS custom properties design token system
- Modular JavaScript architecture (ES6 modules)
- Scroll reveal animations with reduced motion support
- SEO optimization (meta tags, Open Graph, JSON-LD schema)
- Accessibility features (skip link, ARIA, semantic HTML)
- Lazy loading for below-fold images
- Centralized configuration file (`js/config.js`)
- 15 premium food and restaurant images
- SVG favicon
- Commercial documentation package
- MIT + Commercial LICENSE

### Technical

- HTML5 semantic markup
- CSS3 with `@import` modular architecture
- Vanilla JavaScript (no frameworks or dependencies)
- Google Fonts: Playfair Display + Inter
- Color palette: Primary #111111, Secondary #C8A45D, Background #F8F5F0

---

[1.0.0]: https://github.com/dgitalcode/restaurant-template/releases/tag/v1.0.0
