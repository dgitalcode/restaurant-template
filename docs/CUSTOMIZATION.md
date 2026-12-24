# Change the template

## Bookings

In `content/restaurant.json`:

| Setting | Meaning |
|---|---|
| `whatsapp` | Number with country code, digits only: `212600000000`. The visitor's WhatsApp opens with the message written. |
| `formEndpoint` | Address of a form service, used when `whatsapp` is empty. It receives `date`, `time`, `guests`, `name`, `phone`, `note`. |
| `bookingStep` | Minutes between two times |
| `lastBookingBeforeClose` | Last booking, in minutes before closing |
| `hours` | `null` for a closed day. Use `24:00` to close at midnight. Hours after midnight are not supported. |

## Pictures

Save each picture as WebP with these widths, and keep the names: `kitchen-480.webp`, `kitchen-960.webp`, `kitchen-1536.webp` (3:2). Two are different: `terrace` is upright, 480 and 700 wide, and `candles-tall.webp` (680 x 1024) is the first picture on phones. `share.jpg` (1200 x 630) appears when the link is shared.

To give a dish a picture, add `"photo": "kitchen"` to it in `menu.json`. Use a photo of that dish only.

## Colours and type

The first lines of `style.css` hold the colours. The four hours of the evening use `--dusk`, `--rose`, `--wine` and `--night`. The light on the first picture rests at `--x` and `--y`: move it if your picture has its light elsewhere.

## Another language

Copy `content/en.json`, translate it, add the language to `build()` and to the sitemap in `tools/build.mjs`, and add its names to `menu.json`. The tests tell you what is missing.
