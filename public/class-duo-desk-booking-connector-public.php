<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_Public {
    private string $plugin_name;
    private string $version;
    private bool $core_assets_enqueued = false;
    private bool $elementor_widgets_registered = false;
    private array $enqueued_skins = [];

    public function __construct(string $plugin_name, string $version) {
        $this->plugin_name = $plugin_name;
        $this->version = $version;
    }

    public function register_assets(): void {
        if (!wp_style_is('swiper', 'registered')) {
            wp_register_style(
                'swiper',
                'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css',
                [],
                '11.2.10'
            );
        }

        if (!wp_script_is('swiper', 'registered')) {
            wp_register_script(
                'swiper',
                'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js',
                [],
                '11.2.10',
                true
            );
        }

        wp_register_style(
            $this->plugin_name . '-core',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'public/css/booking-core.css',
            ['swiper'],
            $this->version
        );

        wp_register_script(
            $this->plugin_name . '-core',
            DUO_DESK_BOOKING_CONNECTOR_URL . 'public/js/booking-core.js',
            ['swiper'],
            $this->version,
            true
        );

        foreach (Duo_Desk_Booking_Connector_Skins::all() as $skin_key => $skin) {
            wp_register_style(
                $this->plugin_name . '-skin-' . $skin_key,
                DUO_DESK_BOOKING_CONNECTOR_URL . 'public/skins/' . $skin_key . '/' . $skin_key . '.css',
                [$this->plugin_name . '-core'],
                $this->version
            );
            wp_register_script(
                $this->plugin_name . '-skin-' . $skin_key,
                DUO_DESK_BOOKING_CONNECTOR_URL . 'public/skins/' . $skin_key . '/' . $skin_key . '.js',
                [$this->plugin_name . '-core'],
                $this->version,
                true
            );
        }
    }

    public function enqueue_elementor_editor_styles(): void {
        $post_id = $this->current_elementor_editor_post_id();
        if ($post_id <= 0 || $this->is_capcore_loop_item($post_id)) {
            return;
        }

        $handle = $this->plugin_name . '-elementor-editor';
        wp_register_style($handle, false, [], $this->version);
        wp_enqueue_style($handle);
        wp_add_inline_style($handle, implode("\n", [
            '.elementor-element-wrapper[data-widget_type^="duo_desk_promotion_"],',
            '.elementor-element[data-widget_type^="duo_desk_promotion_"],',
            '.elementor-panel-category-items [data-widget_type^="duo_desk_promotion_"] { display: none !important; }',
        ]));
    }

    private function current_elementor_editor_post_id(): int {
        foreach (['post', 'post_id', 'editor_post_id', 'initial_document_id'] as $key) {
            if (isset($_REQUEST[$key])) {
                $post_id = wp_unslash($_REQUEST[$key]);
                return is_scalar($post_id) ? absint($post_id) : 0;
            }
        }

        return 0;
    }

    private function is_capcore_loop_item(int $post_id): bool {
        return get_post_type($post_id) === 'capcore_layout'
            && (string)get_post_meta($post_id, '_capcore_layout_type', true) === 'loop_item';
    }

    public function register_shortcodes(): void {
        add_shortcode('duo_desk_booking', [$this, 'booking_shortcode']);
        add_shortcode('duo_desk_last_minute', [$this, 'last_minute_shortcode']);
        add_shortcode('duo_desk_promotions', [$this, 'promotions_shortcode']);
    }

    public function register_rest_routes(): void {
        register_rest_route(Duo_Desk_Booking_Connector_Config::REST_NAMESPACE, '/proxy/(?P<endpoint>[a-z0-9_-]+)', [
            'methods' => WP_REST_Server::CREATABLE,
            'callback' => [$this, 'handle_proxy_request'],
            'permission_callback' => '__return_true',
        ]);
    }

    public function register_elementor_category($elements_manager): void {
        if (!method_exists($elements_manager, 'add_category')) {
            return;
        }

        $elements_manager->add_category('duo-desk', [
            'title' => __('DUO Desk', 'duo-desk-booking'),
            'icon' => 'fa fa-plug',
        ]);
    }

    public function register_elementor_widgets($widgets_manager = null): void {
        if (!did_action('elementor/loaded')) {
            return;
        }
        if ($this->elementor_widgets_registered) {
            return;
        }

        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'public/class-duo-desk-booking-connector-elementor-widgets.php';
        if (!$widgets_manager && class_exists('\Elementor\Plugin')) {
            $widgets_manager = \Elementor\Plugin::instance()->widgets_manager;
        }

        if (!$widgets_manager) {
            return;
        }

        $booking_widget = new Duo_Desk_Elementor_Booking_Widget();
        $last_minute_widget = new Duo_Desk_Elementor_Last_Minute_Widget();
        $promotions_widget = new Duo_Desk_Elementor_Promotions_Widget();
        $promotion_field_widgets = [
            new Duo_Desk_Elementor_Promotion_Text_Widget(),
            new Duo_Desk_Elementor_Promotion_Image_Widget(),
            new Duo_Desk_Elementor_Promotion_Button_Widget(),
        ];

        if (method_exists($widgets_manager, 'register')) {
            $widgets_manager->register($booking_widget);
            $widgets_manager->register($last_minute_widget);
            $widgets_manager->register($promotions_widget);
            foreach ($promotion_field_widgets as $widget) {
                $widgets_manager->register($widget);
            }
            $this->elementor_widgets_registered = true;
            return;
        }

        if (method_exists($widgets_manager, 'register_widget_type')) {
            $widgets_manager->register_widget_type($booking_widget);
            $widgets_manager->register_widget_type($last_minute_widget);
            $widgets_manager->register_widget_type($promotions_widget);
            foreach ($promotion_field_widgets as $widget) {
                $widgets_manager->register_widget_type($widget);
            }
            $this->elementor_widgets_registered = true;
        }
    }

    public function booking_shortcode($atts = []): string {
        $atts = shortcode_atts([
            'instance' => Duo_Desk_Booking_Connector_Config::default_instance_key(),
            'services' => '',
            'staff' => '',
            'categories' => '',
            'skin' => '',
            'accent_color' => '',
            'brand_name' => '',
            'privacy_url' => '',
            'terms_url' => '',
            'booking_height_desktop' => '',
            'booking_height_laptop' => '',
            'booking_height_tablet' => '',
            'booking_height_mobile' => '',
        ], $atts, 'duo_desk_booking');

        $instance_key = sanitize_key((string)$atts['instance']);
        if (!Duo_Desk_Booking_Connector_Config::instance_exists($instance_key)) {
            return $this->render_missing_instance_notice($instance_key);
        }

        $ui_options = Duo_Desk_Booking_Connector_Skins::ui_options();
        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize((string)($atts['skin'] ?: $ui_options['default_skin']));
        $skin = Duo_Desk_Booking_Connector_Skins::get($skin_key);
        $this->enqueue_frontend_assets($skin_key);
        $id = wp_unique_id('duo-desk-booking-');
        $style = Duo_Desk_Booking_Connector_Skins::css_vars($skin, $ui_options, [
            'accent_color' => (string)$atts['accent_color'],
            'booking_height_desktop' => (string)$atts['booking_height_desktop'],
            'booking_height_laptop' => (string)$atts['booking_height_laptop'],
            'booking_height_tablet' => (string)$atts['booking_height_tablet'],
            'booking_height_mobile' => (string)$atts['booking_height_mobile'],
        ]);
        $brand_name = sanitize_text_field((string)($atts['brand_name'] ?: $ui_options['brand_name']));
        $privacy_url = esc_url_raw((string)($atts['privacy_url'] ?: $ui_options['privacy_url']));
        $terms_url = esc_url_raw((string)($atts['terms_url'] ?: $ui_options['terms_url']));
        $template = $this->skin_template($skin_key);
        if ($template === '') {
            $template = '<div class="ddb-loading">' . esc_html__('Loading booking...', 'duo-desk-booking') . '</div>';
        }

        return sprintf(
            '<div id="%1$s" class="duo-desk-booking" style="%5$s" data-module="booking" data-renderer="template" data-skin="%6$s" data-instance="%2$s" data-services="%3$s" data-staff="%7$s" data-categories="%8$s" data-brand-name="%9$s" data-currency="%10$s" data-language="%11$s" data-enable-products="%12$d" data-fallback-service-image="%13$s" data-fallback-category-image="%14$s" data-fallback-staff-image="%15$s" data-fallback-product-image="%16$s" data-pay-onsite="%17$d" data-pay-paypal="%18$d" data-pay-klarna="%19$d" data-privacy-url="%20$s" data-terms-url="%21$s">%22$s</div>',
            esc_attr($id),
            esc_attr($instance_key),
            esc_attr((string)$atts['services']),
            esc_html__('Loading booking...', 'duo-desk-booking'),
            esc_attr($style),
            esc_attr($skin_key),
            esc_attr((string)$atts['staff']),
            esc_attr((string)$atts['categories']),
            esc_attr($brand_name),
            esc_attr((string)$ui_options['currency']),
            esc_attr((string)$ui_options['language']),
            !empty($ui_options['enable_products_step']) ? 1 : 0,
            esc_url($ui_options['fallback_service_image']),
            esc_url($ui_options['fallback_category_image']),
            esc_url($ui_options['fallback_staff_image']),
            esc_url($ui_options['fallback_product_image']),
            !empty($ui_options['pay_onsite']) ? 1 : 0,
            !empty($ui_options['pay_paypal']) ? 1 : 0,
            !empty($ui_options['pay_klarna']) ? 1 : 0,
            esc_url($privacy_url),
            esc_url($terms_url),
            $template
        );
    }

    public function last_minute_shortcode($atts = []): string {
        $atts = shortcode_atts([
            'instance' => Duo_Desk_Booking_Connector_Config::default_instance_key(),
            'limit' => '6',
            'days' => '3',
            'services' => '',
            'staff' => '',
            'skin' => '',
            'layout' => 'cards',
            'accent_color' => '',
            'brand_name' => '',
            'cta_text' => __('Book this slot', 'duo-desk-booking'),
            'empty_text' => __('No last-minute slots are available right now.', 'duo-desk-booking'),
            'min_notice_minutes' => '60',
        ], $atts, 'duo_desk_last_minute');

        $instance_key = sanitize_key((string)$atts['instance']);
        if (!Duo_Desk_Booking_Connector_Config::instance_exists($instance_key)) {
            return $this->render_missing_instance_notice($instance_key);
        }

        $ui_options = Duo_Desk_Booking_Connector_Skins::ui_options();
        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize((string)($atts['skin'] ?: $ui_options['default_skin']));
        $skin = Duo_Desk_Booking_Connector_Skins::get($skin_key);
        $this->enqueue_frontend_assets($skin_key);
        $style = Duo_Desk_Booking_Connector_Skins::css_vars($skin, $ui_options, [
            'accent_color' => (string)$atts['accent_color'],
        ]);
        $brand_name = sanitize_text_field((string)($atts['brand_name'] ?: $ui_options['brand_name']));

        return sprintf(
            '<div class="duo-desk-booking duo-desk-last-minute" style="%10$s" data-module="last-minute" data-skin="%12$s" data-instance="%1$s" data-limit="%2$d" data-days="%3$d" data-services="%4$s" data-staff="%5$s" data-layout="%6$s" data-cta-text="%7$s" data-empty-text="%8$s" data-min-notice-minutes="%9$d" data-brand-name="%13$s" data-currency="%14$s" data-language="%15$s" data-fallback-service-image="%16$s" data-fallback-staff-image="%17$s"><div class="ddb-loading">%11$s</div></div>',
            esc_attr($instance_key),
            max(1, min(24, (int)$atts['limit'])),
            max(1, min(14, (int)$atts['days'])),
            esc_attr((string)$atts['services']),
            esc_attr((string)$atts['staff']),
            esc_attr(sanitize_key((string)$atts['layout'])),
            esc_attr((string)$atts['cta_text']),
            esc_attr((string)$atts['empty_text']),
            max(60, min(1440, (int)$atts['min_notice_minutes'])),
            esc_attr($style),
            esc_html__('Loading last-minute slots...', 'duo-desk-booking'),
            esc_attr($skin_key),
            esc_attr($brand_name),
            esc_attr((string)$ui_options['currency']),
            esc_attr((string)$ui_options['language']),
            esc_url($ui_options['fallback_service_image']),
            esc_url($ui_options['fallback_staff_image'])
        );
    }

    public function promotions_shortcode($atts = []): string {
        $atts = shortcode_atts([
            'instance' => Duo_Desk_Booking_Connector_Config::default_instance_key(),
            'limit' => '6',
            'source' => 'all',
            'status' => 'active',
            'services' => '',
            'categories' => '',
            'skin' => '',
            'layout' => 'cards',
            'display' => 'carousel',
            'slides_desktop' => '3',
            'slides_tablet' => '2',
            'slides_mobile' => '1.1',
            'space_desktop' => '24',
            'space_tablet' => '18',
            'space_mobile' => '14',
            'autoplay' => '0',
            'autoplay_delay' => '4500',
            'autoplay_pause' => '1',
            'loop' => '0',
            'speed' => '450',
            'arrows' => '1',
            'pagination' => '1',
            'pagination_type' => 'bullets',
            'scrollbar' => '0',
            'centered' => '0',
            'grab_cursor' => '1',
            'auto_height' => '0',
            'highlight_background' => '',
            'highlight_text' => '',
            'highlight_accent' => '',
            'highlight_border' => '',
            'simulate_highlight' => '0',
            'accent_color' => '',
            'brand_name' => '',
            'cta_text' => __('Book now', 'duo-desk-booking'),
            'empty_text' => __('No promotions are available right now.', 'duo-desk-booking'),
        ], $atts, 'duo_desk_promotions');

        $instance_key = sanitize_key((string)$atts['instance']);
        if (!Duo_Desk_Booking_Connector_Config::instance_exists($instance_key)) {
            return $this->render_missing_instance_notice($instance_key);
        }

        $ui_options = Duo_Desk_Booking_Connector_Skins::ui_options();
        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize((string)($atts['skin'] ?: $ui_options['default_skin']));
        $skin = Duo_Desk_Booking_Connector_Skins::get($skin_key);
        $this->enqueue_frontend_assets($skin_key);
        $style = Duo_Desk_Booking_Connector_Skins::css_vars($skin, $ui_options, [
            'accent_color' => (string)$atts['accent_color'],
        ]) . $this->promotion_highlight_style($atts);
        $brand_name = sanitize_text_field((string)($atts['brand_name'] ?: $ui_options['brand_name']));

        return sprintf(
            '<div class="duo-desk-booking duo-desk-promotions" style="%12$s" data-module="promotions" data-skin="%13$s" data-instance="%1$s" data-limit="%2$d" data-source="%3$s" data-status="%4$s" data-services="%5$s" data-categories="%6$s" data-layout="%7$s" data-cta-text="%8$s" data-empty-text="%9$s" data-brand-name="%14$s" data-currency="%15$s" data-language="%16$s" data-fallback-service-image="%10$s" data-fallback-category-image="%11$s" data-simulate-highlight="%19$s" %18$s><div class="ddb-loading">%17$s</div></div>',
            esc_attr($instance_key),
            max(1, min(48, (int)$atts['limit'])),
            esc_attr(sanitize_key((string)$atts['source'])),
            esc_attr(sanitize_key((string)$atts['status'])),
            esc_attr((string)$atts['services']),
            esc_attr((string)$atts['categories']),
            esc_attr(sanitize_key((string)$atts['layout'])),
            esc_attr((string)$atts['cta_text']),
            esc_attr((string)$atts['empty_text']),
            esc_url($ui_options['fallback_service_image']),
            esc_url($ui_options['fallback_category_image']),
            esc_attr($style),
            esc_attr($skin_key),
            esc_attr($brand_name),
            esc_attr((string)$ui_options['currency']),
            esc_attr((string)$ui_options['language']),
            esc_html__('Loading promotions...', 'duo-desk-booking'),
            $this->promotion_swiper_attrs($atts),
            esc_attr(!empty($atts['simulate_highlight']) && in_array((string)$atts['simulate_highlight'], ['1', 'yes', 'true'], true) ? '1' : '0')
        );
    }

    public function handle_proxy_request(WP_REST_Request $request) {
        $endpoint = sanitize_key((string)$request['endpoint']);
        if (!in_array($endpoint, Duo_Desk_Booking_Connector_Config::READ_ENDPOINTS, true) && !in_array($endpoint, Duo_Desk_Booking_Connector_Config::WRITE_ENDPOINTS, true)) {
            return new WP_Error('duo_desk_booking_endpoint_not_allowed', __('This booking endpoint is not allowed.', 'duo-desk-booking'), ['status' => 400]);
        }

        $params = $this->request_params($request);
        $instance_key = sanitize_key((string)($params['instance'] ?? ''));
        unset($params['instance']);

        $instance = Duo_Desk_Booking_Connector_Config::get_instance($instance_key);
        if (!$instance) {
            return new WP_Error('duo_desk_booking_unknown_instance', __('Unknown booking instance.', 'duo-desk-booking'), ['status' => 404]);
        }

        if (in_array($endpoint, Duo_Desk_Booking_Connector_Config::WRITE_ENDPOINTS, true) && !$this->rate_limit_allows($endpoint, $instance_key)) {
            return new WP_Error('duo_desk_booking_rate_limited', __('Too many booking requests. Please try again shortly.', 'duo-desk-booking'), ['status' => 429]);
        }

        if (in_array($endpoint, Duo_Desk_Booking_Connector_Config::READ_ENDPOINTS, true)) {
            $cached = $this->read_cache($endpoint, $instance, $params);
            if ($cached !== false) {
                return rest_ensure_response($cached);
            }
        }

        $response = Duo_Desk_Booking_Connector_Config::client_for_instance($instance)->post($endpoint, $params);
        if (is_wp_error($response)) {
            return $response;
        }

        if (in_array($endpoint, Duo_Desk_Booking_Connector_Config::READ_ENDPOINTS, true)) {
            $this->write_cache($endpoint, $instance, $params, $response);
        }

        return rest_ensure_response($response);
    }

    private function enqueue_frontend_assets(string $skin_key): void {
        wp_enqueue_style($this->plugin_name . '-core');
        wp_enqueue_script($this->plugin_name . '-core');

        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize($skin_key);
        if (empty($this->enqueued_skins[$skin_key])) {
            wp_enqueue_style($this->plugin_name . '-skin-' . $skin_key);
            wp_enqueue_script($this->plugin_name . '-skin-' . $skin_key);
            $this->enqueued_skins[$skin_key] = true;
        }

        if ($this->core_assets_enqueued) {
            return;
        }

        wp_localize_script($this->plugin_name . '-core', 'DuoDeskBooking', [
            'restUrl' => esc_url_raw(rest_url(Duo_Desk_Booking_Connector_Config::REST_NAMESPACE . '/proxy/')),
            'labels' => [
                'chooseService' => __('Choose at least one service.', 'duo-desk-booking'),
                'chooseSlot' => __('Choose an appointment time.', 'duo-desk-booking'),
                'bookingSuccess' => __('Your appointment request was sent.', 'duo-desk-booking'),
                'networkError' => __('A network error occurred. Please try again.', 'duo-desk-booking'),
                'searchLabel' => __('Suche', 'duo-desk-booking'),
                'searchPlaceholder' => __('Leistung oder Kategorie suchen', 'duo-desk-booking'),
                'continue' => __('Weiter', 'duo-desk-booking'),
                'allCategories' => __('Alle', 'duo-desk-booking'),
                'popular' => __('Beliebt', 'duo-desk-booking'),
                'popularServices' => __('Beliebte Leistungen', 'duo-desk-booking'),
                'uncategorized' => __('Weitere', 'duo-desk-booking'),
                'selectedServices' => __('Ausgewaehlt', 'duo-desk-booking'),
                'noServicesFound' => __('Keine passenden Leistungen gefunden.', 'duo-desk-booking'),
                'serviceSingular' => __('Leistung', 'duo-desk-booking'),
                'servicePlural' => __('Leistungen', 'duo-desk-booking'),
                'categoriesAvailable' => __('Kategorien verfuegbar', 'duo-desk-booking'),
                'resultSingular' => __('Treffer', 'duo-desk-booking'),
                'resultPlural' => __('Treffer', 'duo-desk-booking'),
                'nextFree' => __('Naechster freier Termin', 'duo-desk-booking'),
                'earliestAppointment' => __('Fruehester Termin', 'duo-desk-booking'),
                'earliestHint' => __('Berechnet aus deiner Auswahl', 'duo-desk-booking'),
                'earliestSearching' => __('Wird gesucht...', 'duo-desk-booking'),
                'noEarliestSlot' => __('In den naechsten Tagen wurde kein Termin gefunden.', 'duo-desk-booking'),
                'searchAppointments' => __('Termine suchen', 'duo-desk-booking'),
                'noSlotsLoaded' => __('Noch keine Zeiten geladen.', 'duo-desk-booking'),
                'products' => __('Passend zu deiner Buchung', 'duo-desk-booking'),
                'contact' => __('Deine Kontaktdaten', 'duo-desk-booking'),
                'confirm' => __('Pruefen und buchen', 'duo-desk-booking'),
                'bookNow' => __('Termin buchen', 'duo-desk-booking'),
                'promotions' => __('Aktionen', 'duo-desk-booking'),
                'promotionEmpty' => __('No promotions are available right now.', 'duo-desk-booking'),
            ],
        ]);
        $this->core_assets_enqueued = true;
    }

    public static function promotion_highlight_style(array $settings): string {
        $map = [
            'highlight_background' => '--ddb-promo-highlight-bg',
            'highlight_text' => '--ddb-promo-highlight-text',
            'highlight_accent' => '--ddb-promo-highlight-accent',
            'highlight_border' => '--ddb-promo-highlight-border',
        ];
        $style = '';
        foreach ($map as $key => $css_var) {
            $value = (string)($settings[$key] ?? '');
            if ($value === '') {
                continue;
            }
            $color = sanitize_hex_color($value);
            if (!$color) {
                continue;
            }
            $style .= $css_var . ':' . $color . ';';
        }

        return $style;
    }

    public static function promotion_swiper_attrs(array $settings): string {
        $display = sanitize_key((string)($settings['display'] ?? $settings['promotion_display'] ?? 'carousel'));
        if (!in_array($display, ['carousel', 'slider'], true)) {
            $display = 'carousel';
        }

        $attrs = [
            'data-swiper' => '1',
            'data-display' => $display,
            'data-slides-desktop' => self::float_attr($settings['slides_desktop'] ?? $settings['slides_per_view'] ?? ($display === 'slider' ? 1 : 3), 0.5, 8),
            'data-slides-tablet' => self::float_attr($settings['slides_tablet'] ?? $settings['slides_per_view_tablet'] ?? ($display === 'slider' ? 1 : 2), 0.5, 8),
            'data-slides-mobile' => self::float_attr($settings['slides_mobile'] ?? $settings['slides_per_view_mobile'] ?? ($display === 'slider' ? 1 : 1.1), 0.5, 8),
            'data-space-desktop' => self::int_attr($settings['space_desktop'] ?? self::slider_size($settings['space_between'] ?? null, 24), 0, 120),
            'data-space-tablet' => self::int_attr($settings['space_tablet'] ?? self::slider_size($settings['space_between_tablet'] ?? null, 18), 0, 120),
            'data-space-mobile' => self::int_attr($settings['space_mobile'] ?? self::slider_size($settings['space_between_mobile'] ?? null, 14), 0, 120),
            'data-autoplay' => self::bool_attr($settings['autoplay'] ?? false),
            'data-autoplay-delay' => self::int_attr($settings['autoplay_delay'] ?? 4500, 1000, 20000),
            'data-autoplay-pause' => self::bool_attr($settings['autoplay_pause'] ?? true),
            'data-loop' => self::bool_attr($settings['loop'] ?? false),
            'data-speed' => self::int_attr($settings['speed'] ?? 450, 100, 3000),
            'data-arrows' => self::bool_attr($settings['arrows'] ?? true),
            'data-pagination' => self::bool_attr($settings['pagination'] ?? true),
            'data-pagination-type' => sanitize_key((string)($settings['pagination_type'] ?? 'bullets')),
            'data-scrollbar' => self::bool_attr($settings['scrollbar'] ?? false),
            'data-centered' => self::bool_attr($settings['centered'] ?? false),
            'data-grab-cursor' => self::bool_attr($settings['grab_cursor'] ?? true),
            'data-auto-height' => self::bool_attr($settings['auto_height'] ?? false),
        ];

        $html = [];
        foreach ($attrs as $name => $value) {
            $html[] = $name . '="' . esc_attr((string)$value) . '"';
        }

        return implode(' ', $html);
    }

    private static function bool_attr($value): string {
        return in_array($value, [true, 1, '1', 'true', 'yes', 'on'], true) ? '1' : '0';
    }

    private static function float_attr($value, float $min, float $max): string {
        $number = (float)$value;
        if ($number < $min) {
            $number = $min;
        }
        if ($number > $max) {
            $number = $max;
        }

        return rtrim(rtrim(number_format($number, 2, '.', ''), '0'), '.');
    }

    private static function int_attr($value, int $min, int $max): string {
        $number = (int)$value;
        return (string)max($min, min($max, $number));
    }

    private static function slider_size($value, int $fallback): int {
        if (is_array($value)) {
            return (int)($value['size'] ?? $fallback);
        }

        return (int)($value ?: $fallback);
    }

    private function render_missing_instance_notice(string $instance_key): string {
        if (current_user_can('manage_options')) {
            return '<div class="duo-desk-booking-notice">' . esc_html(sprintf(__('Duo Desk booking instance "%s" is not configured.', 'duo-desk-booking'), $instance_key)) . '</div>';
        }

        return '';
    }

    private function skin_template(string $skin_key): string {
        $skin_key = Duo_Desk_Booking_Connector_Skins::sanitize($skin_key);
        $path = DUO_DESK_BOOKING_CONNECTOR_PATH . 'public/skins/' . $skin_key . '/template.html';
        if (!is_readable($path)) {
            return '';
        }

        $template = file_get_contents($path);
        return is_string($template) ? $template : '';
    }

    private function request_params(WP_REST_Request $request): array {
        $params = $request->get_json_params();
        if (!is_array($params) || empty($params)) {
            $params = $request->get_body_params();
        }
        if (!is_array($params)) {
            $params = [];
        }

        return $this->sanitize_request_array($params);
    }

    /**
     * Sanitizes a request array recursively while preserving nested payload shape.
     *
     * @param array $params Raw REST request parameters.
     * @return array Sanitized request parameters.
     */
    private function sanitize_request_array(array $params): array {
        $sanitized = [];

        foreach ($params as $key => $value) {
            $sanitized[sanitize_key((string)$key)] = $this->sanitize_request_value($value);
        }

        return $sanitized;
    }

    /**
     * Sanitizes a single request value.
     *
     * @param mixed $value Raw request value.
     * @return mixed Sanitized scalar or nested array.
     */
    private function sanitize_request_value($value) {
        if (is_array($value)) {
            return $this->sanitize_request_array($value);
        }

        if (is_scalar($value) || $value === null) {
            return sanitize_text_field(wp_unslash((string)$value));
        }

        return '';
    }

    private function rate_limit_allows(string $endpoint, string $instance_key): bool {
        $remote_addr = isset($_SERVER['REMOTE_ADDR']) ? wp_unslash($_SERVER['REMOTE_ADDR']) : 'unknown';
        $remote_addr = is_scalar($remote_addr) ? (string)$remote_addr : 'unknown';
        $ip = preg_replace('/[^0-9a-fA-F:.]/', '', $remote_addr) ?: 'unknown';
        $key = 'ddb_rate_' . md5($endpoint . '|' . $instance_key . '|' . $ip);
        $count = (int)get_transient($key);
        if ($count >= 20) {
            return false;
        }
        set_transient($key, $count + 1, MINUTE_IN_SECONDS * 10);
        return true;
    }

    private function read_cache(string $endpoint, array $instance, array $params) {
        $ttl = (int)($instance['cache_ttl'] ?? 60);
        if ($ttl <= 0) {
            return false;
        }

        return get_transient($this->cache_key($endpoint, (string)$instance['key'], $params));
    }

    private function write_cache(string $endpoint, array $instance, array $params, array $response): void {
        $ttl = (int)($instance['cache_ttl'] ?? 60);
        if ($ttl <= 0) {
            return;
        }

        set_transient($this->cache_key($endpoint, (string)$instance['key'], $params), $response, $ttl);
    }

    private function cache_key(string $endpoint, string $instance_key, array $params): string {
        ksort($params);
        return 'ddb_v2_' . md5($endpoint . '|' . $instance_key . '|' . wp_json_encode($params));
    }
}
