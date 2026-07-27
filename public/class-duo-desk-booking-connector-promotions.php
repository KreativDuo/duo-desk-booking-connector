<?php

defined('ABSPATH') || exit;

final class Duo_Desk_Booking_Connector_Promotions {
    public const POST_TYPE = 'duo_desk_promotion';
    private const META_PREFIX = 'ddb_promotion_';
    private static array $meta_by_post_id = [];
    private static array $current_promotion = [];
    private static int $last_found_posts = 0;

    public function register_virtual_post_type(): void {
        register_post_type(self::POST_TYPE, [
            'label' => __('Duo Desk Promotions', 'duo-desk-booking'),
            'public' => false,
            'show_ui' => false,
            'exclude_from_search' => true,
            'supports' => ['title', 'editor', 'thumbnail'],
        ]);
    }

    public function register_elementor_query_hooks(): void {
        add_action('elementor/query/duo_desk_promotions', [$this, 'prepare_elementor_query']);
        add_action('elementor/query/duo_desk_promotions_homepage', [$this, 'prepare_elementor_query']);
        foreach (array_keys(Duo_Desk_Booking_Connector_Config::settings()['instances'] ?? []) as $instance_key) {
            add_action('elementor/query/duo_desk_promotions_' . sanitize_key((string)$instance_key), [$this, 'prepare_elementor_query']);
        }
        add_filter('posts_pre_query', [$this, 'provide_virtual_posts'], 10, 2);
        add_filter('found_posts', [$this, 'found_posts'], 10, 2);
        add_filter('get_post_metadata', [$this, 'metadata'], 10, 4);
    }

    public function prepare_elementor_query(WP_Query $query): void {
        $query->set('ddb_promotions_query', true);
        $query->set('post_type', self::POST_TYPE);
        $query->set('post_status', 'publish');
        $query->set('suppress_filters', false);
        $query->set('ddb_instance', $this->instance_key_from_current_query());
        $query->set('ddb_source', $this->request_key('ddb_promotion_source', 'all'));
        $query->set('ddb_status', $this->request_key('ddb_promotion_status', 'active'));
    }

    public function provide_virtual_posts($posts, WP_Query $query) {
        if (!$query->get('ddb_promotions_query')) {
            return $posts;
        }

        $per_page = (int)$query->get('posts_per_page');
        if ($per_page <= 0) {
            $per_page = 12;
        }
        $paged = max(1, (int)$query->get('paged'));
        $offset = max(0, ($paged - 1) * $per_page);
        $instance_key = sanitize_key((string)$query->get('ddb_instance'));
        $source = sanitize_key((string)$query->get('ddb_source'));
        $status = sanitize_key((string)$query->get('ddb_status'));
        $payload = $this->fetch_promotions($instance_key, [
            'source' => $source ?: 'all',
            'status' => $status ?: 'active',
            'limit' => $per_page,
            'offset' => $offset,
        ]);

        self::$last_found_posts = (int)($payload['meta']['total'] ?? count((array)($payload['data'] ?? [])));

        return array_map(function (array $promotion) use ($instance_key) {
            return $this->virtual_post($promotion, $instance_key);
        }, (array)($payload['data'] ?? []));
    }

    public function found_posts($found_posts, WP_Query $query): int {
        if ($query->get('ddb_promotions_query')) {
            return self::$last_found_posts;
        }

        return (int)$found_posts;
    }

    public function metadata($value, int $object_id, string $meta_key, bool $single) {
        if (strpos($meta_key, self::META_PREFIX) !== 0 || !isset(self::$meta_by_post_id[$object_id])) {
            return $value;
        }

        $key = substr($meta_key, strlen(self::META_PREFIX));
        $meta = self::$meta_by_post_id[$object_id];
        $result = $meta[$key] ?? '';

        return $single ? $result : [$result];
    }

    public function register_dynamic_tags($dynamic_tags): void {
        if (!class_exists('\Elementor\Core\DynamicTags\Tag')) {
            return;
        }

        if (method_exists($dynamic_tags, 'register_group')) {
            $dynamic_tags->register_group('duo-desk-promotion', [
                'title' => __('Duo Desk Promotion', 'duo-desk-booking'),
            ]);
        }

        require_once DUO_DESK_BOOKING_CONNECTOR_PATH . 'public/class-duo-desk-booking-connector-promotion-tags.php';
        foreach ([
            'Duo_Desk_Promotion_Title_Tag',
            'Duo_Desk_Promotion_Description_Tag',
            'Duo_Desk_Promotion_Badge_Tag',
            'Duo_Desk_Promotion_Discount_Tag',
            'Duo_Desk_Promotion_Period_Tag',
            'Duo_Desk_Promotion_CTA_Label_Tag',
            'Duo_Desk_Promotion_CTA_URL_Tag',
            'Duo_Desk_Promotion_Image_Tag',
        ] as $tag_class) {
            if (class_exists($tag_class) && method_exists($dynamic_tags, 'register')) {
                $dynamic_tags->register(new $tag_class());
            }
        }
    }

