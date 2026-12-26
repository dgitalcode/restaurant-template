# Lumière, a restaurant website in three languages

A one-page website for a restaurant, in English, French and Arabic. Plain HTML, CSS and JavaScript: no framework, no packages, nothing to install on the server.

**[See the live demo](https://dgitalcode-restaurant.netlify.app/)**, also in [French](https://dgitalcode-restaurant.netlify.app/fr/) and [Arabic](https://dgitalcode-restaurant.netlify.app/ar/).

![The first screen: a candlelit table under the words Dinner by candlelight](docs/home.webp)

| The evening, hour by hour | The menu | Arabic, right to left |
|---|---|---|
| ![](docs/evening.webp) | ![](docs/menu.webp) | ![](docs/arabic.webp) |

## What it does

- **Booking.** The form offers only the days and times when the restaurant is open. It sends the request to WhatsApp, or to any form service that accepts a POST.
- **Menu.** Prices, allergens, a vegetarian filter, and a button that prints the menu on one A4 page.
- **A bar that stays.** The booking button is always in reach, and a small flame marks the part being read. On phones the menu fills the screen, with pictures.
- **Open now.** The page tells visitors if the restaurant is open, using its own time zone.
- **Three languages.** Each has its own address for search engines. Arabic is laid out right to left.
- **Light.** The first visit loads less than half a megabyte on a phone. Fonts are on your own server, and the map loads only when a visitor asks for it.
- **Accessible.** Works with the keyboard, respects reduced motion, and passes the automatic axe checks at 320 and 1300 pixels.

## Make it yours

You need [Node.js](https://nodejs.org) 20 or later on your computer, only to write the pages.

1. Edit the files in `content/`:
   - `restaurant.json`: name, address, phone, opening hours, WhatsApp number
   - `menu.json`: dishes, prices and allergens
   - `en.json`, `fr.json`, `ar.json`: all other texts
2. Put your own pictures in `images/`. See [docs/CUSTOMIZATION.md](docs/CUSTOMIZATION.md).
3. Run `node tools/build.mjs`, then `node --test`.
4. Upload everything to your host.

To look at it on your computer: `python -m http.server 8080`, then open http://localhost:8080.

## Before you put it online

- Set `"demo": false`. Until then search engines are told to stay away, and the form says that nothing was sent.
- Set `whatsapp` or `formEndpoint` and send yourself a test booking.
- Replace the pictures. They show an invented restaurant.
- Add the legal pages that your country asks for.

## Limits

The form sends a request. It does not check which tables are free. Fonts are under the SIL Open Font License (see `fonts/`). The code and texts are under the [MIT License](LICENSE). The pictures are samples for the demo and are not part of it: replace them with your own.

Made by [D-GITALCODE](https://www.dgitalcode.com).
