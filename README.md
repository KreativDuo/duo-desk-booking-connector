# Duo Desk Booking Connector

Native WordPress and Elementor connector for live DUO Desk / BeautyBooking bookings.

The plugin renders booking, last-minute, and promotion modules inside WordPress while keeping DUO Desk API tokens on the server. Browser requests always go through the WordPress REST proxy.

## Features

- Multiple DUO Desk / BeautyBooking instances per WordPress site.
- Native booking wizard via shortcode and Elementor.
- Five isolated booking skins: Lilac, Atelier, Noir, Studio, Boutique.
- Live service loading with search, categories, selected-service state, staff, slots, vouchers, payment display, and booking submit.
- Last-minute module for soon-available free slots.
- Promotions module for DUO Desk discounts and promo vouchers.
- Elementor widgets for booking, last-minute slots, promotions, and promotion loop fields.
- Virtual Elementor data source for promotion loop items without WordPress CPT sync.
- ACF-backed global UI options when ACF is available.
- Scoped CSS and widget reset to reduce theme collisions.
- WordPress REST proxy with server-side Bearer token handling.
- Read caching for catalogue, availability, last-minute, and promotion endpoints.
- Admin cache reset for connector-owned transient cache entries.
- Rate limiting for public booking write endpoints.

## Requirements

- WordPress 6.0 or newer.
- PHP 7.4 or newer.
- A configured DUO Desk / BeautyBooking instance with frontend API access.
- Optional: Advanced Custom Fields for global Booking UI options.
- Optional: Elementor for widgets.
- Optional: Elementor Pro for native Elementor Loop Grid usage.

## Installation

Copy this directory to:

```text
wp-content/plugins/duo-desk-booking-connector
```

Activate the plugin in WordPress and open:

```text
Settings > Duo Desk Booking
```

Create one or more booking instances.

```text
Key: mahsid
Label: Mahsid Beauty
API base URL: https://example.com
API token: token from DUO Desk / BeautyBooking
Language: de
Cache TTL: 60
```

The instance key is optional. If it is empty, the connector derives one from the label or API host while saving.

## Admin

The connector admin page manages:

- connected instances
- connection tests
- shortcode examples
- available skins
- connector cache reset

The cache reset removes connector-owned transient entries beginning with `ddb_`, including REST proxy and promotion loop caches.

## Global UI Options

When ACF is available, the connector registers its own Booking UI options page.

Global UI options include:

- default skin
- brand name
- accent, background, surface, text, muted, border, and primary text colors
- heading and body fonts
- language and currency
- product add-on step toggle
- payment visibility toggles
- privacy and terms URLs
- fallback images for services, categories, staff, and products
- booking widget height for desktop, laptop, tablet, and mobile

Override order:

1. Shortcode or Elementor widget setting
2. ACF Booking UI option
3. Instance setting
4. Skin default
5. Plugin fallback

## Shortcodes

Booking widget:

```text
[duo_desk_booking instance="mahsid" skin="boutique"]
```

Last-minute slots:

```text
[duo_desk_last_minute instance="mahsid" skin="boutique" limit="6" days="3"]
```

Promotions:

```text
[duo_desk_promotions instance="mahsid" skin="boutique" limit="6" display="carousel"]
```

Supported booking skins:

- `lilac`
- `atelier`
- `noir`
- `studio`
- `boutique`

Common filters such as `services`, `staff`, and `categories` accept comma-separated IDs where supported by the module.

Booking height can be overridden per shortcode when needed:

```text
[duo_desk_booking instance="mahsid" skin="boutique" booking_height_desktop="860" booking_height_laptop="780" booking_height_tablet="700" booking_height_mobile="620"]
```

## Elementor

The plugin registers these Elementor widgets in the `DUO Desk` category:

- Duo Desk Booking
- Duo Desk Last Minute
- Duo Desk Promotions
- Duo Desk Promotion Text
- Duo Desk Promotion Image
- Duo Desk Promotion Button

Promotion field widgets are intended for CapCore loop item layouts. They expose promotion data such as title, description, badge, discount, period, image, CTA label, CTA URL, and connected services.

## Promotions

Promotions are loaded directly from the DUO Desk API through `get_promotions`.

The module uses existing DUO Desk discount and promo voucher data as the primary source:

- title
- description
- start and end period
- discount type and amount
- service relation
- highlight state

Website-specific DUO Desk fields such as website image, badge, CTA label, priority, and code visibility can enrich the output without duplicating the core promotion data.

## API

WordPress frontend code calls:

```text
/wp-json/duo-desk-booking/v1/proxy/{endpoint}
```

The proxy calls DUO Desk / BeautyBooking endpoints with the configured private token.

Allowed read endpoints:

- `get_services`
- `get_staff`
- `get_payment_methods`
- `get_promotions`
- `get_smart_slots`
- `get_month_availability`
- `get_last_minute_slots`

Allowed write endpoints:

- `authenticate_client`
- `apply_voucher`
- `create_booking`
- `join_waiting_list`

Read endpoints can be cached. Write endpoints are never cached.

## Security

- API tokens are stored in WordPress options and sent only from the server-side proxy.
- Public REST endpoint names are whitelisted.
- Public booking write requests are rate-limited.
- Admin actions require capabilities and nonces.
- Request values are sanitized before use.
- Rendered output is escaped by context.
- Do not commit real API tokens or customer data to this repository.

## Development Checks

Run PHP syntax checks:

```bash
php -l duo-desk-booking-connector.php
php -l admin/class-duo-desk-booking-connector-admin.php
php -l admin/class-duo-desk-booking-connector-acf.php
php -l includes/class-duo-desk-booking-connector.php
php -l public/class-duo-desk-booking-connector-public.php
php -l public/class-duo-desk-booking-connector-elementor-widgets.php
php -l public/class-duo-desk-booking-connector-promotions.php
```

Run JavaScript syntax checks:

```bash
node --check public/js/booking-core.js
node --check admin/js/duo-desk-booking-connector-admin.js
node --check public/skins/lilac/lilac.js
node --check public/skins/atelier/atelier.js
node --check public/skins/noir/noir.js
node --check public/skins/studio/studio.js
node --check public/skins/boutique/boutique.js
```

## Versioning

The plugin uses semantic versioning:

- `MAJOR`: breaking shortcode, API, or template contract changes
- `MINOR`: new compatible features
- `PATCH`: compatible fixes

Keep these in sync for every release:

- plugin header version in `duo-desk-booking-connector.php`
- `DUO_DESK_BOOKING_CONNECTOR_VERSION`
- latest entry in `CHANGELOG.md`
- Git tag, for example `v0.3.2`

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

GPL-2.0-or-later. See [LICENSE.md](LICENSE.md).
