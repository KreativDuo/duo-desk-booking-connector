<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_Config {
    public const OPTION_KEY = 'duo_desk_booking_connector_settings';
    public const REST_NAMESPACE = 'duo-desk-booking/v1';
    public const READ_ENDPOINTS = [
        'get_services',
        'get_staff',
        'get_payment_methods',
        'get_promotions',
        'get_smart_slots',
        'get_month_availability',
        'get_last_minute_slots',
    ];
    public const WRITE_ENDPOINTS = [
        'authenticate_client',
        'apply_voucher',
        'create_booking',
        'join_waiting_list',
    ];

    public static function default_settings(): array {
        return ['instances' => []];
    }

    public static function settings(): array {
        $settings = get_option(self::OPTION_KEY, self::default_settings());
        $settings = is_array($settings) ? $settings : [];
        $settings['instances'] = isset($settings['instances']) && is_array($settings['instances']) ? $settings['instances'] : [];

        return $settings;
    }

    public static function sanitize_settings($settings): array {
        $settings = is_array($settings) ? $settings : [];
        $current_instances = self::settings()['instances'];
        $instances = [];

        foreach ((array)($settings['instances'] ?? []) as $raw_instance) {
            if (!is_array($raw_instance)) {
                continue;
            }

            $key = sanitize_key((string)($raw_instance['key'] ?? ''));
            if ($key === '') {
                $key = self::derive_instance_key($raw_instance, array_keys($instances));
            }
            $api_base_url = esc_url_raw((string)($raw_instance['api_base_url'] ?? ''));
            if ($key === '' || $api_base_url === '') {
                continue;
            }

            $token = trim((string)($raw_instance['api_token'] ?? ''));
            if ($token === '' && !empty($current_instances[$key]['api_token'])) {
                $token = (string)$current_instances[$key]['api_token'];
            }

            $instances[$key] = [
                'key' => $key,
                'label' => sanitize_text_field((string)($raw_instance['label'] ?? $key)),
                'api_base_url' => $api_base_url,
                'api_token' => sanitize_text_field($token),
                'language' => sanitize_key((string)($raw_instance['language'] ?? 'de')) ?: 'de',
                'cache_ttl' => max(0, min(3600, (int)($raw_instance['cache_ttl'] ?? 60))),
                'accent_color' => sanitize_hex_color((string)($raw_instance['accent_color'] ?? '#3b82f6')) ?: '#3b82f6',
                'text_color' => sanitize_hex_color((string)($raw_instance['text_color'] ?? '#ffffff')) ?: '#ffffff',
            ];
        }

        return ['instances' => $instances];
    }

    public static function derive_instance_key(array $raw_instance, array $existing_keys = []): string {
        $source = trim((string)($raw_instance['label'] ?? ''));
        if ($source === '') {
            $host = wp_parse_url((string)($raw_instance['api_base_url'] ?? ''), PHP_URL_HOST);
            $source = is_string($host) ? $host : '';
        }
        if ($source === '') {
            $source = 'booking';
        }

        $base_key = sanitize_key(sanitize_title($source));
        if ($base_key === '') {
            $base_key = 'booking';
        }

        $key = $base_key;
        $suffix = 2;
        while (in_array($key, $existing_keys, true)) {
            $key = $base_key . '-' . $suffix;
            $suffix++;
        }

        return $key;
    }

    public static function default_instance_key(): string {
        $keys = array_keys(self::settings()['instances']);
        return $keys[0] ?? '';
    }

    public static function get_instance(string $instance_key): ?array {
        $instances = self::settings()['instances'];
        if ($instance_key === '') {
            $instance_key = array_key_first($instances) ?: '';
        }

        return isset($instances[$instance_key]) && is_array($instances[$instance_key]) ? $instances[$instance_key] : null;
    }

    public static function instance_exists(string $instance_key): bool {
        return (bool)self::get_instance($instance_key);
    }

    public static function client_for_instance(array $instance): Duo_Desk_Booking_API_Client {
        return new Duo_Desk_Booking_API_Client(
            (string)($instance['api_base_url'] ?? ''),
            (string)($instance['api_token'] ?? '')
        );
    }

    public static function elementor_instance_options(): array {
        $options = [];
        foreach (self::settings()['instances'] as $key => $instance) {
            $options[$key] = (string)($instance['label'] ?: $key);
        }

        return $options ?: ['' => __('No instance configured', 'duo-desk-booking')];
    }

    public static function elementor_skin_options(): array {
        return Duo_Desk_Booking_Connector_Skins::options();
    }
}
