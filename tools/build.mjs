// Writes the three pages from the files in content/. Usage: node tools/build.mjs
// No packages needed. The pages it writes are plain HTML and can be hosted anywhere.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => JSON.parse(readFileSync(join(root, 'content', `${name}.json`), 'utf8'));

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SCHEMA_DAYS = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };
/** Sizes of the pictures in images/. Portrait ones have their own list. */
const PHOTOS = { terrace: { widths: [480, 700], ratio: [700, 1024] } };
const DEFAULT_PHOTO = { widths: [480, 960, 1536], ratio: [1536, 1024] };

const esc = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, key) => values[key] ?? all);
const ltr = (value) => `<bdi dir="ltr">${esc(value)}</bdi>`;

function photo(base, name, alt, sizes, attributes = 'loading="lazy"') {
  const { widths, ratio } = PHOTOS[name] ?? DEFAULT_PHOTO;
  const largest = widths.at(-1);
  const set = widths.map((w) => `${base}images/${name}-${w}.webp ${w}w`).join(', ');
  return `<img src="${base}images/${name}-${largest}.webp" srcset="${set}" sizes="${sizes}" width="${ratio[0]}" height="${ratio[1]}" alt="${esc(alt)}" decoding="async" ${attributes}>`;
}

/** Groups neighbouring days that share the same hours. */
export function hourRows(hours) {
  const rows = [];
  for (const day of DAYS) {
    const last = rows.at(-1);
    if (last && JSON.stringify(last.hours) === JSON.stringify(hours[day])) last.to = day;
    else rows.push({ from: day, to: day, hours: hours[day] });
  }
  return rows;
}

const minutes = (time) => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
const clock = (total) => `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

/** Times that can be booked on a day, from the opening hours. */
export function slots(range, step, before) {
  if (!range) return [];
  const list = [];
  for (let t = minutes(range[0]); t <= minutes(range[1]) - before; t += step) list.push(clock(t));
  return list;
}

function structuredData(r, t) {
  return {
    '@context': 'https://schema.org', '@type': 'Restaurant', name: r.name, description: t.description,
    url: r.url, image: `${r.url}/images/share.jpg`, telephone: r.phone, email: r.email, acceptsReservations: true,
    address: { '@type': 'PostalAddress', streetAddress: r.address.street, postalCode: r.address.postalCode, addressLocality: r.address.city, addressCountry: r.address.country },
    openingHoursSpecification: hourRows(r.hours).filter((row) => row.hours).map((row) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: DAYS.slice(DAYS.indexOf(row.from), DAYS.indexOf(row.to) + 1).map((d) => SCHEMA_DAYS[d]),
      opens: row.hours[0], closes: row.hours[1] === '24:00' ? '00:00' : row.hours[1],
    })),
  };
}

export function page(r, menu, languages, code) {
  const t = languages[code];
  const base = code === 'en' ? '' : '../';
  const path = (c) => (c === 'en' ? '' : `${c}/`);
  const phoneHref = `tel:${r.phone.replace(/[^\d+]/g, '')}`;
  const phone = `<a href="${phoneHref}">${ltr(r.phone)}</a>`;
  const price = new Intl.NumberFormat(t.locale, { style: 'currency', currency: r.currency, maximumFractionDigits: 0 });
  const nav = Object.entries(t.nav).map(([id, label]) => `<a href="#${id}">${esc(label)}</a>`).join('');
  const doors = Object.entries({ evening: 'terrace', menu: 'duck', book: 'room', find: 'bar' }).map(([id, picture]) =>
    `<a href="#${id}"><img src="${base}images/${picture}-480.webp" alt="" loading="lazy" decoding="async"><span>${esc(t.nav[id])}</span></a>`).join('');
  const switcher = Object.values(languages).map((l) =>
    `<a href="${base}${path(l.code) || './'}" lang="${l.code}" hreflang="${l.code}"${l.code === code ? ' aria-current="true"' : ''} aria-label="${esc(l.short)}, ${esc(l.label)}">${esc(l.short)}</a>`).join('');
  const json = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
  const allSlots = [...new Set(DAYS.flatMap((d) => slots(r.hours[d], r.bookingStep, r.lastBookingBeforeClose)))].sort();

  const steps = t.evening.steps.map((s, i) => `
      <li class="step step-${i + 1}">
        <div class="step-text">
          <time datetime="${s.time}" dir="ltr">${s.time}</time>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.text)}</p>
        </div>
        ${photo(base, s.photo, s.alt, '(min-width: 800px) 50vw, 100vw')}
      </li>`).join('');

  const courses = menu.map((course) => `
        <section class="course" aria-labelledby="course-${course.id}">
          <h3 id="course-${course.id}">${esc(course.name[code])}</h3>
          <ul>${course.items.map((d) => `
            <li class="dish"${d.tags.some((x) => x === 'veg' || x === 'vegan') ? ' data-veg' : ''}>
              ${d.photo ? `<button type="button" class="dish-photo" data-photo="${base}images/${d.photo}-1536.webp" data-name="${esc(d.name[code])}" aria-label="${esc(fill(t.menu.enlarge, { name: d.name[code] }))}">${photo(base, d.photo, '', '6rem')}</button>` : ''}
              <div>
                <h4>${esc(d.name[code])}</h4>
                <p>${esc(d.text[code])}</p>
                ${d.tags.length ? `<p class="tags">${d.tags.map((x) => esc(t.tags[x])).join(' · ')}</p>` : ''}
              </div>
              <span class="price"><bdi>${esc(price.format(d.price))}</bdi></span>
            </li>`).join('')}
          </ul>
          <p class="none" hidden>${esc(t.menu.none)}</p>
        </section>`).join('');

  const hours = hourRows(r.hours).map((row) => `
            <div><dt>${esc(t.hours.days[row.from])}${row.to !== row.from ? ` – ${esc(t.hours.days[row.to])}` : ''}</dt>
              <dd>${row.hours ? ltr(`${row.hours[0]} – ${row.hours[1] === '24:00' ? '00:00' : row.hours[1]}`) : esc(t.hours.closed)}</dd></div>`).join('');

  const field = (name, control) => `<div class="field"><label for="${name}">${esc(t.book[name])}</label>${control}</div>`;
  const data = {
    name: r.name, demo: r.demo, whatsapp: r.whatsapp.replace(/\D/g, ''), endpoint: r.formEndpoint, phone: r.phone,
    timeZone: r.timeZone, hours: r.hours, locale: t.locale, days: t.hours.days, open: t.open, book: t.book, closed: t.hours.closed,
    slots: Object.fromEntries(DAYS.map((d) => [d, slots(r.hours[d], r.bookingStep, r.lastBookingBeforeClose)])),
  };

  return `<!doctype html>
