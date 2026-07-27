<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_Skins {
    public const DEFAULT_SKIN = 'lilac';

    public static function all(): array {
        return [
            'lilac' => [
                'label' => 'Lilac',
                'accent' => '#7C3AED',
                'background' => '#F4F1FB',
                'surface' => '#FFFFFF',
                'text' => '#1B1533',
                'muted' => '#8A7EB5',
                'border' => '#E7E2F5',
                'heading_font' => 'Outfit',
                'body_font' => 'Outfit',
                'supports_products' => true,
            ],
            'atelier' => [
                'label' => 'Atelier',
                'accent' => '#57714E',
                'background' => '#FAF7F1',
                'surface' => '#FFFFFF',
                'text' => '#241F16',
                'muted' => '#7A6C58',
                'border' => '#E7DED0',
                'heading_font' => 'Instrument Serif',
                'body_font' => 'Instrument Sans',
                'supports_products' => true,
            ],
            'noir' => [
                'label' => 'Noir',
                'accent' => '#C9A45C',
                'background' => '#141320',
                'surface' => '#1E1C2C',
                'text' => '#F0EDE6',
                'muted' => '#9A94A8',
                'border' => '#2E2B40',
                'heading_font' => 'Marcellus',
                'body_font' => 'Jost',
                'supports_products' => true,
            ],
            'studio' => [
                'label' => 'Studio',
                'accent' => '#C76F52',
                'background' => '#FBF5EF',
                'surface' => '#FFFFFF',
                'text' => '#2B2018',
                'muted' => '#8F796C',
                'border' => '#EADBCD',
                'heading_font' => 'Space Grotesk',
                'body_font' => 'Space Grotesk',
                'supports_products' => true,
            ],
            'boutique' => [
                'label' => 'Boutique',
                'accent' => '#5F7A6A',
                'background' => '#F7F1E8',
                'surface' => '#FFFFFF',
                'text' => '#2E2A24',
                'muted' => '#8B8173',
                'border' => '#EAE1D3',
                'heading_font' => 'Cormorant Garamond',
                'body_font' => 'Karla',
                'supports_products' => true,
            ],
        ];
    }

    public static function options(): array {
        $options = [];
        foreach (self::all() as $key => $skin) {
            $options[$key] = $skin['label'];
        }
        return $options;
    }

    public static function sanitize(string $skin): string {
        $skin = sanitize_key($skin);
        return isset(self::all()[$skin]) ? $skin : self::DEFAULT_SKIN;
    }

    public static function get(string $skin): array {
        $skin = self::sanitize($skin);
        return array_merge(['key' => $skin], self::all()[$skin]);
    }

    public static function defaults(): array {
        $skin = self::get(self::DEFAULT_SKIN);
        return [
            'default_skin' => self::DEFAULT_SKIN,
            'brand_name' => 'Duo Desk',
            'accent_color' => $skin['accent'],
            'background_color' => $skin['background'],
            'surface_color' => $skin['surface'],
            'text_color' => $skin['text'],
            'muted_color' => $skin['muted'],
            'border_color' => $skin['border'],
            'primary_text_color' => '#FFFFFF',
            'heading_font' => $skin['heading_font'],
            'body_font' => $skin['body_font'],
            'language' => 'de',
            'currency' => 'EUR',
            'pay_paypal' => 0,
            'pay_klarna' => 0,
            'pay_onsite' => 1,
            'enable_products_step' => 1,
            'privacy_url' => '',
            'terms_url' => '',
            'fallback_service_image' => '',
            'fallback_category_image' => '',
            'fallback_staff_image' => '',
            'fallback_product_image' => '',
            'booking_height_desktop' => 860,
            'booking_height_laptop' => 780,
            'booking_height_tablet' => 700,
            'booking_height_mobile' => 620,
        ];
    }

    public static function ui_options(): array {
        $defaults = self::defaults();
        $stored = get_option('duo_desk_booking_ui_options', []);
        $stored = is_array($stored) ? $stored : [];
        $values = [];
        $customized = [];
        foreach ($defaults as $key => $default) {
            $acf_key = 'ddb_' . $key;
            $value = null;
            if (array_key_exists($acf_key, $stored)) {
                $value = $stored[$acf_key];
            } elseif (function_exists('get_field')) {
                $value = get_field($acf_key, 'option');
            }
            $values[$key] = $value !== null && $value !== false && $value !== '' ? $value : $default;
            if ($value !== null && $value !== false && $value !== '' && self::option_value_changed($key, $value, $default)) {
                $customized[] = $key;
            }
        }

        $values['default_skin'] = self::sanitize((string)$values['default_skin']);
        $active_skin = self::get((string)$values['default_skin']);
        $values['accent_color'] = sanitize_hex_color((string)$values['accent_color']) ?: $active_skin['accent'];
        $values['background_color'] = sanitize_hex_color((string)$values['background_color']) ?: $active_skin['background'];
        $values['surface_color'] = sanitize_hex_color((string)$values['surface_color']) ?: $active_skin['surface'];
        $values['text_color'] = sanitize_hex_color((string)$values['text_color']) ?: $active_skin['text'];
        $values['muted_color'] = sanitize_hex_color((string)$values['muted_color']) ?: $active_skin['muted'];
        $values['border_color'] = sanitize_hex_color((string)$values['border_color']) ?: $active_skin['border'];
        $values['primary_text_color'] = sanitize_hex_color((string)$values['primary_text_color']) ?: '#FFFFFF';
        $values['heading_font'] = sanitize_text_field((string)$values['heading_font']);
        $values['body_font'] = sanitize_text_field((string)$values['body_font']);
        $values['language'] = in_array($values['language'], ['de', 'en'], true) ? $values['language'] : 'de';
        $values['currency'] = sanitize_text_field((string)$values['currency']) ?: 'EUR';
        foreach (['booking_height_desktop', 'booking_height_laptop', 'booking_height_tablet', 'booking_height_mobile'] as $height_key) {
            $values[$height_key] = self::booking_height_value($values[$height_key], (int)$defaults[$height_key]);
        }

        foreach (['fallback_service_image', 'fallback_category_image', 'fallback_staff_image', 'fallback_product_image'] as $image_key) {
            $values[$image_key] = self::image_url($values[$image_key]);
        }

        $values['_customized_keys'] = array_values(array_unique($customized));

        return $values;
    }

    public static function css_vars(array $skin, array $options, array $overrides = []): string {
        $customized = isset($options['_customized_keys']) && is_array($options['_customized_keys']) ? $options['_customized_keys'] : [];
        $vars = [];

        $color_map = [
            'accent_color' => ['--ddb-accent', '--ddb-gold'],
            'background_color' => ['--ddb-bg'],
            'surface_color' => ['--ddb-surface', '--ddb-card'],
            'text_color' => ['--ddb-text', '--ddb-ink'],
            'muted_color' => ['--ddb-muted', '--ddb-faint'],
            'border_color' => ['--ddb-border', '--ddb-line', '--ddb-line2', '--ddb-input-border', '--ddb-check-border'],
            'primary_text_color' => ['--ddb-primary-text'],
        ];

        foreach ($color_map as $key => $var_names) {
            $raw_value = self::override_value($key, $options, $overrides, $customized);
            $value = sanitize_hex_color((string)$raw_value);
            if ($value) {
                foreach ($var_names as $var_name) {
                    $vars[$var_name] = $value;
                }
            }
        }

        $font_map = [
            'heading_font' => ['--ddb-heading-font', '--ddb-serif'],
            'body_font' => ['--ddb-body-font', '--ddb-font', '--ddb-sans'],
        ];

        foreach ($font_map as $key => $var_names) {
            $raw_value = self::override_value($key, $options, $overrides, $customized);
            if ($raw_value !== null && $raw_value !== '') {
                $value = self::css_font_value(sanitize_text_field((string)$raw_value));
                foreach ($var_names as $var_name) {
                    $vars[$var_name] = $value;
                }
            }
        }

        $height_map = [
            'booking_height_desktop' => '--ddb-booking-max-height-desktop',
            'booking_height_laptop' => '--ddb-booking-max-height-laptop',
            'booking_height_tablet' => '--ddb-booking-max-height-tablet',
            'booking_height_mobile' => '--ddb-booking-max-height-mobile',
        ];
        $defaults = self::defaults();

        foreach ($height_map as $key => $var_name) {
            $value = $overrides[$key] ?? ($options[$key] ?? $defaults[$key]);
            $vars[$var_name] = self::booking_height_value($value, (int)$defaults[$key]) . 'px';
        }

        $style = '';
        foreach ($vars as $name => $value) {
            $style .= $name . ':' . esc_attr($value) . ';';
        }

        return $style;
    }

    private static function override_value(string $key, array $options, array $overrides, array $customized) {
        if (isset($overrides[$key]) && $overrides[$key] !== '') {
            return $overrides[$key];
        }
        if (in_array($key, $customized, true) && isset($options[$key]) && $options[$key] !== '') {
            return $options[$key];
        }
        return null;
    }

    private static function booking_height_value($value, int $fallback): int {
        if (is_array($value)) {
            $value = $value['size'] ?? $fallback;
        }

        $height = absint($value);
        if ($height <= 0) {
            $height = $fallback;
        }

        return max(420, min(1400, $height));
    }

    private static function option_value_changed(string $key, $value, $default): bool {
        if (substr($key, -6) === '_color') {
            return strtolower((string)sanitize_hex_color((string)$value)) !== strtolower((string)sanitize_hex_color((string)$default));
        }
        if (is_array($value) || is_array($default)) {
            return wp_json_encode($value) !== wp_json_encode($default);
        }

        return trim((string)$value) !== trim((string)$default);
    }

    private static function image_url($value): string {
        if (is_array($value)) {
            return esc_url_raw((string)($value['url'] ?? ''));
        }
        if (is_numeric($value)) {
            $url = wp_get_attachment_image_url((int)$value, 'large');
            return $url ? esc_url_raw($url) : '';
        }
        return esc_url_raw((string)$value);
    }

    private static function css_font_value(string $font): string {
        $font = trim($font);
        if ($font === '') {
            return 'inherit';
        }
        if ($font === 'System UI') {
            return 'system-ui';
        }
        if (strpos($font, ' ') !== false) {
            return '"' . str_replace('"', '', $font) . '"';
        }
        return $font;
    }
}
