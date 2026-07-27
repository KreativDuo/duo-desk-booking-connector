<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_Admin {
    private string $plugin_name;
    private string $version;
    private string $settings_hook = '';

    public function __construct(string $plugin_name, string $version) {
        $this->plugin_name = $plugin_name;
        $this->version = $version;
    }

    public function register_admin_menu(): void {
        $this->settings_hook = (string)add_options_page(
            __('Duo Desk Booking', 'duo-desk-booking'),
            __('Duo Desk Booking', 'duo-desk-booking'),
            'manage_options',
            'duo-desk-booking-connector',
            [$this, 'render_settings_page']
        );
    }

    public function register_settings(): void {
        register_setting('duo_desk_booking_connector', Duo_Desk_Booking_Connector_Config::OPTION_KEY, [
            'type' => 'array',
            'sanitize_callback' => ['Duo_Desk_Booking_Connector_Config', 'sanitize_settings'],
            'default' => Duo_Desk_Booking_Connector_Config::default_settings(),
        ]);
    }

    public function enqueue_styles(string $hook): void {
        if ($hook !== $this->settings_hook) {
            return;
        }

        wp_enqueue_style(
            $this->plugin_name . '-admin',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'admin/css/duo-desk-booking-connector-admin.css',
            [],
            $this->version
        );
    }

    public function enqueue_scripts(string $hook): void {
        if ($hook !== $this->settings_hook) {
            return;
        }

        wp_enqueue_script(
            $this->plugin_name . '-admin',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'admin/js/duo-desk-booking-connector-admin.js',
            [],
            $this->version,
            true
        );

        wp_localize_script($this->plugin_name . '-admin', 'DuoDeskBookingAdmin', [
            'restUrl' => esc_url_raw(rest_url(Duo_Desk_Booking_Connector_Config::REST_NAMESPACE . '/connection-test')),
            'nonce' => wp_create_nonce('wp_rest'),
            'testing' => __('Testing...', 'duo-desk-booking'),
            'failed' => __('Connection failed.', 'duo-desk-booking'),
            'missingUrlOrToken' => __('Please enter an API base URL and token before testing.', 'duo-desk-booking'),
            'copied' => __('Copied', 'duo-desk-booking'),
        ]);
    }

    public function register_rest_routes(): void {
        register_rest_route(Duo_Desk_Booking_Connector_Config::REST_NAMESPACE, '/connection-test', [
            'methods' => WP_REST_Server::CREATABLE,
            'callback' => [$this, 'handle_connection_test'],
            'permission_callback' => static fn() => current_user_can('manage_options'),
        ]);
    }

    public function render_settings_page(): void {
        if (!current_user_can('manage_options')) {
            return;
        }

        $cache_cleared_raw = isset($_GET['duo_desk_cache_cleared']) ? wp_unslash($_GET['duo_desk_cache_cleared']) : '0';
        $cache_cleared = is_scalar($cache_cleared_raw) ? absint($cache_cleared_raw) : 0;
        if ($cache_cleared > 0) {
            add_settings_error(
                'duo_desk_booking_connector',
                'duo_desk_booking_cache_cleared',
                sprintf(
                    /* translators: %d: Number of deleted cache entries. */
                    _n('%d cache entry was deleted.', '%d cache entries were deleted.', $cache_cleared, 'duo-desk-booking'),
                    $cache_cleared
                ),
                'updated'
            );
        }

        $settings = Duo_Desk_Booking_Connector_Config::settings();
        $rows = array_values($settings['instances']);
        $rows[] = [
            'key' => '',
            'label' => '',
            'api_base_url' => '',
            'api_token' => '',
            'language' => 'de',
            'cache_ttl' => '60',
            'accent_color' => '#3b82f6',
            'text_color' => '#ffffff',
        ];

        $configured_rows = array_values($settings['instances']);
        $acf_available = Duo_Desk_Booking_Connector_ACF::is_available();
        $acf_url = Duo_Desk_Booking_Connector_ACF::options_page_url();

        echo '<div class="wrap duo-desk-booking-admin">';
        settings_errors('duo_desk_booking_connector');

        echo '<section class="ddb-admin-hero">';
        echo '<div>';
        echo '<p class="ddb-admin-eyebrow">' . esc_html__('WordPress Booking Connector', 'duo-desk-booking') . '</p>';
        echo '<h1>' . esc_html__('Duo Desk Booking Connector', 'duo-desk-booking') . '</h1>';
        echo '<p>' . esc_html__('Verwalte Instanzen, Skins, Shortcodes und Elementor-Ausgaben fuer das BeautyBooking Widget an einem Ort.', 'duo-desk-booking') . '</p>';
        echo '</div>';
        echo '<div class="ddb-admin-hero__actions">';
        if ($acf_available) {
            echo '<a class="button button-primary" href="' . esc_url($acf_url) . '">' . esc_html__('Booking UI anpassen', 'duo-desk-booking') . '</a>';
        } else {
            echo '<span class="ddb-admin-pill is-warning">' . esc_html__('ACF fehlt', 'duo-desk-booking') . '</span>';
        }
        echo '<a class="button" href="#ddb-admin-shortcodes">' . esc_html__('Shortcodes ansehen', 'duo-desk-booking') . '</a>';
        echo '</div>';
        echo '</section>';

        echo '<section class="ddb-admin-stats">';
        $this->render_stat_card(__('Instanzen', 'duo-desk-booking'), (string)count($configured_rows), __('Mehrere BeautyBooking Systeme pro WordPress Seite.', 'duo-desk-booking'));
        $this->render_stat_card(__('Skins', 'duo-desk-booking'), (string)count(Duo_Desk_Booking_Connector_Skins::all()), __('Lilac, Atelier, Noir, Studio und Boutique.', 'duo-desk-booking'));
        $this->render_stat_card(
            __('ACF UI', 'duo-desk-booking'),
            $acf_available ? __('Aktiv', 'duo-desk-booking') : __('Fehlt', 'duo-desk-booking'),
            $acf_available
                ? __('ACF erkannt; Connector nutzt eigene Optionsseite mit Live Preview.', 'duo-desk-booking')
                : __('Bitte ACF aktivieren, um globale UI-Optionen zu bearbeiten.', 'duo-desk-booking'),
            $acf_available ? '' : 'is-warning'
        );
        echo '</section>';

        echo '<section class="ddb-admin-section ddb-admin-cache">';
        echo '<div class="ddb-admin-section__head">';
        echo '<div><h2>' . esc_html__('Cache', 'duo-desk-booking') . '</h2>';
        echo '<p>' . esc_html__('Setzt gespeicherte Proxy- und Promotions-Daten zurueck, damit die naechsten Frontend-Aufrufe frische DUO Desk API-Daten laden.', 'duo-desk-booking') . '</p></div>';
        echo '<form method="post" action="' . esc_url(admin_url('admin-post.php')) . '">';
        echo '<input type="hidden" name="action" value="duo_desk_booking_clear_cache">';
        wp_nonce_field('duo_desk_booking_clear_cache');
        submit_button(__('Cache zuruecksetzen', 'duo-desk-booking'), 'secondary', 'submit', false);
        echo '</form>';
        echo '</div>';
        echo '</section>';

        echo '<form method="post" action="options.php">';
        settings_fields('duo_desk_booking_connector');

        echo '<section class="ddb-admin-section">';
        echo '<div class="ddb-admin-section__head">';
        echo '<div><h2>' . esc_html__('Instanzen', 'duo-desk-booking') . '</h2>';
        echo '<p>' . esc_html__('Jede Instanz verbindet eine WordPress-Ausgabe mit genau einem BeautyBooking System.', 'duo-desk-booking') . '</p></div>';
        echo '</div>';
        echo '<div class="ddb-admin-instance-grid">';
        foreach ($rows as $index => $instance) {
            $this->render_instance_card($index, $instance);
        }
        echo '</div>';
        echo '</section>';

        submit_button(__('Save booking connector settings', 'duo-desk-booking'));
        echo '</form>';

        $this->render_shortcodes_section($configured_rows);
        $this->render_skins_section();

        echo '<section class="ddb-admin-section ddb-admin-acf">';
        echo '<div><h2>' . esc_html__('Globale UI Optionen', 'duo-desk-booking') . '</h2>';
        echo '<p>' . esc_html__('Farben, Fonts, Fallback-Bilder, Payment-Sichtbarkeit und Default Skin werden ueber die Connector-eigene ACF Options Page gepflegt.', 'duo-desk-booking') . '</p></div>';
        if ($acf_available) {
            echo '<a class="button button-primary" href="' . esc_url($acf_url) . '">' . esc_html__('ACF Booking UI oeffnen', 'duo-desk-booking') . '</a>';
        } else {
            echo '<span class="ddb-admin-pill is-warning">' . esc_html__('ACF ist nicht aktiv', 'duo-desk-booking') . '</span>';
        }
        echo '</section>';

        echo '</div>';
    }

    public function handle_connection_test(WP_REST_Request $request) {
        $api_base_url = esc_url_raw($this->rest_scalar_param($request, 'api_base_url'));
        $api_token = sanitize_text_field($this->rest_scalar_param($request, 'api_token'));
        $instance_key = sanitize_key($this->rest_scalar_param($request, 'instance'));
        $saved_instance = Duo_Desk_Booking_Connector_Config::get_instance($instance_key);
        $instance = null;

        if ($api_base_url !== '' && $api_token === '' && $saved_instance && !empty($saved_instance['api_token'])) {
            $api_token = (string)$saved_instance['api_token'];
        }

        if ($api_base_url !== '' && $api_token !== '') {
            $instance = [
                'key' => $instance_key ?: 'preview',
                'api_base_url' => $api_base_url,
                'api_token' => $api_token,
                'cache_ttl' => 0,
            ];
        }

        if (!$instance) {
            $instance = $saved_instance;
        }

        if (!$instance) {
            return new WP_Error('duo_desk_booking_unknown_instance', __('Unknown booking instance.', 'duo-desk-booking'), ['status' => 404]);
        }

        $response = Duo_Desk_Booking_Connector_Config::client_for_instance($instance)->post('get_services', []);
        if (is_wp_error($response)) {
            return $response;
        }

        return rest_ensure_response([
            'success' => true,
            'message' => __('Connection successful.', 'duo-desk-booking'),
            'service_count' => count((array)($response['data'] ?? [])),
        ]);
    }

    /**
     * Reads a scalar REST request value and unslashes it before sanitization.
     *
     * @param WP_REST_Request $request REST request.
     * @param string $key Parameter key.
     * @return string
     */
    private function rest_scalar_param(WP_REST_Request $request, string $key): string {
        $value = $request->get_param($key);
        if (!is_scalar($value)) {
            return '';
        }

        return (string)wp_unslash($value);
    }

    /**
     * Clears all connector-owned transient cache entries.
     *
     * @return void
     */
    public function handle_clear_cache(): void {
        if (!current_user_can('manage_options')) {
            wp_die(esc_html__('You are not allowed to clear this cache.', 'duo-desk-booking'));
        }

        check_admin_referer('duo_desk_booking_clear_cache');

        $deleted = $this->clear_connector_cache();
        $redirect_url = add_query_arg(
            'duo_desk_cache_cleared',
            (string)$deleted,
            admin_url('options-general.php?page=duo-desk-booking-connector')
        );

        wp_safe_redirect($redirect_url);
        exit;
    }

    /**
     * Deletes plugin transient rows from the options table.
     *
     * @return int Number of deleted option rows.
     */
    private function clear_connector_cache(): int {
        global $wpdb;

        $prefixes = [
            '_transient_ddb_',
            '_transient_timeout_ddb_',
            '_site_transient_ddb_',
            '_site_transient_timeout_ddb_',
        ];
        $deleted = 0;

        foreach ($prefixes as $prefix) {
            $like = $wpdb->esc_like($prefix) . '%';
            $result = $wpdb->query(
                $wpdb->prepare(
                    "DELETE FROM {$wpdb->options} WHERE option_name LIKE %s",
                    $like
                )
            );
            if (is_int($result)) {
                $deleted += $result;
            }
        }

        if (function_exists('wp_cache_flush_group')) {
            wp_cache_flush_group('transient');
        }

        return $deleted;
    }

    private function render_stat_card(string $label, string $value, string $description, string $class = ''): void {
        echo '<article class="ddb-admin-stat ' . esc_attr($class) . '">';
        echo '<span>' . esc_html($label) . '</span>';
        echo '<strong>' . esc_html($value) . '</strong>';
        echo '<p>' . esc_html($description) . '</p>';
        echo '</article>';
    }

    private function render_instance_card(int $index, array $instance): void {
        $is_new = empty($instance['key']) && empty($instance['api_base_url']);
        $key = (string)($instance['key'] ?? '');
        $label = (string)($instance['label'] ?? '');
        $display_title = $label !== '' ? $label : ($is_new ? __('Neue Instanz', 'duo-desk-booking') : $key);
        $token_placeholder = !empty($instance['api_token']) ? __('Token configured. Leave empty to keep it.', 'duo-desk-booking') : 'bb_...';

        echo '<article class="duo-desk-booking-admin__row ddb-admin-instance-card">';
        echo '<header class="ddb-admin-instance-card__head">';
        echo '<div><span>' . esc_html($is_new ? __('Optional', 'duo-desk-booking') : __('Verbunden', 'duo-desk-booking')) . '</span>';
        echo '<h3>' . esc_html($display_title) . '</h3></div>';
        echo '<button type="button" class="button duo-desk-booking-test" data-instance="' . esc_attr($key) . '">' . esc_html__('Verbindung testen', 'duo-desk-booking') . '</button>';
        echo '</header>';

        echo '<div class="ddb-admin-field-grid">';
        $this->render_instance_field($index, 'key', __('Key', 'duo-desk-booking'), $key, __('auto', 'duo-desk-booking'));
        $this->render_instance_field($index, 'label', __('Label', 'duo-desk-booking'), $label, 'Mahsid Beauty');
        $this->render_instance_field($index, 'api_base_url', __('API base URL', 'duo-desk-booking'), (string)($instance['api_base_url'] ?? ''), 'https://booking.example.com', 'url', 'is-wide');
        $this->render_instance_field($index, 'api_token', __('API token', 'duo-desk-booking'), '', $token_placeholder, 'password', 'is-wide');
        $this->render_instance_field($index, 'language', __('Sprache', 'duo-desk-booking'), (string)($instance['language'] ?? 'de'), 'de');
        $this->render_instance_field($index, 'cache_ttl', __('Cache TTL', 'duo-desk-booking'), (string)($instance['cache_ttl'] ?? '60'), '60', 'number');
        $this->render_instance_field($index, 'accent_color', __('Accent', 'duo-desk-booking'), (string)($instance['accent_color'] ?? '#3b82f6'), '#3b82f6', 'color');
        $this->render_instance_field($index, 'text_color', __('Text', 'duo-desk-booking'), (string)($instance['text_color'] ?? '#ffffff'), '#ffffff', 'color');
        echo '</div>';

        if (!$is_new) {
            $booking_shortcode = sprintf('[duo_desk_booking instance="%s"]', $key);
            $last_minute_shortcode = sprintf('[duo_desk_last_minute instance="%s" limit="6" days="3"]', $key);
            $promotions_shortcode = sprintf('[duo_desk_promotions instance="%s" limit="6"]', $key);
            echo '<div class="ddb-admin-mini-shortcodes">';
            $this->render_copy_code($booking_shortcode);
            $this->render_copy_code($last_minute_shortcode);
            $this->render_copy_code($promotions_shortcode);
            echo '</div>';
        }

        echo '</article>';
    }

    private function render_instance_field(int $index, string $key, string $label, string $value, string $placeholder = '', string $type = 'text', string $class = ''): void {
        echo '<label class="ddb-admin-field ' . esc_attr($class) . '">';
        echo '<span>' . esc_html($label) . '</span>';
        $this->render_instance_input($index, $key, $value, $placeholder, $type);
        echo '</label>';
    }

    private function render_shortcodes_section(array $instances): void {
        echo '<section id="ddb-admin-shortcodes" class="ddb-admin-section">';
        echo '<div class="ddb-admin-section__head"><div><h2>' . esc_html__('Shortcodes', 'duo-desk-booking') . '</h2>';
        echo '<p>' . esc_html__('Diese Snippets kannst du direkt in Seiten, Templates oder Elementor HTML Widgets verwenden.', 'duo-desk-booking') . '</p></div></div>';
        echo '<div class="ddb-admin-shortcode-grid">';

        if (empty($instances)) {
            echo '<p class="ddb-admin-empty">' . esc_html__('Speichere zuerst eine Instanz, dann erscheinen hier konkrete Shortcodes.', 'duo-desk-booking') . '</p>';
        }

        foreach ($instances as $instance) {
            $key = (string)($instance['key'] ?? '');
            if ($key === '') {
                continue;
            }
            echo '<article class="ddb-admin-shortcode-card">';
            echo '<h3>' . esc_html((string)($instance['label'] ?? $key)) . '</h3>';
            $this->render_copy_code(sprintf('[duo_desk_booking instance="%s" skin="boutique"]', $key));
            $this->render_copy_code(sprintf('[duo_desk_last_minute instance="%s" skin="boutique" limit="6" days="3"]', $key));
            $this->render_copy_code(sprintf('[duo_desk_promotions instance="%s" skin="boutique" limit="6"]', $key));
            echo '</article>';
        }

        echo '</div></section>';
    }

    private function render_skins_section(): void {
        echo '<section class="ddb-admin-section">';
        echo '<div class="ddb-admin-section__head"><div><h2>' . esc_html__('Skins', 'duo-desk-booking') . '</h2>';
        echo '<p>' . esc_html__('Diese fuenf Layouts sind im Connector registriert und koennen global, per Shortcode oder Elementor gewaehlt werden.', 'duo-desk-booking') . '</p></div></div>';
        echo '<div class="ddb-admin-skin-grid">';
        foreach (Duo_Desk_Booking_Connector_Skins::all() as $key => $skin) {
            echo '<article class="ddb-admin-skin-card" style="--skin-accent:' . esc_attr((string)$skin['accent']) . ';--skin-bg:' . esc_attr((string)$skin['background']) . ';--skin-text:' . esc_attr((string)$skin['text']) . ';">';
            echo '<span></span>';
            echo '<strong>' . esc_html((string)$skin['label']) . '</strong>';
            echo '<code>skin="' . esc_html((string)$key) . '"</code>';
            echo '<small>' . esc_html((string)$skin['heading_font'] . ' / ' . (string)$skin['body_font']) . '</small>';
            echo '</article>';
        }
        echo '</div></section>';
    }

    private function render_copy_code(string $code): void {
        echo '<div class="ddb-admin-copy">';
        echo '<code>' . esc_html($code) . '</code>';
        echo '<button type="button" class="button button-small duo-desk-booking-copy" data-copy="' . esc_attr($code) . '">' . esc_html__('Kopieren', 'duo-desk-booking') . '</button>';
        echo '</div>';
    }

    private function render_instance_input(int $index, string $key, string $value, string $placeholder = '', string $type = 'text'): void {
        printf(
            '<input type="%1$s" name="%2$s[instances][%3$d][%4$s]" value="%5$s" placeholder="%6$s" data-field="%4$s">',
            esc_attr($type),
            esc_attr(Duo_Desk_Booking_Connector_Config::OPTION_KEY),
            $index,
            esc_attr($key),
            esc_attr($value),
            esc_attr($placeholder)
        );
    }
}
