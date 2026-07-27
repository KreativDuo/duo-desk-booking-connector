<?php
/**
 * Plugin Name: Duo Desk Booking Connector
 * Description: Native WordPress and Elementor booking widgets for live BeautyBooking instances.
 * Version: 0.2.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * Author: Kreativ Duo
 * Text Domain: duo-desk-booking
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 */

defined('ABSPATH') || exit;

define('DUO_DESK_BOOKING_CONNECTOR_VERSION', '0.2.0');
define('DUO_DESK_BOOKING_CONNECTOR_FILE', __FILE__);
define('DUO_DESK_BOOKING_CONNECTOR_PATH', plugin_dir_path(__FILE__));
define('DUO_DESK_BOOKING_CONNECTOR_URL', plugin_dir_url(__FILE__));

function activate_duo_desk_booking_connector(): void {
    require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-activator.php';
    Duo_Desk_Booking_Connector_Activator::activate();
}

function deactivate_duo_desk_booking_connector(): void {
    require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-deactivator.php';
    Duo_Desk_Booking_Connector_Deactivator::deactivate();
}

register_activation_hook(__FILE__, 'activate_duo_desk_booking_connector');
register_deactivation_hook(__FILE__, 'deactivate_duo_desk_booking_connector');

require DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector.php';

function run_duo_desk_booking_connector(): void {
    $plugin = new Duo_Desk_Booking_Connector();
    $plugin->run();
}

run_duo_desk_booking_connector();
