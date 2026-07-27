<?php

defined('ABSPATH') || exit;

abstract class Duo_Desk_Elementor_Booking_Base_Widget extends \Elementor\Widget_Base {
    protected function asset_base_handle(): string {
        return 'duo-desk-booking-connector';
    }

    public function get_script_depends(): array {
        $handle = $this->asset_base_handle();
        $depends = ['swiper', $handle . '-core'];
        foreach (array_keys(Duo_Desk_Booking_Connector_Skins::all()) as $skin_key) {
            $depends[] = $handle . '-skin-' . $skin_key;
        }

        return $depends;
    }

    public function get_style_depends(): array {
        $handle = $this->asset_base_handle();
        $depends = ['swiper', $handle . '-core'];
        foreach (array_keys(Duo_Desk_Booking_Connector_Skins::all()) as $skin_key) {
            $depends[] = $handle . '-skin-' . $skin_key;
        }

        return $depends;
    }

    protected function instance_options(): array {
        return Duo_Desk_Booking_Connector_Config::elementor_instance_options();
    }

    protected function register_instance_control(): void {
        $options = $this->instance_options();
        $this->add_control('instance', [
            'label' => __('Booking instance', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => $options,
            'default' => array_key_first($options),
        ]);
    }

    protected function register_skin_control(): void {
        $this->add_control('skin', [
            'label' => __('Skin', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => Duo_Desk_Booking_Connector_Config::elementor_skin_options(),
            'default' => Duo_Desk_Booking_Connector_Skins::DEFAULT_SKIN,
        ]);
    }

    protected function register_widget_width_control(string $selector): void {
        $this->start_controls_section('layout_style', [
            'label' => __('Layout', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
        ]);

        $this->add_responsive_control('widget_width', [
            'label' => __('Widget width', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['%', 'px', 'vw'],
            'range' => [
                '%' => [
                    'min' => 10,
                    'max' => 100,
                ],
                'px' => [
                    'min' => 240,
                    'max' => 1920,
                    'step' => 10,
                ],
                'vw' => [
                    'min' => 10,
                    'max' => 100,
                ],
            ],
            'default' => [
                'unit' => '%',
                'size' => 100,
            ],
            'tablet_default' => [
                'unit' => '%',
                'size' => 100,
            ],
            'mobile_default' => [
                'unit' => '%',
                'size' => 100,
            ],
            'selectors' => [
                $selector => 'width: {{SIZE}}{{UNIT}};',
            ],
        ]);

        $this->end_controls_section();
    }

    protected function url_setting($value): string {
        if (is_array($value)) {
            return (string)($value['url'] ?? '');
        }
        return (string)$value;
    }
}

final class Duo_Desk_Elementor_Booking_Widget extends Duo_Desk_Elementor_Booking_Base_Widget {
    public function get_name(): string {
        return 'duo_desk_booking';
    }

    public function get_title(): string {
        return __('Duo Desk Booking', 'duo-desk-booking');
    }

    public function get_icon(): string {
        return 'eicon-calendar';
    }

    public function get_categories(): array {
        return ['duo-desk'];
    }

    protected function register_controls(): void {
        $this->start_controls_section('content', ['label' => __('Booking', 'duo-desk-booking')]);
        $this->register_instance_control();
        $this->register_skin_control();
        $this->add_control('services', [
            'label' => __('Preselected services', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => '1,2,3',
        ]);
        $this->add_control('staff', [
            'label' => __('Staff filter', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => '4',
        ]);
        $this->add_control('categories', [
            'label' => __('Category filter', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => 'Hair, Nails',
        ]);
        $this->add_control('accent_color', [
            'label' => __('Accent color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
        ]);
        $this->add_control('privacy_url', [
            'label' => __('Privacy policy URL', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::URL,
            'placeholder' => 'https://example.com/datenschutz',
            'show_external' => false,
        ]);
        $this->add_control('terms_url', [
            'label' => __('Terms / booking conditions URL', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::URL,
            'placeholder' => 'https://example.com/agb',
            'show_external' => false,
        ]);
        $this->end_controls_section();

        $this->register_widget_width_control('{{WRAPPER}}.elementor-widget-duo_desk_booking');
        $this->register_booking_height_controls();
    }

    private function register_booking_height_controls(): void {
        $this->start_controls_section('booking_height_style', [
            'label' => __('Booking height', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
        ]);

        foreach ([
            'booking_height_desktop' => __('Desktop height', 'duo-desk-booking'),
            'booking_height_laptop' => __('Laptop height', 'duo-desk-booking'),
            'booking_height_tablet' => __('Tablet height', 'duo-desk-booking'),
            'booking_height_mobile' => __('Mobile height', 'duo-desk-booking'),
        ] as $key => $label) {
            $this->add_control($key, [
                'label' => $label,
                'type' => \Elementor\Controls_Manager::NUMBER,
                'min' => 420,
                'max' => 1400,
                'step' => 10,
                'placeholder' => __('Use global setting', 'duo-desk-booking'),
            ]);
        }

        $this->end_controls_section();
    }

    protected function render(): void {
        $settings = $this->get_settings_for_display();
        $privacy_url = $this->url_setting($settings['privacy_url'] ?? '');
        $terms_url = $this->url_setting($settings['terms_url'] ?? '');
        echo do_shortcode(sprintf(
            '[duo_desk_booking instance="%s" skin="%s" services="%s" staff="%s" categories="%s" accent_color="%s" privacy_url="%s" terms_url="%s" booking_height_desktop="%d" booking_height_laptop="%d" booking_height_tablet="%d" booking_height_mobile="%d"]',
            esc_attr((string)($settings['instance'] ?? '')),
            esc_attr((string)($settings['skin'] ?? '')),
            esc_attr((string)($settings['services'] ?? '')),
            esc_attr((string)($settings['staff'] ?? '')),
            esc_attr((string)($settings['categories'] ?? '')),
            esc_attr((string)($settings['accent_color'] ?? '')),
            esc_attr($privacy_url),
            esc_attr($terms_url),
            absint($settings['booking_height_desktop'] ?? 0),
            absint($settings['booking_height_laptop'] ?? 0),
            absint($settings['booking_height_tablet'] ?? 0),
            absint($settings['booking_height_mobile'] ?? 0)
        ));
    }
}

final class Duo_Desk_Elementor_Last_Minute_Widget extends Duo_Desk_Elementor_Booking_Base_Widget {
    public function get_name(): string {
        return 'duo_desk_last_minute';
    }

    public function get_title(): string {
        return __('Duo Desk Last Minute', 'duo-desk-booking');
    }

    public function get_icon(): string {
        return 'eicon-countdown';
    }

    public function get_categories(): array {
        return ['duo-desk'];
    }

    protected function register_controls(): void {
        $this->start_controls_section('content', ['label' => __('Last Minute', 'duo-desk-booking')]);
        $this->register_instance_control();
        $this->register_skin_control();
        $this->add_control('services', [
            'label' => __('Service filter', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => '1,2,3',
        ]);
        $this->add_control('staff', [
            'label' => __('Staff filter', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => '4',
        ]);
        $this->add_control('limit', [
            'label' => __('Limit', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::NUMBER,
            'default' => 6,
            'min' => 1,
            'max' => 24,
        ]);
        $this->add_control('days', [
            'label' => __('Days ahead', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::NUMBER,
            'default' => 3,
            'min' => 1,
            'max' => 14,
        ]);
        $this->add_control('layout', [
            'label' => __('Layout', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'cards' => __('Cards', 'duo-desk-booking'),
                'compact' => __('Compact', 'duo-desk-booking'),
            ],
            'default' => 'cards',
        ]);
        $this->add_control('accent_color', [
            'label' => __('Accent color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
        ]);
        $this->add_control('cta_text', [
            'label' => __('CTA text', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'default' => __('Book this slot', 'duo-desk-booking'),
        ]);
        $this->add_control('empty_text', [
            'label' => __('Empty state text', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'default' => __('No last-minute slots are available right now.', 'duo-desk-booking'),
        ]);
        $this->end_controls_section();
    }

    protected function render(): void {
        $settings = $this->get_settings_for_display();
        echo do_shortcode(sprintf(
            '[duo_desk_last_minute instance="%s" skin="%s" services="%s" staff="%s" limit="%d" days="%d" layout="%s" accent_color="%s" cta_text="%s" empty_text="%s"]',
            esc_attr((string)($settings['instance'] ?? '')),
            esc_attr((string)($settings['skin'] ?? '')),
            esc_attr((string)($settings['services'] ?? '')),
            esc_attr((string)($settings['staff'] ?? '')),
            (int)($settings['limit'] ?? 6),
            (int)($settings['days'] ?? 3),
            esc_attr((string)($settings['layout'] ?? 'cards')),
            esc_attr((string)($settings['accent_color'] ?? '')),
            esc_attr((string)($settings['cta_text'] ?? '')),
            esc_attr((string)($settings['empty_text'] ?? ''))
        ));
    }
}

final class Duo_Desk_Elementor_Promotions_Widget extends Duo_Desk_Elementor_Booking_Base_Widget {
    public function get_name(): string {
        return 'duo_desk_promotions';
    }

    public function get_title(): string {
        return __('Duo Desk Promotions', 'duo-desk-booking');
    }

    public function get_icon(): string {
        return 'eicon-price-table';
    }

    public function get_categories(): array {
        return ['duo-desk'];
    }

    protected function register_controls(): void {
        $this->start_controls_section('content', ['label' => __('Promotions', 'duo-desk-booking')]);
        $this->register_instance_control();
        $this->register_skin_control();
        $this->add_control('render_mode', [
            'label' => __('Render mode', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'capcore_loop_item' => __('CapCore Loop Item', 'duo-desk-booking'),
                'elementor_loop_item' => __('Elementor Pro Loop Item', 'duo-desk-booking'),
                'fallback_cards' => __('Fallback cards', 'duo-desk-booking'),
            ],
            'default' => 'capcore_loop_item',
        ]);
        $this->add_control('capcore_template_id', [
            'label' => __('CapCore Loop Item', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => $this->capcore_loop_template_options(),
            'default' => '',
            'description' => __('Interner CapCore Layout-Typ "Loop Item". Funktioniert mit Elementor Free ueber Promotion-Shortcodes.', 'duo-desk-booking'),
        ]);
        $this->add_control('loop_template_id', [
            'label' => __('Elementor Pro Loop Item template', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => $this->loop_template_options(),
            'default' => '',
            'description' => __('Das ausgewaehlte Elementor Loop Item ist das Layout-Blueprint. DUO Desk liefert nur die Promotion-Daten.', 'duo-desk-booking'),
        ]);
        $this->add_control('loop_query_hint', [
            'type' => \Elementor\Controls_Manager::RAW_HTML,
            'raw' => __('Alternative fuer Elementor Pro Loop Grid: Query ID <code>duo_desk_promotions</code> verwenden. Ohne Pro: CapCore Loop Item anlegen und Shortcodes wie <code>[duo_desk_promotion_title]</code>, <code>[duo_desk_promotion_image]</code> und <code>[duo_desk_promotion_cta]</code> platzieren.', 'duo-desk-booking'),
            'content_classes' => 'elementor-panel-alert elementor-panel-alert-info',
        ]);
        $this->add_control('source', [
            'label' => __('Source', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'all' => __('Discounts and promo codes', 'duo-desk-booking'),
                'discount' => __('Discounts only', 'duo-desk-booking'),
                'voucher' => __('Promo codes only', 'duo-desk-booking'),
            ],
            'default' => 'all',
        ]);
        $this->add_control('status', [
            'label' => __('Status', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'active' => __('Active', 'duo-desk-booking'),
                'upcoming' => __('Upcoming', 'duo-desk-booking'),
                'expired' => __('Expired', 'duo-desk-booking'),
                'all' => __('All', 'duo-desk-booking'),
            ],
            'default' => 'active',
        ]);
        $this->add_control('services', [
            'label' => __('Service filter', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => '1,2,3',
        ]);
        $this->add_control('categories', [
            'label' => __('Category filter', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => '4,5',
        ]);
        $this->add_control('limit', [
            'label' => __('Limit', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::NUMBER,
            'default' => 6,
            'min' => 1,
            'max' => 48,
        ]);
        $this->add_control('layout', [
            'label' => __('Layout', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'cards' => __('Cards', 'duo-desk-booking'),
                'compact' => __('Compact', 'duo-desk-booking'),
            ],
            'default' => 'cards',
        ]);
        $this->add_control('accent_color', [
            'label' => __('Accent color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
        ]);
        $this->add_control('cta_text', [
            'label' => __('CTA text', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'default' => __('Book now', 'duo-desk-booking'),
        ]);
        $this->add_control('empty_text', [
            'label' => __('Empty state text', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'default' => __('No promotions are available right now.', 'duo-desk-booking'),
        ]);
        $this->end_controls_section();

        $this->start_controls_section('slider', ['label' => __('Slider', 'duo-desk-booking')]);
        $this->add_control('display', [
            'label' => __('Display', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'carousel' => __('Carousel', 'duo-desk-booking'),
                'slider' => __('Slider', 'duo-desk-booking'),
            ],
            'default' => 'carousel',
        ]);
        $this->add_responsive_control('slides_per_view', [
            'label' => __('Slides per view', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::NUMBER,
            'min' => 0.5,
            'max' => 8,
            'step' => 0.1,
            'default' => 3,
            'tablet_default' => 2,
            'mobile_default' => 1.1,
        ]);
        $this->add_responsive_control('space_between', [
            'label' => __('Space between', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px'],
            'range' => [
                'px' => [
                    'min' => 0,
                    'max' => 120,
                ],
            ],
            'default' => [
                'unit' => 'px',
                'size' => 24,
            ],
            'tablet_default' => [
                'unit' => 'px',
                'size' => 18,
            ],
            'mobile_default' => [
                'unit' => 'px',
                'size' => 14,
            ],
        ]);
        $this->add_control('loop', [
            'label' => __('Loop', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => '',
        ]);
        $this->add_control('autoplay', [
            'label' => __('Autoplay', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => '',
        ]);
        $this->add_control('autoplay_delay', [
            'label' => __('Autoplay delay', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::NUMBER,
            'default' => 4500,
            'min' => 1000,
            'max' => 20000,
            'step' => 100,
            'condition' => ['autoplay' => 'yes'],
        ]);
        $this->add_control('autoplay_pause', [
            'label' => __('Pause on hover', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => 'yes',
            'condition' => ['autoplay' => 'yes'],
        ]);
        $this->add_control('speed', [
            'label' => __('Speed', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::NUMBER,
            'default' => 450,
            'min' => 100,
            'max' => 3000,
            'step' => 50,
        ]);
        $this->add_control('arrows', [
            'label' => __('Arrows', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => 'yes',
        ]);
        $this->add_control('pagination', [
            'label' => __('Pagination', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => 'yes',
        ]);
        $this->add_control('pagination_type', [
            'label' => __('Pagination type', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'bullets' => __('Bullets', 'duo-desk-booking'),
                'fraction' => __('Fraction', 'duo-desk-booking'),
                'progressbar' => __('Progress bar', 'duo-desk-booking'),
            ],
            'default' => 'bullets',
            'condition' => ['pagination' => 'yes'],
        ]);
        $this->add_control('scrollbar', [
            'label' => __('Scrollbar', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => '',
        ]);
        $this->add_control('centered', [
            'label' => __('Centered slides', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => '',
        ]);
        $this->add_control('grab_cursor', [
            'label' => __('Grab cursor', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => 'yes',
        ]);
        $this->add_control('auto_height', [
            'label' => __('Auto height', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => '',
        ]);
        $this->end_controls_section();

        $this->start_controls_section('highlight_style', [
            'label' => __('Highlight', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
        ]);
        $this->add_control('simulate_highlight', [
            'label' => __('Simulate highlight in editor', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'yes',
            'default' => '',
            'description' => __('Shows the first item as highlighted while editing, even when the API item is not marked as highlight.', 'duo-desk-booking'),
        ]);
        $this->add_control('highlight_background', [
            'label' => __('Highlight background', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'default' => '#FFF3D6',
        ]);
        $this->add_control('highlight_text', [
            'label' => __('Highlight text', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'default' => '#2B1B0F',
        ]);
        $this->add_control('highlight_accent', [
            'label' => __('Highlight accent', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'default' => '#B7791F',
        ]);
        $this->add_control('highlight_border', [
            'label' => __('Highlight border', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'default' => '#F0C66B',
        ]);
        $this->end_controls_section();
    }

    protected function render(): void {
        $settings = $this->get_settings_for_display();
        $render_mode = (string)($settings['render_mode'] ?? 'capcore_loop_item');
        if ($render_mode !== 'fallback_cards') {
            $this->render_loop_items($settings, $render_mode);
            return;
        }

        echo do_shortcode(sprintf(
            '[duo_desk_promotions instance="%s" skin="%s" source="%s" status="%s" services="%s" categories="%s" limit="%d" layout="%s" display="%s" slides_desktop="%s" slides_tablet="%s" slides_mobile="%s" space_desktop="%s" space_tablet="%s" space_mobile="%s" autoplay="%s" autoplay_delay="%s" autoplay_pause="%s" loop="%s" speed="%s" arrows="%s" pagination="%s" pagination_type="%s" scrollbar="%s" centered="%s" grab_cursor="%s" auto_height="%s" simulate_highlight="%s" highlight_background="%s" highlight_text="%s" highlight_accent="%s" highlight_border="%s" accent_color="%s" cta_text="%s" empty_text="%s"]',
            esc_attr((string)($settings['instance'] ?? '')),
            esc_attr((string)($settings['skin'] ?? '')),
            esc_attr((string)($settings['source'] ?? 'all')),
            esc_attr((string)($settings['status'] ?? 'active')),
            esc_attr((string)($settings['services'] ?? '')),
            esc_attr((string)($settings['categories'] ?? '')),
            (int)($settings['limit'] ?? 6),
            esc_attr((string)($settings['layout'] ?? 'cards')),
            esc_attr((string)($settings['display'] ?? 'carousel')),
            esc_attr((string)($settings['slides_per_view'] ?? '3')),
            esc_attr((string)($settings['slides_per_view_tablet'] ?? '2')),
            esc_attr((string)($settings['slides_per_view_mobile'] ?? '1.1')),
            esc_attr((string)($this->slider_size($settings['space_between'] ?? [], 24))),
            esc_attr((string)($this->slider_size($settings['space_between_tablet'] ?? [], 18))),
            esc_attr((string)($this->slider_size($settings['space_between_mobile'] ?? [], 14))),
            esc_attr(!empty($settings['autoplay']) && $settings['autoplay'] === 'yes' ? '1' : '0'),
            esc_attr((string)($settings['autoplay_delay'] ?? '4500')),
            esc_attr(!empty($settings['autoplay_pause']) && $settings['autoplay_pause'] === 'yes' ? '1' : '0'),
            esc_attr(!empty($settings['loop']) && $settings['loop'] === 'yes' ? '1' : '0'),
            esc_attr((string)($settings['speed'] ?? '450')),
            esc_attr(!empty($settings['arrows']) && $settings['arrows'] === 'yes' ? '1' : '0'),
            esc_attr(!empty($settings['pagination']) && $settings['pagination'] === 'yes' ? '1' : '0'),
            esc_attr((string)($settings['pagination_type'] ?? 'bullets')),
            esc_attr(!empty($settings['scrollbar']) && $settings['scrollbar'] === 'yes' ? '1' : '0'),
            esc_attr(!empty($settings['centered']) && $settings['centered'] === 'yes' ? '1' : '0'),
            esc_attr(!empty($settings['grab_cursor']) && $settings['grab_cursor'] === 'yes' ? '1' : '0'),
            esc_attr(!empty($settings['auto_height']) && $settings['auto_height'] === 'yes' ? '1' : '0'),
            esc_attr(!empty($settings['simulate_highlight']) && $settings['simulate_highlight'] === 'yes' ? '1' : '0'),
            esc_attr((string)($settings['highlight_background'] ?? '')),
            esc_attr((string)($settings['highlight_text'] ?? '')),
            esc_attr((string)($settings['highlight_accent'] ?? '')),
            esc_attr((string)($settings['highlight_border'] ?? '')),
            esc_attr((string)($settings['accent_color'] ?? '')),
            esc_attr((string)($settings['cta_text'] ?? '')),
            esc_attr((string)($settings['empty_text'] ?? ''))
        ));
    }

    private function render_loop_items(array $settings, string $render_mode): void {
        $is_capcore = $render_mode !== 'elementor_loop_item';
        $template_id = $is_capcore ? absint($settings['capcore_template_id'] ?? 0) : absint($settings['loop_template_id'] ?? 0);
        if (!$template_id || !class_exists('\Elementor\Plugin')) {
            if (class_exists('\Elementor\Plugin') && \Elementor\Plugin::$instance->editor->is_edit_mode()) {
                echo '<div class="duo-desk-booking-notice">' . esc_html__('Bitte ein Loop Item Template fuer die Duo Desk Promotions auswaehlen.', 'duo-desk-booking') . '</div>';
            }
            return;
        }

        $instance = sanitize_key((string)($settings['instance'] ?? ''));
        $promotions = (new Duo_Desk_Booking_Connector_Promotions())->promotions_for_display($instance, [
            'source' => sanitize_key((string)($settings['source'] ?? 'all')),
            'status' => sanitize_key((string)($settings['status'] ?? 'active')),
            'limit' => max(1, min(48, (int)($settings['limit'] ?? 6))),
            'service_ids' => sanitize_text_field((string)($settings['services'] ?? '')),
            'category_ids' => sanitize_text_field((string)($settings['categories'] ?? '')),
        ]);

        if (empty($promotions)) {
            $empty_text = (string)($settings['empty_text'] ?? __('No promotions are available right now.', 'duo-desk-booking'));
            echo '<div class="duo-desk-booking duo-desk-promotions-loop-empty">' . esc_html($empty_text) . '</div>';
            return;
        }

        $highlight_style = Duo_Desk_Booking_Connector_Public::promotion_highlight_style($settings);
        echo '<div class="duo-desk-promotions-loop ddb-promo-carousel" style="' . esc_attr($highlight_style) . '" data-instance="' . esc_attr($instance) . '" ' . Duo_Desk_Booking_Connector_Public::promotion_swiper_attrs($settings) . '>';
        echo '<div class="swiper ddb-promo-swiper"><div class="swiper-wrapper">';
        global $post;
        $previous_post = $post;
        foreach ($promotions as $index => $promotion_post) {
            $post = $promotion_post;
            setup_postdata($post);
            $promotion = Duo_Desk_Booking_Connector_Promotions::promotion_for_post((int)$post->ID);
            Duo_Desk_Booking_Connector_Promotions::set_current_promotion($promotion);
            $is_highlight = !empty($promotion['is_highlight']) && $promotion['is_highlight'] === '1';
            if (!$is_highlight && $index === 0 && !empty($settings['simulate_highlight']) && $settings['simulate_highlight'] === 'yes' && class_exists('\Elementor\Plugin') && \Elementor\Plugin::$instance->editor->is_edit_mode()) {
                $is_highlight = true;
            }
            echo '<div class="swiper-slide duo-desk-promotions-loop__item' . ($is_highlight ? ' is-highlight' : '') . '" data-highlight="' . ($is_highlight ? '1' : '0') . '">';
            echo $this->render_template_content($template_id);
            echo '</div>';
            Duo_Desk_Booking_Connector_Promotions::clear_current_promotion();
        }
        $post = $previous_post;
        wp_reset_postdata();
        echo '</div></div>';
        echo '<button type="button" class="ddb-promo-nav ddb-promo-prev" aria-label="' . esc_attr__('Previous promotion', 'duo-desk-booking') . '"></button>';
        echo '<button type="button" class="ddb-promo-nav ddb-promo-next" aria-label="' . esc_attr__('Next promotion', 'duo-desk-booking') . '"></button>';
        echo '<div class="ddb-promo-pagination"></div>';
        echo '<div class="ddb-promo-scrollbar"></div>';
        echo '</div>';
    }

    private function render_template_content(int $template_id): string {
        if (class_exists('\Elementor\Plugin')) {
            $content = \Elementor\Plugin::$instance->frontend->get_builder_content_for_display($template_id, true);
            if (is_string($content) && $content !== '') {
                return $content;
            }
        }

        $template = get_post($template_id);
        if (!$template) {
            return '';
        }

        return apply_filters('the_content', $template->post_content);
    }

    private function loop_template_options(): array {
        $options = ['' => __('Select Loop Item', 'duo-desk-booking')];
        $templates = get_posts([
            'post_type' => 'elementor_library',
            'post_status' => ['publish', 'draft'],
            'posts_per_page' => 200,
            'orderby' => 'title',
            'order' => 'ASC',
            'meta_query' => [
                [
                    'key' => '_elementor_template_type',
                    'value' => 'loop-item',
                ],
            ],
        ]);

        foreach ($templates as $template) {
            $options[(string)$template->ID] = $template->post_title ?: sprintf(__('Loop Item #%d', 'duo-desk-booking'), (int)$template->ID);
        }

        return $options;
    }

    private function capcore_loop_template_options(): array {
        $options = ['' => __('Select CapCore Loop Item', 'duo-desk-booking')];
        $templates = get_posts([
            'post_type' => 'capcore_layout',
            'post_status' => ['publish', 'draft'],
            'posts_per_page' => 200,
            'orderby' => 'title',
            'order' => 'ASC',
            'meta_query' => [
                [
                    'key' => '_capcore_layout_type',
                    'value' => 'loop_item',
                ],
            ],
        ]);

        foreach ($templates as $template) {
            $options[(string)$template->ID] = $template->post_title ?: sprintf(__('CapCore Loop Item #%d', 'duo-desk-booking'), (int)$template->ID);
        }

        return $options;
    }

    private function slider_size($value, int $fallback): int {
        if (is_array($value)) {
            return (int)($value['size'] ?? $fallback);
        }

        return (int)($value ?: $fallback);
    }
}

final class Duo_Desk_Elementor_Promotion_Widget_Context {
    public static function should_show_in_panel(): bool {
        if (!is_admin()) {
            return false;
        }

        $post_id = self::current_editor_post_id();
        if ($post_id > 0) {
            return self::is_capcore_loop_item($post_id);
        }

        return self::request_key('layout_type', '') === 'loop_item';
    }

    private static function current_editor_post_id(): int {
        foreach (['post', 'post_id', 'editor_post_id', 'initial_document_id'] as $key) {
            if (isset($_REQUEST[$key])) {
                $post_id = wp_unslash($_REQUEST[$key]);
                return is_scalar($post_id) ? absint($post_id) : 0;
            }
        }

        if (!empty($_REQUEST['actions'])) {
            $raw_actions = wp_unslash($_REQUEST['actions']);
            $actions = is_scalar($raw_actions) ? json_decode((string)$raw_actions, true) : null;
            if (is_array($actions)) {
                $post_id = self::post_id_from_elementor_actions($actions);
                if ($post_id > 0) {
                    return $post_id;
                }
            }
        }

        return 0;
    }

    private static function post_id_from_elementor_actions(array $actions): int {
        foreach ($actions as $action) {
            if (!is_array($action)) {
                continue;
            }

            foreach (['editor_post_id', 'post_id', 'document_id', 'id'] as $key) {
                if (isset($action[$key])) {
                    $post_id = absint($action[$key]);
                    if ($post_id > 0) {
                        return $post_id;
                    }
                }
            }

            foreach (['data', 'settings', 'config'] as $key) {
                if (isset($action[$key]) && is_array($action[$key])) {
                    $post_id = self::post_id_from_elementor_actions($action[$key]);
                    if ($post_id > 0) {
                        return $post_id;
                    }
                }
            }
        }

        return 0;
    }

    private static function is_capcore_loop_item(int $post_id): bool {
        if (get_post_type($post_id) !== 'capcore_layout') {
            return false;
        }

        $layout_type = (string)get_post_meta($post_id, '_capcore_layout_type', true);
        if ($layout_type === 'loop_item') {
            return true;
        }

        return self::request_key('layout_type', '') === 'loop_item';
    }

    private static function request_key(string $key, string $fallback): string {
        $value = isset($_REQUEST[$key]) ? wp_unslash($_REQUEST[$key]) : $fallback;
        if (!is_scalar($value)) {
            $value = $fallback;
        }

        return sanitize_key((string)$value);
    }
}

abstract class Duo_Desk_Elementor_Promotion_Field_Widget extends \Elementor\Widget_Base {
    public function get_categories(): array {
        return ['duo-desk'];
    }

    public function show_in_panel() {
        return true;
    }

    public function get_keywords(): array {
        return ['duo desk', 'promotion', 'rabatt', 'aktion', 'capcore'];
    }

    protected function promotion(): array {
        if (!class_exists('Duo_Desk_Booking_Connector_Promotions')) {
            return [];
        }

        return Duo_Desk_Booking_Connector_Promotions::current_promotion();
    }

    protected function promotion_services(): array {
        $promotion = $this->promotion();
        $services = (array)($promotion['services'] ?? []);

        return array_values(array_filter($services, static function ($service): bool {
            return is_array($service) && !empty($service['title']);
        }));
    }

    protected function promotion_value(string $field): string {
        $promotion = $this->promotion();
        $field = sanitize_key($field);
        if ($field === 'discount') {
            $field = 'discount_label';
        }
        if ($field === 'image') {
            $field = 'image_url';
        }
        if ($field === 'service' || $field === 'services') {
            $field = 'service_label';
        }
        if (in_array($field, ['first_service_title', 'first_service_category', 'first_service_price', 'first_service_duration'], true)) {
            $services = (array)($promotion['services'] ?? []);
            $first_service = is_array($services[0] ?? null) ? $services[0] : [];
            if ($field === 'first_service_title') {
                return (string)($first_service['title'] ?? '');
            }
            if ($field === 'first_service_category') {
                return (string)($first_service['category_title'] ?? '');
            }
            if ($field === 'first_service_price') {
                return isset($first_service['price']) ? (string)$first_service['price'] : '';
            }
            if ($field === 'first_service_duration') {
                return isset($first_service['duration']) ? (string)$first_service['duration'] : '';
            }
        }

        return (string)($promotion[$field] ?? '');
    }

    protected function promotion_cta_hash(): string {
        $promotion = $this->promotion();
        $url = (string)($promotion['cta_url'] ?? '');
        if (strpos($url, '#duo-desk-promotion=') === 0) {
            return $url;
        }

        $payload = rawurlencode(wp_json_encode([
            'instance' => $this->request_key('ddb_instance', Duo_Desk_Booking_Connector_Config::default_instance_key()),
            'prefill' => $promotion['prefill'] ?? ($promotion['raw']['prefill'] ?? []),
        ]));

        return '#duo-desk-promotion=' . $payload;
    }

    protected function request_key(string $key, string $fallback): string {
        $value = isset($_GET[$key]) ? wp_unslash($_GET[$key]) : $fallback;
        if (!is_scalar($value)) {
            $value = $fallback;
        }

        return sanitize_key((string)$value);
    }

    protected function is_edit_mode(): bool {
        return class_exists('\Elementor\Plugin') && \Elementor\Plugin::$instance->editor->is_edit_mode();
    }
}

final class Duo_Desk_Elementor_Promotion_Text_Widget extends Duo_Desk_Elementor_Promotion_Field_Widget {
    public function get_name(): string {
        return 'duo_desk_promotion_text';
    }

    public function get_title(): string {
        return __('Duo Desk Promotion Text', 'duo-desk-booking');
    }

    public function get_icon(): string {
        return 'eicon-t-letter';
    }

    protected function register_controls(): void {
        $this->start_controls_section('content', [
            'label' => __('Promotion Field', 'duo-desk-booking'),
        ]);
        $this->add_control('field', [
            'label' => __('Field', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => $this->field_options(),
            'default' => 'title',
        ]);
        $this->add_control('html_tag', [
            'label' => __('HTML tag', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'div' => 'div',
                'span' => 'span',
                'p' => 'p',
                'h2' => 'h2',
                'h3' => 'h3',
                'h4' => 'h4',
            ],
            'default' => 'div',
        ]);
        $this->add_control('fallback_text', [
            'label' => __('Fallback text', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'placeholder' => __('Optional static fallback', 'duo-desk-booking'),
        ]);
        $this->end_controls_section();

        $this->start_controls_section('style', [
            'label' => __('Style', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
        ]);
        $this->add_responsive_control('align', [
            'label' => __('Alignment', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::CHOOSE,
            'options' => [
                'left' => [
                    'title' => __('Left', 'duo-desk-booking'),
                    'icon' => 'eicon-text-align-left',
                ],
                'center' => [
                    'title' => __('Center', 'duo-desk-booking'),
                    'icon' => 'eicon-text-align-center',
                ],
                'right' => [
                    'title' => __('Right', 'duo-desk-booking'),
                    'icon' => 'eicon-text-align-right',
                ],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-text' => 'text-align: {{VALUE}};',
            ],
        ]);
        $this->add_control('text_color', [
            'label' => __('Text color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-text' => 'color: {{VALUE}};',
            ],
        ]);
        if (class_exists('\Elementor\Group_Control_Typography')) {
            $this->add_group_control(
                \Elementor\Group_Control_Typography::get_type(),
                [
                    'name' => 'typography',
                    'selector' => '{{WRAPPER}} .duo-desk-promotion-text, {{WRAPPER}} .duo-desk-promotion-service',
                ]
            );
        }
        $this->end_controls_section();

        $this->start_controls_section('services_list_style', [
            'label' => __('Connected Services List', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
            'condition' => [
                'field' => 'service_label',
            ],
        ]);
        $this->add_responsive_control('services_layout', [
            'label' => __('Layout', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::CHOOSE,
            'options' => [
                'row' => [
                    'title' => __('Inline', 'duo-desk-booking'),
                    'icon' => 'eicon-ellipsis-h',
                ],
                'column' => [
                    'title' => __('Vertical', 'duo-desk-booking'),
                    'icon' => 'eicon-editor-list-ul',
                ],
            ],
            'default' => 'column',
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-services' => 'flex-direction: {{VALUE}};',
            ],
        ]);
        $this->add_responsive_control('services_align', [
            'label' => __('Alignment', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::CHOOSE,
            'options' => [
                'flex-start' => [
                    'title' => __('Left', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-left',
                ],
                'center' => [
                    'title' => __('Center', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-center',
                ],
                'flex-end' => [
                    'title' => __('Right', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-right',
                ],
                'stretch' => [
                    'title' => __('Stretch', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-stretch',
                ],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-services' => 'align-items: {{VALUE}};',
            ],
        ]);
        $this->add_control('services_wrap', [
            'label' => __('Wrap inline items', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SWITCHER,
            'return_value' => 'wrap',
            'default' => 'wrap',
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-services' => 'flex-wrap: {{VALUE}};',
            ],
        ]);
        $this->add_responsive_control('services_gap', [
            'label' => __('Item spacing', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px', 'em', 'rem'],
            'range' => [
                'px' => ['min' => 0, 'max' => 80],
                'em' => ['min' => 0, 'max' => 6],
                'rem' => ['min' => 0, 'max' => 6],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-services' => 'gap: {{SIZE}}{{UNIT}};',
            ],
        ]);
        $this->add_control('service_icon', [
            'label' => __('Icon', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'none' => __('None', 'duo-desk-booking'),
                'dot' => __('Dot', 'duo-desk-booking'),
                'check' => __('Check', 'duo-desk-booking'),
                'plus' => __('Plus', 'duo-desk-booking'),
                'arrow' => __('Arrow', 'duo-desk-booking'),
                'custom' => __('Custom text', 'duo-desk-booking'),
            ],
            'default' => 'dot',
        ]);
        $this->add_control('service_icon_custom', [
            'label' => __('Custom icon', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'default' => '*',
            'condition' => [
                'service_icon' => 'custom',
            ],
        ]);
        $this->add_responsive_control('service_icon_size', [
            'label' => __('Icon size', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px', 'em', 'rem'],
            'range' => [
                'px' => ['min' => 4, 'max' => 48],
                'em' => ['min' => 0.25, 'max' => 4],
                'rem' => ['min' => 0.25, 'max' => 4],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-service__icon' => 'font-size: {{SIZE}}{{UNIT}};',
                '{{WRAPPER}} .duo-desk-promotion-service__icon--dot' => 'width: {{SIZE}}{{UNIT}}; height: {{SIZE}}{{UNIT}};',
            ],
            'condition' => [
                'service_icon!' => 'none',
            ],
        ]);
        $this->add_control('service_icon_color', [
            'label' => __('Icon color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-service__icon' => 'color: {{VALUE}};',
            ],
            'condition' => [
                'service_icon!' => 'none',
            ],
        ]);
        $this->add_control('service_item_text_color', [
            'label' => __('Item text color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-service' => 'color: {{VALUE}};',
            ],
        ]);
        $this->add_control('service_item_background', [
            'label' => __('Item background', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-service' => 'background-color: {{VALUE}};',
            ],
        ]);
        if (class_exists('\Elementor\Group_Control_Border')) {
            $this->add_group_control(
                \Elementor\Group_Control_Border::get_type(),
                [
                    'name' => 'service_item_border',
                    'selector' => '{{WRAPPER}} .duo-desk-promotion-service',
                ]
            );
        }
        $this->add_responsive_control('service_item_padding', [
            'label' => __('Inner padding', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::DIMENSIONS,
            'size_units' => ['px', 'em', 'rem'],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-service' => 'padding: {{TOP}}{{UNIT}} {{RIGHT}}{{UNIT}} {{BOTTOM}}{{UNIT}} {{LEFT}}{{UNIT}};',
            ],
        ]);
        $this->add_responsive_control('service_item_radius', [
            'label' => __('Border radius', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px', '%'],
            'range' => [
                'px' => ['min' => 0, 'max' => 80],
                '%' => ['min' => 0, 'max' => 50],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-service' => 'border-radius: {{SIZE}}{{UNIT}};',
            ],
        ]);
        $this->end_controls_section();
    }

    protected function render(): void {
        $settings = $this->get_settings_for_display();
        $field = sanitize_key((string)($settings['field'] ?? 'title'));
        if ($field === 'service_label') {
            $this->render_services_list($settings);
            return;
        }

        $value = $this->promotion_value($field);
        if ($value === '') {
            $value = (string)($settings['fallback_text'] ?? '');
        }
        if ($value === '' && $this->is_edit_mode()) {
            $value = $this->editor_preview_value($field);
        }

        $tag = sanitize_key((string)($settings['html_tag'] ?? 'div'));
        if (!in_array($tag, ['div', 'span', 'p', 'h2', 'h3', 'h4'], true)) {
            $tag = 'div';
        }

        printf(
            '<%1$s class="duo-desk-promotion-text duo-desk-promotion-text--%2$s" data-promotion-field="%2$s">%3$s</%1$s>',
            tag_escape($tag),
            esc_attr(sanitize_html_class($field)),
            esc_html($value)
        );
    }

    private function render_services_list(array $settings): void {
        $services = $this->promotion_services();
        if (empty($services) && $this->is_edit_mode()) {
            $services = [
                ['title' => __('Service name', 'duo-desk-booking')],
                ['title' => __('Another service', 'duo-desk-booking')],
                ['title' => __('Connected treatment', 'duo-desk-booking')],
            ];
        }

        if (empty($services)) {
            $fallback = (string)($settings['fallback_text'] ?? '');
            if ($fallback === '') {
                return;
            }
            $services = [['title' => $fallback]];
        }

        $icon_type = sanitize_key((string)($settings['service_icon'] ?? 'dot'));
        $icon = $this->service_icon_markup($icon_type, (string)($settings['service_icon_custom'] ?? '*'));

        echo '<ul class="duo-desk-promotion-text duo-desk-promotion-text--service_label duo-desk-promotion-services" data-promotion-field="service_label">';
        foreach ($services as $service) {
            $title = (string)($service['title'] ?? '');
            if ($title === '') {
                continue;
            }
            echo '<li class="duo-desk-promotion-service">';
            echo $icon;
            echo '<span class="duo-desk-promotion-service__label">' . esc_html($title) . '</span>';
            echo '</li>';
        }
        echo '</ul>';
    }

    private function service_icon_markup(string $icon_type, string $custom_icon): string {
        $icons = [
            'dot' => '',
            'check' => '&#10003;',
            'plus' => '+',
            'arrow' => '&rarr;',
            'custom' => esc_html($custom_icon !== '' ? $custom_icon : '*'),
        ];

        if ($icon_type === 'none' || !array_key_exists($icon_type, $icons)) {
            return '';
        }

        return '<span class="duo-desk-promotion-service__icon duo-desk-promotion-service__icon--' . esc_attr($icon_type) . '" aria-hidden="true">' . $icons[$icon_type] . '</span>';
    }

    protected function content_template(): void {
        ?>
        <#
        var field = settings.field || 'title';
        var tag = settings.html_tag || 'div';
        var allowedTags = ['div', 'span', 'p', 'h2', 'h3', 'h4'];
        if (-1 === allowedTags.indexOf(tag)) {
            tag = 'div';
        }

        var previews = {
            title: '<?php echo esc_js(__('Promotion name', 'duo-desk-booking')); ?>',
            description: '<?php echo esc_js(__('Promotion description', 'duo-desk-booking')); ?>',
            badge: '<?php echo esc_js(__('Promotion badge', 'duo-desk-booking')); ?>',
            discount_label: '<?php echo esc_js(__('Discount value', 'duo-desk-booking')); ?>',
            period: '<?php echo esc_js(__('Promotion period', 'duo-desk-booking')); ?>',
            service_label: '<?php echo esc_js(__('Connected services', 'duo-desk-booking')); ?>',
            service_count: '3',
            first_service_title: '<?php echo esc_js(__('Service name', 'duo-desk-booking')); ?>',
            first_service_category: '<?php echo esc_js(__('Service category', 'duo-desk-booking')); ?>',
            first_service_price: '89',
            first_service_duration: '60',
            is_highlight: '<?php echo esc_js(__('Highlight', 'duo-desk-booking')); ?>',
            cta_label: '<?php echo esc_js(__('CTA label', 'duo-desk-booking')); ?>',
            status: '<?php echo esc_js(__('Promotion status', 'duo-desk-booking')); ?>'
        };
        var value = settings.fallback_text || previews[field] || previews.title;
        if ('service_label' === field) {
            var iconType = settings.service_icon || 'dot';
            var iconValue = '';
            if ('check' === iconType) {
                iconValue = '&#10003;';
            } else if ('plus' === iconType) {
                iconValue = '+';
            } else if ('arrow' === iconType) {
                iconValue = '&rarr;';
            } else if ('custom' === iconType) {
                iconValue = _.escape(settings.service_icon_custom || '*');
            }
            var icon = 'none' === iconType ? '' : '<span class="duo-desk-promotion-service__icon duo-desk-promotion-service__icon--' + _.escape(iconType) + '" aria-hidden="true">' + iconValue + '</span>';
            var servicePreview = [
                '<?php echo esc_js(__('Service name', 'duo-desk-booking')); ?>',
                '<?php echo esc_js(__('Another service', 'duo-desk-booking')); ?>',
                '<?php echo esc_js(__('Connected treatment', 'duo-desk-booking')); ?>'
            ];
            #>
            <ul class="duo-desk-promotion-text duo-desk-promotion-text--service_label duo-desk-promotion-services" data-promotion-field="service_label">
                <# _.each(servicePreview, function(serviceTitle) { #>
                    <li class="duo-desk-promotion-service">{{{ icon }}}<span class="duo-desk-promotion-service__label">{{{ _.escape(serviceTitle) }}}</span></li>
                <# }); #>
            </ul>
            <#
            return;
        }
        #>
        <{{ tag }} class="duo-desk-promotion-text duo-desk-promotion-text--{{ field }}" data-promotion-field="{{ field }}">{{{ _.escape(value) }}}</{{ tag }}>
        <?php
    }

    private function field_options(): array {
        return [
            'title' => __('Name / title', 'duo-desk-booking'),
            'description' => __('Description', 'duo-desk-booking'),
            'badge' => __('Badge', 'duo-desk-booking'),
            'discount_label' => __('Discount value', 'duo-desk-booking'),
            'period' => __('Period', 'duo-desk-booking'),
            'service_label' => __('Connected services', 'duo-desk-booking'),
            'service_count' => __('Service count', 'duo-desk-booking'),
            'first_service_title' => __('First service title', 'duo-desk-booking'),
            'first_service_category' => __('First service category', 'duo-desk-booking'),
            'first_service_price' => __('First service price', 'duo-desk-booking'),
            'first_service_duration' => __('First service duration', 'duo-desk-booking'),
            'is_highlight' => __('Highlight state', 'duo-desk-booking'),
            'cta_label' => __('CTA label', 'duo-desk-booking'),
            'status' => __('Status', 'duo-desk-booking'),
        ];
    }

    private function editor_preview_value(string $field): string {
        $previews = [
            'title' => __('Promotion name', 'duo-desk-booking'),
            'description' => __('Promotion description', 'duo-desk-booking'),
            'badge' => __('Promotion badge', 'duo-desk-booking'),
            'discount_label' => __('Discount value', 'duo-desk-booking'),
            'period' => __('Promotion period', 'duo-desk-booking'),
            'service_label' => __('Connected services', 'duo-desk-booking'),
            'service_count' => '3',
            'first_service_title' => __('Service name', 'duo-desk-booking'),
            'first_service_category' => __('Service category', 'duo-desk-booking'),
            'first_service_price' => '89',
            'first_service_duration' => '60',
            'is_highlight' => __('Highlight', 'duo-desk-booking'),
            'cta_label' => __('CTA label', 'duo-desk-booking'),
            'status' => __('Promotion status', 'duo-desk-booking'),
        ];

        return (string)($previews[$field] ?? $previews['title']);
    }
}

final class Duo_Desk_Elementor_Promotion_Image_Widget extends Duo_Desk_Elementor_Promotion_Field_Widget {
    public function get_name(): string {
        return 'duo_desk_promotion_image';
    }

    public function get_title(): string {
        return __('Duo Desk Promotion Image', 'duo-desk-booking');
    }

    public function get_icon(): string {
        return 'eicon-image';
    }

    protected function register_controls(): void {
        $this->start_controls_section('content', [
            'label' => __('Promotion Image', 'duo-desk-booking'),
        ]);
        $this->add_control('image_source', [
            'label' => __('Image source', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'promotion' => __('Promotion image', 'duo-desk-booking'),
                'service' => __('First service image', 'duo-desk-booking'),
                'category' => __('First service category image', 'duo-desk-booking'),
            ],
            'default' => 'promotion',
        ]);
        $this->add_control('fallback_image', [
            'label' => __('Fallback image', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::MEDIA,
        ]);
        $this->add_control('alt_source', [
            'label' => __('Alt text source', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'title' => __('Promotion title', 'duo-desk-booking'),
                'badge' => __('Badge', 'duo-desk-booking'),
                'empty' => __('Empty', 'duo-desk-booking'),
            ],
            'default' => 'title',
        ]);
        $this->end_controls_section();

        $this->start_controls_section('style', [
            'label' => __('Style', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
        ]);
        $this->add_responsive_control('width', [
            'label' => __('Width', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['%', 'px'],
            'range' => [
                '%' => ['min' => 10, 'max' => 100],
                'px' => ['min' => 40, 'max' => 1200],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-image' => 'width: {{SIZE}}{{UNIT}};',
            ],
        ]);
        $this->add_responsive_control('height', [
            'label' => __('Height', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px', 'vh'],
            'range' => [
                'px' => ['min' => 40, 'max' => 1200],
                'vh' => ['min' => 10, 'max' => 100],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-image' => 'height: {{SIZE}}{{UNIT}};',
            ],
        ]);
        $this->add_control('object_fit', [
            'label' => __('Object fit', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'cover' => 'cover',
                'contain' => 'contain',
                'fill' => 'fill',
            ],
            'default' => 'cover',
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-image' => 'object-fit: {{VALUE}};',
            ],
        ]);
        $this->add_control('border_radius', [
            'label' => __('Border radius', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px', '%'],
            'range' => [
                'px' => ['min' => 0, 'max' => 80],
                '%' => ['min' => 0, 'max' => 50],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-image' => 'border-radius: {{SIZE}}{{UNIT}};',
            ],
        ]);
        $this->end_controls_section();
    }

    protected function render(): void {
        $settings = $this->get_settings_for_display();
        $src = $this->image_source_url(sanitize_key((string)($settings['image_source'] ?? 'promotion')));
        if ($src === '' && !empty($settings['fallback_image']['url'])) {
            $src = (string)$settings['fallback_image']['url'];
        }
        if ($src === '') {
            if ($this->is_edit_mode()) {
                echo '<div class="duo-desk-promotion-image-placeholder">' . esc_html__('Promotion image', 'duo-desk-booking') . '</div>';
            }
            return;
        }

        $alt_source = sanitize_key((string)($settings['alt_source'] ?? 'title'));
        $alt = $alt_source === 'empty' ? '' : $this->promotion_value($alt_source);

        printf(
            '<img class="duo-desk-promotion-image" src="%1$s" alt="%2$s" loading="lazy" decoding="async">',
            esc_url($src),
            esc_attr($alt)
        );
    }

    private function image_source_url(string $source): string {
        if ($source === 'promotion') {
            return $this->promotion_value('image_url');
        }

        $promotion = $this->promotion();
        $services = (array)($promotion['services'] ?? []);
        $first_service = is_array($services[0] ?? null) ? $services[0] : [];
        if ($source === 'category') {
            return (string)($first_service['category_image_url'] ?? '');
        }

        return (string)($first_service['image_url'] ?? '');
    }
}

final class Duo_Desk_Elementor_Promotion_Button_Widget extends Duo_Desk_Elementor_Promotion_Field_Widget {
    public function get_name(): string {
        return 'duo_desk_promotion_button';
    }

    public function get_title(): string {
        return __('Duo Desk Promotion Button', 'duo-desk-booking');
    }

    public function get_icon(): string {
        return 'eicon-button';
    }

    protected function register_controls(): void {
        $this->start_controls_section('content', [
            'label' => __('Promotion Button', 'duo-desk-booking'),
        ]);
        $this->add_control('fallback_label', [
            'label' => __('Fallback label', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::TEXT,
            'default' => __('Book now', 'duo-desk-booking'),
        ]);
        $this->add_control('booking_target', [
            'label' => __('Booking target', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SELECT,
            'options' => [
                'same_page' => __('Booking widget on this page', 'duo-desk-booking'),
                'booking_page' => __('Booking widget on another page', 'duo-desk-booking'),
                'custom_url' => __('Custom fallback URL', 'duo-desk-booking'),
            ],
            'default' => 'same_page',
        ]);
        $this->add_control('booking_page_url', [
            'label' => __('Booking page URL', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::URL,
            'show_external' => false,
            'placeholder' => home_url('/buchung/'),
            'condition' => [
                'booking_target' => 'booking_page',
            ],
        ]);
        $this->add_control('fallback_url', [
            'label' => __('Fallback URL', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::URL,
            'show_external' => false,
            'condition' => [
                'booking_target' => 'custom_url',
            ],
        ]);
        $this->end_controls_section();

        $this->start_controls_section('style', [
            'label' => __('Style', 'duo-desk-booking'),
            'tab' => \Elementor\Controls_Manager::TAB_STYLE,
        ]);
        $this->add_responsive_control('align', [
            'label' => __('Alignment', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::CHOOSE,
            'options' => [
                'flex-start' => [
                    'title' => __('Left', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-left',
                ],
                'center' => [
                    'title' => __('Center', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-center',
                ],
                'flex-end' => [
                    'title' => __('Right', 'duo-desk-booking'),
                    'icon' => 'eicon-h-align-right',
                ],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-button-wrap' => 'justify-content: {{VALUE}};',
            ],
        ]);
        $this->add_control('text_color', [
            'label' => __('Text color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-button' => 'color: {{VALUE}};',
            ],
        ]);
        $this->add_control('background_color', [
            'label' => __('Background color', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::COLOR,
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-button' => 'background-color: {{VALUE}};',
            ],
        ]);
        if (class_exists('\Elementor\Group_Control_Typography')) {
            $this->add_group_control(
                \Elementor\Group_Control_Typography::get_type(),
                [
                    'name' => 'typography',
                    'selector' => '{{WRAPPER}} .duo-desk-promotion-button',
                ]
            );
        }
        $this->add_responsive_control('padding', [
            'label' => __('Padding', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::DIMENSIONS,
            'size_units' => ['px', 'em'],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-button' => 'padding: {{TOP}}{{UNIT}} {{RIGHT}}{{UNIT}} {{BOTTOM}}{{UNIT}} {{LEFT}}{{UNIT}};',
            ],
        ]);
        $this->add_control('border_radius', [
            'label' => __('Border radius', 'duo-desk-booking'),
            'type' => \Elementor\Controls_Manager::SLIDER,
            'size_units' => ['px'],
            'range' => [
                'px' => ['min' => 0, 'max' => 80],
            ],
            'selectors' => [
                '{{WRAPPER}} .duo-desk-promotion-button' => 'border-radius: {{SIZE}}{{UNIT}};',
            ],
        ]);
        $this->end_controls_section();
    }

    protected function render(): void {
        $settings = $this->get_settings_for_display();
        $label = $this->promotion_value('cta_label');
        if ($label === '') {
            $label = (string)($settings['fallback_label'] ?? __('Book now', 'duo-desk-booking'));
        }

        $target_mode = sanitize_key((string)($settings['booking_target'] ?? 'same_page'));
        $hash = $this->promotion_cta_hash();
        $url = $hash;
        $url_settings = [];
        if ($target_mode === 'booking_page') {
            $url_settings = (array)($settings['booking_page_url'] ?? []);
            $base_url = (string)($url_settings['url'] ?? '');
            $url = $base_url !== '' ? preg_replace('/#.*$/', '', $base_url) . $hash : $hash;
        } elseif ($target_mode === 'custom_url') {
            $url_settings = (array)($settings['fallback_url'] ?? []);
            $url = (string)($url_settings['url'] ?? '');
            if ($url === '') {
                $url = $hash;
            }
        }

        $target = !empty($url_settings['is_external']) ? ' target="_blank"' : '';
        $nofollow = !empty($url_settings['nofollow']) ? ' rel="nofollow"' : '';

        printf(
            '<div class="duo-desk-promotion-button-wrap"><a class="duo-desk-promotion-button" href="%1$s" data-duo-desk-promotion-cta="1"%2$s%3$s>%4$s</a></div>',
            esc_url($url),
            $target,
            $nofollow,
            esc_html($label)
        );
    }
}
