<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_ACF {
    private const PAGE_SLUG = 'duo-desk-booking-ui';
    public const OPTION_KEY = 'duo_desk_booking_ui_options';

    private string $plugin_name;

    public function __construct(string $plugin_name) {
        $this->plugin_name = $plugin_name;
    }

    public static function is_available(): bool {
        return function_exists('acf')
            || function_exists('get_field')
            || function_exists('acf_add_local_field_group')
            || class_exists('ACF');
    }

    public static function supports_native_options_page(): bool {
        return function_exists('acf_add_options_page');
    }

    public static function supports_fields(): bool {
        return function_exists('acf_add_local_field_group') || function_exists('acf_render_field_wrap');
    }

    public static function options_page_url(): string {
        return admin_url('options-general.php?page=' . self::PAGE_SLUG);
    }

    public function register_options(): void {
        if (!self::is_available() || !function_exists('acf_add_local_field_group')) {
            return;
        }

        acf_add_local_field_group([
            'key' => 'group_duo_desk_booking_ui',
            'title' => __('Duo Desk Booking UI', 'duo-desk-booking'),
            'fields' => $this->fields(),
            'location' => [
                [
                    [
                        'param' => 'options_page',
                        'operator' => '==',
                        'value' => self::PAGE_SLUG,
                    ],
                ],
            ],
        ]);
    }

    public function register_fallback_options_page(): void {
        if (!current_user_can('manage_options') || !self::is_available()) {
            return;
        }

        add_options_page(
            __('Duo Desk Booking UI', 'duo-desk-booking'),
            __('Booking UI', 'duo-desk-booking'),
            'manage_options',
            self::PAGE_SLUG,
            [$this, 'render_fallback_options_page']
        );
    }

    public function enqueue_fallback_assets(string $hook): void {
        if ($hook !== 'settings_page_' . self::PAGE_SLUG) {
            return;
        }

        if (function_exists('acf_enqueue_scripts')) {
            acf_enqueue_scripts();
        }

        wp_enqueue_style(
            $this->plugin_name . '-ui-fonts',
            'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=Jost:wght@400;500;600;700&family=Karla:wght@400;500;600;700&family=Lato:wght@400;700&family=Marcellus&family=Montserrat:wght@400;500;600;700&family=Open+Sans:wght@400;600;700&family=Outfit:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&family=Poppins:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Source+Sans+3:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap',
            [],
            null
        );

        wp_enqueue_style(
            $this->plugin_name . '-preview-core',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'public/css/booking-core.css',
            [],
            defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4'
        );

        foreach (Duo_Desk_Booking_Connector_Skins::all() as $skin_key => $skin) {
            wp_enqueue_style(
                $this->plugin_name . '-preview-skin-' . $skin_key,
                DUO_DESK_BOOKING_CONNECTOR_URL . 'public/skins/' . $skin_key . '/' . $skin_key . '.css',
                [$this->plugin_name . '-preview-core'],
                defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4'
            );

            wp_enqueue_script(
                $this->plugin_name . '-preview-skin-' . $skin_key,
                DUO_DESK_BOOKING_CONNECTOR_URL . 'public/skins/' . $skin_key . '/' . $skin_key . '.js',
                [],
                defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4',
                true
            );
        }

        wp_enqueue_script(
            $this->plugin_name . '-preview-runtime',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'public/js/booking-core.js',
            [],
            defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4',
            true
        );

        wp_localize_script($this->plugin_name . '-preview-runtime', 'DuoDeskBooking', [
            'restUrl' => '',
            'labels' => [
                'chooseService' => __('Bitte mindestens eine Leistung waehlen.', 'duo-desk-booking'),
                'chooseSlot' => __('Bitte einen Termin waehlen.', 'duo-desk-booking'),
                'earliestAppointment' => __('Fruehester Termin', 'duo-desk-booking'),
                'earliestSearching' => __('Wird gesucht...', 'duo-desk-booking'),
                'earliestHint' => __('Berechnet aus deiner Auswahl', 'duo-desk-booking'),
                'networkError' => __('Netzwerkfehler', 'duo-desk-booking'),
            ],
        ]);

        wp_enqueue_style(
            $this->plugin_name . '-admin',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'admin/css/duo-desk-booking-connector-admin.css',
            [],
            defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4'
        );

        wp_enqueue_script(
            $this->plugin_name . '-admin',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'admin/js/duo-desk-booking-connector-admin.js',
            [$this->plugin_name . '-preview-runtime'],
            defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4',
            true
        );

        wp_localize_script($this->plugin_name . '-admin', 'DuoDeskBookingUiOptions', [
            'skins' => Duo_Desk_Booking_Connector_Skins::all(),
            'defaults' => Duo_Desk_Booking_Connector_Skins::defaults(),
            'templates' => $this->preview_templates(),
            'assets' => $this->preview_assets(),
        ]);
    }

    public function save_fallback_options(): void {
        if (!isset($_POST['duo_desk_booking_ui_nonce'])) {
            return;
        }

        if (!current_user_can('manage_options')) {
            return;
        }

        $nonce = wp_unslash($_POST['duo_desk_booking_ui_nonce']);
        $nonce = is_scalar($nonce) ? sanitize_text_field((string)$nonce) : '';
        if (!wp_verify_nonce($nonce, 'duo_desk_booking_ui_save')) {
            wp_die(esc_html__('Security check failed.', 'duo-desk-booking'));
        }

        $acf_data = isset($_POST['acf']) && is_array($_POST['acf']) ? wp_unslash($_POST['acf']) : [];
        $option_data = isset($_POST[self::OPTION_KEY]) && is_array($_POST[self::OPTION_KEY]) ? wp_unslash($_POST[self::OPTION_KEY]) : [];
        $stored = get_option(self::OPTION_KEY, []);
        $stored = is_array($stored) ? $stored : [];
        $saved_count = 0;
        foreach ($this->fields() as $field) {
            if (empty($field['key']) || empty($field['name'])) {
                continue;
            }

            $key = (string)$field['key'];
            $name = (string)$field['name'];
            $type = (string)($field['type'] ?? 'text');
            $value = $this->posted_field_value($key, $name, $acf_data, $option_data);

            if ($value === null && in_array($type, ['true_false', 'checkbox'], true)) {
                $value = 0;
            }
            if ($value === null) {
                continue;
            }

            if (is_scalar($value)) {
                $value = sanitize_text_field((string)$value);
            }
            if ($type === 'color_picker') {
                $value = sanitize_hex_color((string)$value) ?: '';
            }
            if ($type === 'image') {
                $value = absint($value);
            }

            $stored[$name] = $value;
            $saved_count++;

            if (function_exists('update_field')) {
                update_field($key, $value, 'option');
                update_field($name, $value, 'option');
            } else {
                update_option('options_' . $name, $value);
            }
        }

        if ($saved_count <= 0) {
            add_settings_error(
                'duo_desk_booking_ui',
                'duo_desk_booking_ui_empty',
                __('No Booking UI option values were received. Please reload the page and try again.', 'duo-desk-booking'),
                'error'
            );
            return;
        }

        update_option(self::OPTION_KEY, $stored, false);

        add_settings_error(
            'duo_desk_booking_ui',
            'duo_desk_booking_ui_saved',
            __('Booking UI options saved.', 'duo-desk-booking'),
            'updated'
        );
    }

    private function posted_field_value(string $key, string $name, array $acf_data, array $option_data) {
        if (array_key_exists($key, $acf_data)) {
            return $acf_data[$key];
        }
        if (array_key_exists($name, $acf_data)) {
            return $acf_data[$name];
        }
        if (array_key_exists($name, $option_data)) {
            return $option_data[$name];
        }
        if (array_key_exists($key, $option_data)) {
            return $option_data[$key];
        }
        if (isset($_POST[$name])) {
            return wp_unslash($_POST[$name]);
        }
        if (isset($_POST[$key])) {
            return wp_unslash($_POST[$key]);
        }

        return null;
    }

    public function render_fallback_options_page(): void {
        if (!current_user_can('manage_options')) {
            return;
        }

        $stored = get_option(self::OPTION_KEY, []);
        $stored = is_array($stored) ? $stored : [];

        echo '<div class="wrap duo-desk-booking-admin ddb-ui-options-page">';
        echo '<section class="ddb-admin-hero ddb-ui-options-hero">';
        echo '<div>';
        echo '<p class="ddb-admin-eyebrow">' . esc_html__('Booking UI', 'duo-desk-booking') . '</p>';
        echo '<h1>' . esc_html__('Duo Desk Booking UI', 'duo-desk-booking') . '</h1>';
        echo '<p>' . esc_html__('Passe Skin, Farben, Typografie und Fallback-Bilder an und pruefe die Wirkung direkt in der Preview.', 'duo-desk-booking') . '</p>';
        echo '</div>';
        echo '<a class="button" href="' . esc_url(admin_url('options-general.php?page=duo-desk-booking-connector')) . '">' . esc_html__('Zurueck zum Connector', 'duo-desk-booking') . '</a>';
        echo '</section>';
        settings_errors('duo_desk_booking_ui');

        if (!self::is_available() || !function_exists('acf_render_field_wrap')) {
            echo '<div class="notice notice-warning"><p>' . esc_html__('ACF is active but the field renderer is not available yet.', 'duo-desk-booking') . '</p></div>';
            echo '</div>';
            return;
        }

        echo '<form method="post" action="">';
        wp_nonce_field('duo_desk_booking_ui_save', 'duo_desk_booking_ui_nonce');

        if (function_exists('acf_form_data')) {
            acf_form_data([
                'screen' => 'options',
                'post_id' => 'options',
            ]);
        }

        echo '<div class="ddb-ui-options-layout">';
        echo '<section class="ddb-ui-options-fields">';
        echo '<div class="ddb-ui-options-panel-head"><h2>' . esc_html__('Optionen', 'duo-desk-booking') . '</h2><p>' . esc_html__('Diese Werte greifen global, sofern Shortcode oder Elementor nichts ueberschreiben.', 'duo-desk-booking') . '</p></div>';
        echo '<div class="acf-fields -top">';
        foreach ($this->fields() as $field) {
            if (!empty($field['name']) && array_key_exists((string)$field['name'], $stored)) {
                $field['value'] = $stored[(string)$field['name']];
            } elseif (!empty($field['name']) && function_exists('get_field')) {
                $saved = get_field((string)$field['name'], 'option');
                if ($saved !== null && $saved !== false && $saved !== '') {
                    $field['value'] = $saved;
                }
            }
            acf_render_field_wrap($field);
        }
        echo '</div>';
        submit_button(__('Save Booking UI options', 'duo-desk-booking'));
        echo '</section>';

        $this->render_preview();
        echo '</div>';
        echo '</form>';
        echo '</div>';
    }

    private function render_preview(): void {
        $options = Duo_Desk_Booking_Connector_Skins::ui_options();
        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize((string)$options['default_skin']);
        $skin = Duo_Desk_Booking_Connector_Skins::get($skin_key);
        $style = Duo_Desk_Booking_Connector_Skins::css_vars($skin, $options);

        echo '<aside class="ddb-ui-preview-wrap">';
        echo '<div class="ddb-ui-preview-head">';
        echo '<div><h2>' . esc_html__('Live Preview', 'duo-desk-booking') . '</h2><p>' . esc_html__('Reagiert auf Skin, Accent, Brand und Fonts.', 'duo-desk-booking') . '</p></div>';
        echo '<div class="ddb-ui-preview-device" role="group" aria-label="' . esc_attr__('Preview device', 'duo-desk-booking') . '">';
        echo '<button type="button" class="is-active" data-preview-device="desktop">' . esc_html__('Desktop', 'duo-desk-booking') . '</button>';
        echo '<button type="button" data-preview-device="mobile">' . esc_html__('Mobile', 'duo-desk-booking') . '</button>';
        echo '</div>';
        echo '</div>';

        echo '<div class="ddb-ui-preview-frame" data-preview-frame data-skin="' . esc_attr($skin_key) . '">';
        echo '<iframe class="ddb-ui-preview-iframe" data-preview-iframe title="' . esc_attr__('Booking UI Preview', 'duo-desk-booking') . '"></iframe>';
        echo '<noscript><div class="notice notice-warning inline"><p>' . esc_html__('JavaScript ist erforderlich, um die Live Preview anzuzeigen.', 'duo-desk-booking') . '</p></div></noscript>';
        echo '</div>';
        echo '</aside>';
    }

    private function preview_templates(): array {
        $templates = [];
        foreach (Duo_Desk_Booking_Connector_Skins::all() as $skin_key => $skin) {
            $templates[$skin_key] = $this->skin_template((string)$skin_key);
        }
        return $templates;
    }

    private function preview_assets(): array {
        $version = defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4';
        $assets = [
            'fontCss' => 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Instrument+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=Inter:wght@400;500;600;700;800&family=Jost:wght@400;500;600;700&family=Karla:wght@400;500;600;700&family=Lato:wght@400;700&family=Marcellus&family=Montserrat:wght@400;500;600;700&family=Open+Sans:wght@400;600;700&family=Outfit:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&family=Poppins:wght@400;500;600;700&family=Roboto:wght@400;500;700&family=Source+Sans+3:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap',
            'coreCss' => DUO_DESK_BOOKING_CONNECTOR_URL . 'public/css/booking-core.css?ver=' . rawurlencode($version),
            'coreJs' => DUO_DESK_BOOKING_CONNECTOR_URL . 'public/js/booking-core.js?ver=' . rawurlencode($version),
            'skins' => [],
        ];

        foreach (Duo_Desk_Booking_Connector_Skins::all() as $skin_key => $skin) {
            $assets['skins'][$skin_key] = [
                'css' => DUO_DESK_BOOKING_CONNECTOR_URL . 'public/skins/' . $skin_key . '/' . $skin_key . '.css?ver=' . rawurlencode($version),
                'js' => DUO_DESK_BOOKING_CONNECTOR_URL . 'public/skins/' . $skin_key . '/' . $skin_key . '.js?ver=' . rawurlencode($version),
            ];
        }

        return $assets;
    }

    private function skin_template(string $skin_key): string {
        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize($skin_key);
        $path = DUO_DESK_BOOKING_CONNECTOR_PATH . 'public/skins/' . $skin_key . '/template.html';
        if (!is_readable($path)) {
            return '<div class="ddb-loading">' . esc_html__('Preview template missing.', 'duo-desk-booking') . '</div>';
        }

        $template = file_get_contents($path);
        return is_string($template) ? $template : '';
    }

    public function maybe_show_acf_notice(): void {
        if (!current_user_can('manage_options')) {
            return;
        }
        if (self::is_available()) {
            return;
        }

        echo '<div class="notice notice-warning"><p>' . esc_html__('Duo Desk Booking UI options need ACF. The connector still works with skin defaults, but the UI options page is unavailable.', 'duo-desk-booking') . '</p></div>';
    }

    private function fields(): array {
        $skins = Duo_Desk_Booking_Connector_Skins::options();
        $defaults = Duo_Desk_Booking_Connector_Skins::defaults();
        $fonts = $this->font_choices();

        return [
            [
                'key' => 'field_ddb_tab_layout',
                'label' => __('Layout', 'duo-desk-booking'),
                'type' => 'tab',
                'placement' => 'top',
            ],
            [
                'key' => 'field_ddb_default_skin',
                'label' => __('Default skin', 'duo-desk-booking'),
                'name' => 'ddb_default_skin',
                'type' => 'select',
                'choices' => $skins,
                'default_value' => $defaults['default_skin'],
                'ui' => 1,
            ],
            [
                'key' => 'field_ddb_brand_name',
                'label' => __('Brand name', 'duo-desk-booking'),
                'name' => 'ddb_brand_name',
                'type' => 'text',
                'default_value' => $defaults['brand_name'],
            ],
            [
                'key' => 'field_ddb_accent_color',
                'label' => __('Accent color', 'duo-desk-booking'),
                'name' => 'ddb_accent_color',
                'type' => 'color_picker',
                'default_value' => $defaults['accent_color'],
            ],
            [
                'key' => 'field_ddb_background_color',
                'label' => __('Background color', 'duo-desk-booking'),
                'name' => 'ddb_background_color',
                'type' => 'color_picker',
                'default_value' => $defaults['background_color'],
            ],
            [
                'key' => 'field_ddb_surface_color',
                'label' => __('Card / surface color', 'duo-desk-booking'),
                'name' => 'ddb_surface_color',
                'type' => 'color_picker',
                'default_value' => $defaults['surface_color'],
            ],
            [
                'key' => 'field_ddb_text_color',
                'label' => __('Text color', 'duo-desk-booking'),
                'name' => 'ddb_text_color',
                'type' => 'color_picker',
                'default_value' => $defaults['text_color'],
            ],
            [
                'key' => 'field_ddb_muted_color',
                'label' => __('Muted text color', 'duo-desk-booking'),
                'name' => 'ddb_muted_color',
                'type' => 'color_picker',
                'default_value' => $defaults['muted_color'],
            ],
            [
                'key' => 'field_ddb_border_color',
                'label' => __('Border color', 'duo-desk-booking'),
                'name' => 'ddb_border_color',
                'type' => 'color_picker',
                'default_value' => $defaults['border_color'],
            ],
            [
                'key' => 'field_ddb_primary_text_color',
                'label' => __('Primary button text color', 'duo-desk-booking'),
                'name' => 'ddb_primary_text_color',
                'type' => 'color_picker',
                'default_value' => $defaults['primary_text_color'],
            ],
            [
                'key' => 'field_ddb_heading_font',
                'label' => __('Heading font', 'duo-desk-booking'),
                'name' => 'ddb_heading_font',
                'type' => 'select',
                'choices' => $fonts,
                'default_value' => $defaults['heading_font'],
                'ui' => 1,
                'allow_null' => 0,
            ],
            [
                'key' => 'field_ddb_body_font',
                'label' => __('Body font', 'duo-desk-booking'),
                'name' => 'ddb_body_font',
                'type' => 'select',
                'choices' => $fonts,
                'default_value' => $defaults['body_font'],
                'ui' => 1,
                'allow_null' => 0,
            ],
            [
                'key' => 'field_ddb_tab_sizing',
                'label' => __('Sizing', 'duo-desk-booking'),
                'type' => 'tab',
                'placement' => 'top',
            ],
            $this->height_field('field_ddb_booking_height_desktop', 'ddb_booking_height_desktop', __('Booking height desktop', 'duo-desk-booking'), $defaults['booking_height_desktop']),
            $this->height_field('field_ddb_booking_height_laptop', 'ddb_booking_height_laptop', __('Booking height laptop', 'duo-desk-booking'), $defaults['booking_height_laptop']),
            $this->height_field('field_ddb_booking_height_tablet', 'ddb_booking_height_tablet', __('Booking height tablet', 'duo-desk-booking'), $defaults['booking_height_tablet']),
            $this->height_field('field_ddb_booking_height_mobile', 'ddb_booking_height_mobile', __('Booking height mobile', 'duo-desk-booking'), $defaults['booking_height_mobile']),
            [
                'key' => 'field_ddb_tab_booking',
                'label' => __('Booking', 'duo-desk-booking'),
                'type' => 'tab',
                'placement' => 'top',
            ],
            [
                'key' => 'field_ddb_language',
                'label' => __('Language', 'duo-desk-booking'),
                'name' => 'ddb_language',
                'type' => 'select',
                'choices' => ['de' => 'Deutsch', 'en' => 'English'],
                'default_value' => $defaults['language'],
                'ui' => 1,
            ],
            [
                'key' => 'field_ddb_currency',
                'label' => __('Currency', 'duo-desk-booking'),
                'name' => 'ddb_currency',
                'type' => 'select',
                'choices' => ['EUR' => 'EUR', 'CHF' => 'CHF', 'USD' => 'USD', 'GBP' => 'GBP'],
                'default_value' => $defaults['currency'],
                'ui' => 1,
            ],
            [
                'key' => 'field_ddb_enable_products_step',
                'label' => __('Enable product add-on step', 'duo-desk-booking'),
                'name' => 'ddb_enable_products_step',
                'type' => 'true_false',
                'default_value' => $defaults['enable_products_step'],
                'ui' => 1,
            ],
            [
                'key' => 'field_ddb_pay_paypal',
                'label' => __('Show PayPal option', 'duo-desk-booking'),
                'name' => 'ddb_pay_paypal',
                'type' => 'true_false',
                'default_value' => $defaults['pay_paypal'],
                'ui' => 1,
                'instructions' => __('Requires a payment methods API extension before it can create paid bookings with the correct provider ID.', 'duo-desk-booking'),
            ],
            [
                'key' => 'field_ddb_pay_klarna',
                'label' => __('Show Klarna option', 'duo-desk-booking'),
                'name' => 'ddb_pay_klarna',
                'type' => 'true_false',
                'default_value' => $defaults['pay_klarna'],
                'ui' => 1,
                'instructions' => __('Requires a payment methods API extension before it can create paid bookings with the correct provider ID.', 'duo-desk-booking'),
            ],
            [
                'key' => 'field_ddb_pay_onsite',
                'label' => __('Show pay onsite option', 'duo-desk-booking'),
                'name' => 'ddb_pay_onsite',
                'type' => 'true_false',
                'default_value' => $defaults['pay_onsite'],
                'ui' => 1,
            ],
            [
                'key' => 'field_ddb_tab_legal',
                'label' => __('Legal', 'duo-desk-booking'),
                'type' => 'tab',
                'placement' => 'top',
            ],
            [
                'key' => 'field_ddb_privacy_url',
                'label' => __('Privacy policy URL', 'duo-desk-booking'),
                'name' => 'ddb_privacy_url',
                'type' => 'url',
                'default_value' => $defaults['privacy_url'],
                'placeholder' => 'https://example.com/datenschutz',
            ],
            [
                'key' => 'field_ddb_terms_url',
                'label' => __('Terms / booking conditions URL', 'duo-desk-booking'),
                'name' => 'ddb_terms_url',
                'type' => 'url',
                'default_value' => $defaults['terms_url'],
                'placeholder' => 'https://example.com/agb',
            ],
            [
                'key' => 'field_ddb_tab_fallbacks',
                'label' => __('Fallback images', 'duo-desk-booking'),
                'type' => 'tab',
                'placement' => 'top',
            ],
            $this->image_field('field_ddb_fallback_service_image', 'ddb_fallback_service_image', __('Service fallback image', 'duo-desk-booking')),
            $this->image_field('field_ddb_fallback_category_image', 'ddb_fallback_category_image', __('Category fallback image', 'duo-desk-booking')),
            $this->image_field('field_ddb_fallback_staff_image', 'ddb_fallback_staff_image', __('Staff fallback image', 'duo-desk-booking')),
            $this->image_field('field_ddb_fallback_product_image', 'ddb_fallback_product_image', __('Product fallback image', 'duo-desk-booking')),
        ];
    }

    private function height_field(string $key, string $name, string $label, int $default): array {
        return [
            'key' => $key,
            'label' => $label,
            'name' => $name,
            'type' => 'number',
            'default_value' => $default,
            'min' => 420,
            'max' => 1400,
            'step' => 10,
            'append' => 'px',
            'instructions' => __('Limits the visible booking widget height. Long lists scroll inside the widget with the custom DUO Desk scrollbar.', 'duo-desk-booking'),
        ];
    }

    private function image_field(string $key, string $name, string $label): array {
        return [
            'key' => $key,
            'label' => $label,
            'name' => $name,
            'type' => 'image',
            'return_format' => 'array',
            'preview_size' => 'medium',
            'library' => 'all',
        ];
    }

    private function font_choices(): array {
        $fonts = [
            'Outfit' => 'Outfit',
            'Instrument Serif' => 'Instrument Serif',
            'Instrument Sans' => 'Instrument Sans',
            'Marcellus' => 'Marcellus',
            'Jost' => 'Jost',
            'Space Grotesk' => 'Space Grotesk',
            'Cormorant Garamond' => 'Cormorant Garamond',
            'Karla' => 'Karla',
            'Inter' => 'Inter',
            'Roboto' => 'Roboto',
            'Open Sans' => 'Open Sans',
            'Lato' => 'Lato',
            'Montserrat' => 'Montserrat',
            'Poppins' => 'Poppins',
            'Playfair Display' => 'Playfair Display',
            'DM Sans' => 'DM Sans',
            'Source Sans 3' => 'Source Sans 3',
            'System UI' => 'System UI',
        ];

        foreach ($this->elementor_font_choices() as $font) {
            $fonts[$font] = sprintf(__('Elementor: %s', 'duo-desk-booking'), $font);
        }

        return $fonts;
    }

    private function elementor_font_choices(): array {
        if (!post_type_exists('elementor_font')) {
            return [];
        }

        $posts = get_posts([
            'post_type' => 'elementor_font',
            'post_status' => 'publish',
            'numberposts' => 100,
            'orderby' => 'title',
            'order' => 'ASC',
            'fields' => 'ids',
        ]);

        return array_values(array_filter(array_map(static function ($post_id): string {
            return get_the_title((int)$post_id);
        }, $posts)));
    }
}
