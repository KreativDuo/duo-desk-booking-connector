<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_API_Client {
    private string $base_url;
    private string $api_token;
    private int $timeout;

    public function __construct(string $base_url, string $api_token, int $timeout = 20) {
        $base_url = rtrim(trim($base_url), '/');
        $base_url = preg_replace('#/bb_frontend_api/?$#', '', $base_url) ?: $base_url;
        $this->base_url = $base_url;
        $this->api_token = trim($api_token);
        $this->timeout = max(5, min(60, $timeout));
    }

    public function post(string $endpoint, array $payload = []) {
        if (!$this->is_configured()) {
            return new WP_Error('duo_desk_booking_not_configured', __('Booking API instance is not configured.', 'duo-desk-booking'), ['status' => 400]);
        }

        $endpoint = sanitize_key($endpoint);
        $url = $this->base_url . '/bb_frontend_api/' . $endpoint;

        $response = wp_remote_post($url, [
            'timeout' => $this->timeout,
            'headers' => [
                'Accept' => 'application/json',
                'Authorization' => 'Bearer ' . $this->api_token,
                'X-Duo-Desk-Frontend-Token' => $this->api_token,
            ],
            'body' => $this->stringify_payload($payload),
        ]);

        return $this->decode_response($response);
    }

    public function is_configured(): bool {
        return $this->base_url !== '' && $this->api_token !== '';
    }

    private function stringify_payload(array $payload): array {
        $normalized = [];
        foreach ($payload as $key => $value) {
            if (is_array($value) || is_object($value)) {
                $normalized[$key] = wp_json_encode($value);
                continue;
            }
            $normalized[$key] = (string) $value;
        }

        return $normalized;
    }

    private function decode_response($response) {
        if (is_wp_error($response)) {
            return $response;
        }

        $status = (int) wp_remote_retrieve_response_code($response);
        $body = (string) wp_remote_retrieve_body($response);
        $decoded = json_decode($body, true);

        if ($status < 200 || $status >= 300) {
            $message = is_array($decoded) && !empty($decoded['message'])
                ? (string) $decoded['message']
                : sprintf(__('Booking API request failed with HTTP %d.', 'duo-desk-booking'), $status);

            return new WP_Error('duo_desk_booking_http_error', $message, [
                'status' => $status,
                'body' => $body,
            ]);
        }

        if (!is_array($decoded)) {
            return new WP_Error('duo_desk_booking_invalid_json', __('Booking API returned invalid JSON.', 'duo-desk-booking'), [
                'status' => $status,
                'body' => $body,
            ]);
        }

        return $decoded;
    }
}
