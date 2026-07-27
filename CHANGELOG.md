# Changelog

All notable changes to Duo Desk Booking Connector are documented in this file.

The format follows Keep a Changelog principles, and this project uses semantic versioning.

## [0.3.5] - 2026-07-27

### Changed

- The compact "+ weitere" category control now expands the remaining categories instead of focusing the search field.
- Expanded category views include a "Top Kategorien" control to return to the compact view.
- Restarting a booking resets category filters back to compact mode.

## [0.3.4] - 2026-07-27

### Changed

- Booking category filters now show only the top four categories by service count.
- Hidden categories remain reachable through the live search field via a compact "more categories" chip.
- Template skin category filters now carry category service counts for better prioritization.

## [0.3.3] - 2026-07-27

### Fixed

- Prevented template skin demo service/category data from rendering in live booking widgets before API data arrives.
- Rebuilt template skin category filters from live DUO Desk `category_title` values instead of old concept labels.
- Bumped the connector read-cache namespace so stale service/category transient data is bypassed automatically.
- Hid numeric category IDs from booking UI fallbacks.

## [0.3.2] - 2026-07-27

### Fixed

- Added a dedicated gutter for custom service scrollbars so rails no longer overlap service titles, durations, or prices.

## [0.3.1] - 2026-07-27

### Changed

- Service search and context remain visible while only service/category result groups scroll internally.
- Boutique keeps the "Wonach suchst du?" context visible while category and popular-service grids scroll.

### Fixed

- Avoided scrolling the entire left booking column on service-selection steps.

## [0.3.0] - 2026-07-27

### Added

- Global Booking UI options for frontend booking height on desktop, laptop, tablet, and mobile.
- Shortcode and Elementor overrides for booking height per breakpoint.
- Custom DUO Desk visual scrollbar for long booking content areas.
- Live preview support for booking height options.

### Changed

- Template booking widgets now constrain their visible height and scroll long service/category content internally.
- Native scrollbars are hidden in booking content areas in favor of the custom visual scrollbar.

## [0.2.0] - 2026-07-27

### Added

- Admin action to clear connector-owned transient cache entries.
- Promotions shortcode and Elementor widget support.
- Virtual Elementor promotion data source for loop item layouts.
- Promotion field widgets for title, text, image, CTA, discount, period, and connected services.
- Swiper-based promotions carousel/slider controls.
- Highlight simulation and highlight color settings for promotion previews.
- Five dedicated booking skins: Lilac, Atelier, Noir, Studio, Boutique.
- ACF-backed Booking UI options page with live preview.
- Scoped CSS reset for booking widgets.

### Changed

- Service IDs are normalized consistently as strings in live booking data, manual selection, and promotion prefill.
- Promotion prefill keeps the booking wizard on the service step with services preselected.
- REST request parameters are sanitized recursively before proxy calls.
- Elementor and admin request handling now validates scalar values before sanitization.
- Connection test input handling now unslashes and sanitizes REST parameters explicitly.

### Fixed

- Fixed selected services not being added to the booking summary after clicking a service in the frontend.
- Fixed promotion prefill mismatches caused by numeric/string service ID differences.
- Fixed unsafe array handling in admin success query parameters.
- Fixed malformed handling risk for Elementor editor request parameters.

### Security

- Added capability and nonce protected cache reset.
- Hardened REST proxy request sanitization.
- Hardened public rate-limit IP input normalization.

## [0.1.0] - 2026-06-30

### Added

- Initial WordPress Plugin Boilerplate based connector structure.
- Multi-instance DUO Desk / BeautyBooking settings.
- Server-side WordPress REST proxy for frontend booking calls.
- Booking and last-minute shortcodes.
- Initial Elementor widgets.
- Read endpoint caching and write endpoint rate limiting.