    public static function promotion_for_post(int $post_id): array {
        return self::$meta_by_post_id[$post_id] ?? [];
    }

    public static function set_current_promotion(array $promotion): void {
        self::$current_promotion = $promotion;
    }

    public static function clear_current_promotion(): void {
        self::$current_promotion = [];
    }

    public static function current_promotion(): array {
        if (!empty(self::$current_promotion)) {
            return self::$current_promotion;
        }

        return self::promotion_for_post((int)get_the_ID());
    }

    public function register_shortcodes(): void {
        add_shortcode('duo_desk_promotion_field', [$this, 'field_shortcode']);
        add_shortcode('duo_desk_promotion_title', function (): string {
            return $this->field_shortcode(['field' => 'title']);
        });
        add_shortcode('duo_desk_promotion_description', function (): string {
            return $this->field_shortcode(['field' => 'description']);
        });
        add_shortcode('duo_desk_promotion_badge', function (): string {
            return $this->field_shortcode(['field' => 'badge']);
        });
        add_shortcode('duo_desk_promotion_discount', function (): string {
            return $this->field_shortcode(['field' => 'discount_label']);
        });
        add_shortcode('duo_desk_promotion_period', function (): string {
            return $this->field_shortcode(['field' => 'period']);
        });
        add_shortcode('duo_desk_promotion_services', function (): string {
            return $this->field_shortcode(['field' => 'service_label']);
        });
        add_shortcode('duo_desk_promotion_cta_label', function (): string {
            return $this->field_shortcode(['field' => 'cta_label']);
        });
        add_shortcode('duo_desk_promotion_cta_url', function (): string {
            return esc_url((string)(self::current_promotion()['cta_url'] ?? '#'));
        });
        add_shortcode('duo_desk_promotion_image', [$this, 'image_shortcode']);
        add_shortcode('duo_desk_promotion_cta', [$this, 'cta_shortcode']);
    }

    public function field_shortcode($atts = []): string {
        $atts = shortcode_atts([
            'field' => 'title',
        ], is_array($atts) ? $atts : [], 'duo_desk_promotion_field');

        $field = sanitize_key((string)$atts['field']);
        if ($field === 'discount') {
            $field = 'discount_label';
        }
        if ($field === 'image') {
            $field = 'image_url';
        }
        if ($field === 'service' || $field === 'services') {
            $field = 'service_label';
        }

        $promotion = self::current_promotion();
        $value = (string)($promotion[$field] ?? '');
        if ($field === 'cta_url' || $field === 'image_url') {
            return esc_url($value);
        }

        return esc_html($value);
    }

    public function image_shortcode($atts = []): string {
        $atts = shortcode_atts([
            'class' => 'duo-desk-promotion-image',
            'alt' => '',
        ], is_array($atts) ? $atts : [], 'duo_desk_promotion_image');

        $promotion = self::current_promotion();
        $url = (string)($promotion['image_url'] ?? '');
        if ($url === '') {
            return '';
        }

        $alt = (string)($atts['alt'] ?: ($promotion['title'] ?? ''));
        return sprintf(
            '<img class="%1$s" src="%2$s" alt="%3$s" loading="lazy" decoding="async">',
            esc_attr((string)$atts['class']),
            esc_url($url),
            esc_attr($alt)
        );
    }

    public function cta_shortcode($atts = []): string {
        $atts = shortcode_atts([
            'class' => 'duo-desk-promotion-cta',
        ], is_array($atts) ? $atts : [], 'duo_desk_promotion_cta');

        $promotion = self::current_promotion();
        $url = (string)($promotion['cta_url'] ?? '#');
        $label = (string)($promotion['cta_label'] ?? __('Book now', 'duo-desk-booking'));

        return sprintf(
            '<a class="%1$s" href="%2$s">%3$s</a>',
            esc_attr((string)$atts['class']),
            esc_url($url),
            esc_html($label)
        );
    }

    public function promotions_for_display(string $instance_key, array $params): array {
        $payload = $this->fetch_promotions($instance_key, $params);
        return array_map(function (array $promotion) use ($instance_key) {
            return $this->virtual_post($promotion, $instance_key);
        }, (array)($payload['data'] ?? []));
    }

    public function fetch_promotions(string $instance_key, array $params): array {
        $instance = Duo_Desk_Booking_Connector_Config::get_instance($instance_key);
        if (!$instance) {
            return ['success' => false, 'data' => [], 'meta' => ['total' => 0]];
        }

        $cache_key = 'ddb_loop_promotions_' . md5($instance_key . '|' . wp_json_encode($params));
        $cached = get_transient($cache_key);
        if (is_array($cached)) {
            return $cached;
        }

        $response = Duo_Desk_Booking_Connector_Config::client_for_instance($instance)->post('get_promotions', $params);
        if (is_wp_error($response) || !is_array($response)) {
            return ['success' => false, 'data' => [], 'meta' => ['total' => 0]];
        }

        set_transient($cache_key, $response, max(60, (int)($instance['cache_ttl'] ?? 300)));
        return $response;
    }

