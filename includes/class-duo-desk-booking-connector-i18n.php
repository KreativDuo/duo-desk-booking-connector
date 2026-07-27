<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_i18n {
    public function load_plugin_textdomain(): void {
        load_plugin_textdomain(
            'duo-desk-booking',
            false,
            dirname(plugin_basename(DUO_DESK_BOOKING_CONNECTOR_FILE)) . '/languages/'
        );
    }
}