<html lang="${code}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.description)}">
${r.demo ? '<meta name="robots" content="noindex">\n' : ''}<meta name="theme-color" content="#1b0b12">
<link rel="canonical" href="${r.url}/${path(code)}">
${Object.keys(languages).map((c) => `<link rel="alternate" hreflang="${c}" href="${r.url}/${path(c)}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${r.url}/">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.description)}">
<meta property="og:url" content="${r.url}/${path(code)}">
<meta property="og:image" content="${r.url}/images/share.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}images/icon.svg" type="image/svg+xml">
<link rel="preload" href="${base}fonts/${code === 'ar' ? 'alexandria-arabic' : 'bricolage-latin'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${base}style.css">
<script type="application/ld+json">${json(structuredData(r, t))}</script>
</head>
<body>
<a class="skip" href="#main">${esc(t.skip)}</a>

<header class="top">
  <a class="logo" href="#main">${esc(r.name)}</a>
  <nav class="sections wide">${nav}<span class="flame" aria-hidden="true"></span></nav>
  <a class="call wide" href="${phoneHref}">${ltr(r.phone)}</a>
  <nav class="languages wide" aria-label="${esc(t.languages)}">${switcher}</nav>
  <a class="button" href="#book">${esc(t.hero.book)}</a>
  <button type="button" class="menu-button" data-open="site-menu" aria-label="${esc(t.menuButton)}"><span></span></button>
</header>
<dialog id="site-menu" class="site-menu" aria-label="${esc(t.menuButton)}">
  <div class="menu-top"><p class="logo">${esc(r.name)}</p><button type="button" data-close>${esc(t.close)}</button></div>
  <nav class="doors">${doors}</nav>
  <p class="menu-facts"><span class="status" hidden></span>${phone}</p>
  <nav class="languages" aria-label="${esc(t.languages)}">${switcher}</nav>
</dialog>

<main id="main">
  <section class="hero">
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcset="${base}images/candles-tall.webp" width="680" height="1024">
      ${photo(base, 'candles', t.hero.alt, '100vw', 'fetchpriority="high"')}
    </picture>
    <div class="hero-text">
      <p class="status" role="status" hidden></p>
      <h1>${esc(t.hero.title)}</h1>
      <p>${esc(t.hero.text)}</p>
      <p class="actions"><a class="button" href="#book">${esc(t.hero.book)}</a><a class="plain" href="#menu">${esc(t.hero.menu)}</a></p>
    </div>
  </section>

  <section id="evening" class="evening">
    <h2>${esc(t.evening.title)}</h2>
    <ol>${steps}
    </ol>
  </section>

  <section id="menu" class="menu">
    <div class="menu-head" data-name="${esc(r.name)}">
      <h2>${esc(t.menu.title)}</h2>
      <div class="menu-tools">
        <label><input type="checkbox" id="veg-only"> ${esc(t.menu.vegOnly)}</label>
        <button type="button" id="print-menu">${esc(t.menu.print)}</button>
      </div>
    </div>
    <div class="courses">${courses}
    </div>
    <p class="menu-note">${esc(t.menu.note)}</p>
  </section>

  <section id="book" class="book">
    <div class="book-text">
      <h2>${esc(t.book.title)}</h2>
      <p>${esc(t.book.text)}</p>
      <h3>${esc(t.hours.title)}</h3>
      <dl class="hours">${hours}
      </dl>
      <p>${esc(t.book.larger).replace('{max}', r.maxGuests).replace('{phone}', phone)}</p>
    </div>
    <form id="booking" method="post"${r.formEndpoint ? ` action="${esc(r.formEndpoint)}"` : ''}>
      <div class="row">
        ${field('date', '<input type="date" id="date" name="date" required>')}
        ${field('time', `<select id="time" name="time" required>${allSlots.map((s) => `<option>${s}</option>`).join('')}</select>`)}
        ${field('guests', `<select id="guests" name="guests" required>${Array.from({ length: r.maxGuests }, (_, i) => `<option${i === 1 ? ' selected' : ''}>${i + 1}</option>`).join('')}</select>`)}
      </div>
      ${field('name', '<input id="name" name="name" autocomplete="name" maxlength="80" required>')}
      ${field('phone', '<input type="tel" id="phone" name="phone" autocomplete="tel" maxlength="30" dir="ltr" required>')}
      ${field('note', '<textarea id="note" name="note" rows="3" maxlength="500"></textarea>')}
      <input class="trap" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="button">${esc(r.whatsapp ? t.book.sendWhatsapp : t.book.send)}</button>
      <p class="answer" role="status"></p>
    </form>
  </section>

  <section id="find" class="find">
    <div>
      <h2>${esc(t.find.title)}</h2>
      <address>${ltr(r.address.street)}<br>${ltr(`${r.address.postalCode} ${r.address.city}`)}<br>${phone}<br><a href="mailto:${esc(r.email)}">${ltr(r.email)}</a></address>
      <a class="button" href="${esc(r.directions)}" target="_blank" rel="noopener">${esc(t.find.directions)}</a>
    </div>
    <div class="map" data-map="${esc(r.map)}" data-title="${esc(t.find.mapTitle)}">
      <button type="button" class="plain">${esc(t.find.map)}</button>
      <p>${esc(t.find.mapNote)}</p>
    </div>
  </section>
</main>

<footer>
  <p class="logo">${esc(r.name)}</p>
  <p>${Object.entries(r.social).map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`).join('')}</p>
  ${r.demo ? `<p>${esc(t.footer.demo)}</p>` : ''}
  <p><a href="https://www.dgitalcode.com">${esc(t.footer.credit)}</a></p>
</footer>

<dialog id="viewer" class="viewer"><button type="button" data-close>${esc(t.close)}</button><figure><img alt=""><figcaption></figcaption></figure></dialog>
<script type="application/json" id="data">${json(data)}</script>
<script type="module" src="${base}site.js"></script>
</body>
</html>
`;
}

export function build() {
  const restaurant = read('restaurant');
  const menu = read('menu');
  const languages = { en: read('en'), fr: read('fr'), ar: read('ar') };
  const files = { 'robots.txt': `User-agent: *\nAllow: /\n${restaurant.demo ? '' : `Sitemap: ${restaurant.url}/sitemap.xml\n`}` };
  for (const code of Object.keys(languages)) files[code === 'en' ? 'index.html' : `${code}/index.html`] = page(restaurant, menu, languages, code);
  files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'fr/', 'ar/'].map((p) => `<url><loc>${restaurant.url}/${p}</loc></url>`).join('\n')}\n</urlset>\n`;
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, text] of Object.entries(build())) {
    mkdirSync(dirname(join(root, name)), { recursive: true });
    writeFileSync(join(root, name), text);
    console.log('wrote', name);
  }
}