    private function instance_key_from_current_query(): string {
        $default = $this->request_key('ddb_instance', Duo_Desk_Booking_Connector_Config::default_instance_key());
        $filter = (string)current_filter();
        $prefix = 'elementor/query/duo_desk_promotions_';
        if (strpos($filter, $prefix) !== 0) {
            return $default;
        }

        $suffix = sanitize_key(substr($filter, strlen($prefix)));
        if ($suffix !== '' && $suffix !== 'homepage' && Duo_Desk_Booking_Connector_Config::instance_exists($suffix)) {
            return $suffix;
        }

        return $default;
    }

    /**
     * Reads a scalar request value and returns it as a sanitized key.
     *
     * @param string $name Request parameter name.
     * @param string $fallback Fallback value.
     * @return string
     */
    private function request_key(string $name, string $fallback): string {
        $value = isset($_GET[$name]) ? wp_unslash($_GET[$name]) : $fallback;
        if (!is_scalar($value)) {
            $value = $fallback;
        }

        return sanitize_key((string)$value);
    }

    public function virtual_post(array $promotion, string $instance_key): WP_Post {
        $source_id = (string)($promotion['id'] ?? uniqid('promotion-', true));
        $post_id = -1 * abs((int)sprintf('%u', crc32($instance_key . '|' . $source_id)));
        if ($post_id === 0) {
            $post_id = -1;
        }

        $prefill_payload = rawurlencode(wp_json_encode([
            'instance' => $instance_key,
            'prefill' => $promotion['prefill'] ?? [],
        ]));
        $meta = [
            'title' => (string)($promotion['title'] ?? ''),
            'description' => (string)($promotion['description'] ?? ''),
            'badge' => (string)($promotion['badge'] ?? ''),
            'discount_label' => (string)($promotion['discount_label'] ?? ''),
            'period' => $this->period_label($promotion),
            'is_highlight' => !empty($promotion['is_highlight']) ? '1' : '0',
            'service_ids' => implode(',', array_map('intval', (array)($promotion['service_ids'] ?? []))),
            'services' => (array)($promotion['services'] ?? []),
            'service_label' => (string)($promotion['service_label'] ?? $this->service_label((array)($promotion['services'] ?? []))),
            'service_count' => (string)count((array)($promotion['services'] ?? [])),
            'cta_label' => (string)($promotion['cta_label'] ?? __('Book now', 'duo-desk-booking')),
            'cta_url' => '#duo-desk-promotion=' . $prefill_payload,
            'image_url' => (string)($promotion['image_url'] ?? ''),
            'status' => (string)($promotion['status'] ?? ''),
            'raw' => $promotion,
        ];
        self::$meta_by_post_id[$post_id] = $meta;

        return new WP_Post((object)[
            'ID' => $post_id,
            'post_author' => 0,
            'post_date' => current_time('mysql'),
            'post_date_gmt' => current_time('mysql', true),
            'post_content' => $meta['description'],
            'post_title' => $meta['title'],
            'post_excerpt' => $meta['description'],
            'post_status' => 'publish',
            'comment_status' => 'closed',
            'ping_status' => 'closed',
            'post_password' => '',
            'post_name' => sanitize_title($source_id),
            'to_ping' => '',
            'pinged' => '',
            'post_modified' => current_time('mysql'),
            'post_modified_gmt' => current_time('mysql', true),
            'post_content_filtered' => '',
            'post_parent' => 0,
            'guid' => $meta['cta_url'],
            'menu_order' => 0,
            'post_type' => self::POST_TYPE,
            'post_mime_type' => '',
            'comment_count' => 0,
            'filter' => 'raw',
        ]);
    }

    private function period_label(array $promotion): string {
        $start = (string)($promotion['starts_at'] ?? '');
        $end = (string)($promotion['ends_at'] ?? '');
        if ($start && $end) {
            return date_i18n(get_option('date_format'), strtotime($start)) . ' - ' . date_i18n(get_option('date_format'), strtotime($end));
        }
        if ($start) {
            return sprintf(__('from %s', 'duo-desk-booking'), date_i18n(get_option('date_format'), strtotime($start)));
        }
        if ($end) {
            return sprintf(__('until %s', 'duo-desk-booking'), date_i18n(get_option('date_format'), strtotime($end)));
        }

        return '';
    }

    private function service_label(array $services): string {
        $titles = [];
        foreach ($services as $service) {
            if (is_array($service) && !empty($service['title'])) {
                $titles[] = (string)$service['title'];
            }
        }

        if (empty($titles)) {
            return '';
        }

        if (count($titles) <= 2) {
            return implode(', ', $titles);
        }

        return $titles[0] . ', ' . $titles[1] . ' +' . (count($titles) - 2);
    }

}
