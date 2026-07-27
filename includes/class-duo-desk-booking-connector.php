<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector {
    protected Duo_Desk_Booking_Connector_Loader $loader;
    protected string $plugin_name;
    protected string $version;

    public function __construct() {
        $this->version = defined('DUO_DESK_BOOKING_CONNECTOR_VERSION') ? DUO_DESK_BOOKING_CONNECTOR_VERSION : '0.3.4';
        $this->plugin_name = 'duo-desk-booking-connector';

        $this->load_dependencies();
        $this->set_locale();
        $this->define_admin_hooks();
        $this->define_public_hooks();
    }

    private function load_dependencies(): void {
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-loader.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-i18n.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-api-client.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-config.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-skins.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'admin/class-duo-desk-booking-connector-acf.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'admin/class-duo-desk-booking-connector-admin.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'public/class-duo-desk-booking-connector-public.php';
        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'public/class-duo-desk-booking-connector-promotions.php';

        $this->loader = new Duo_Desk_Booking_Connector_Loader();
    }

    private function set_locale(): void {
        $plugin_i18n = new Duo_Desk_Booking_Connector_i18n();
        $this->loader->add_action('plugins_loaded', $plugin_i18n, 'load_plugin_textdomain');
    }

    private function define_admin_hooks(): void {
        $plugin_admin = new Duo_Desk_Booking_Connector_Admin($this->get_plugin_name(), $this->get_version());
        $plugin_acf = new Duo_Desk_Booking_Connector_ACF($this->get_plugin_name());

        $this->loader->add_action('admin_menu', $plugin_admin, 'register_admin_menu');
        $this->loader->add_action('admin_init', $plugin_admin, 'register_settings');
        $this->loader->add_action('admin_enqueue_scripts', $plugin_admin, 'enqueue_styles');
        $this->loader->add_action('admin_enqueue_scripts', $plugin_admin, 'enqueue_scripts');
        $this->loader->add_action('rest_api_init', $plugin_admin, 'register_rest_routes');
        $this->loader->add_action('admin_post_duo_desk_booking_clear_cache', $plugin_admin, 'handle_clear_cache');
        $this->loader->add_action('acf/init', $plugin_acf, 'register_options');
        $this->loader->add_action('admin_menu', $plugin_acf, 'register_fallback_options_page');
        $this->loader->add_action('admin_init', $plugin_acf, 'save_fallback_options');
        $this->loader->add_action('admin_enqueue_scripts', $plugin_acf, 'enqueue_fallback_assets');
        $this->loader->add_action('admin_notices', $plugin_acf, 'maybe_show_acf_notice');
    }

    private function define_public_hooks(): void {
        $plugin_public = new Duo_Desk_Booking_Connector_Public($this->get_plugin_name(), $this->get_version());
        $plugin_promotions = new Duo_Desk_Booking_Connector_Promotions();

        $this->loader->add_action('wp_enqueue_scripts', $plugin_public, 'register_assets');
        $this->loader->add_action('elementor/frontend/after_register_styles', $plugin_public, 'register_assets');
        $this->loader->add_action('elementor/frontend/after_register_scripts', $plugin_public, 'register_assets');
        $this->loader->add_action('elementor/editor/after_enqueue_styles', $plugin_public, 'enqueue_elementor_editor_styles');
        $this->loader->add_action('init', $plugin_public, 'register_shortcodes');
        $this->loader->add_action('rest_api_init', $plugin_public, 'register_rest_routes');
        $this->loader->add_action('elementor/elements/categories_registered', $plugin_public, 'register_elementor_category');
        $this->loader->add_action('elementor/widgets/register', $plugin_public, 'register_elementor_widgets');
        $this->loader->add_action('elementor/widgets/widgets_registered', $plugin_public, 'register_elementor_widgets', 10, 0);
        $this->loader->add_action('init', $plugin_promotions, 'register_virtual_post_type');
        $this->loader->add_action('init', $plugin_promotions, 'register_shortcodes');
        $this->loader->add_action('init', $plugin_promotions, 'register_elementor_query_hooks');
        $this->loader->add_action('elementor/dynamic_tags/register', $plugin_promotions, 'register_dynamic_tags');
    }

    public function run(): void {
        $this->loader->run();
    }

    public function get_plugin_name(): string {
        return $this->plugin_name;
    }

    public function get_loader(): Duo_Desk_Booking_Connector_Loader {
        return $this->loader;
    }

    public function get_version(): string {
        return $this->version;
    }
}
