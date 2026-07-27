<?php

defined('ABSPATH') || exit;

require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'includes/class-duo-desk-booking-connector-config.php';

final class Duo_Desk_Booking_Connector_Activator {
    public static function activate(): void {
        if (!get_option(Duo_Desk_Booking_Connector_Config::OPTION_KEY)) {
            add_option(Duo_Desk_Booking_Connector_Config::OPTION_KEY, Duo_Desk_Booking_Connector_Config::default_settings());
        }
    }
}
