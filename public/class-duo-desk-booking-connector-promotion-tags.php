<?php

defined('ABSPATH') || exit;

if (!class_exists('\Elementor\Core\DynamicTags\Tag')) {
    return;
}

abstract class Duo_Desk_Promotion_Text_Tag_Base extends \Elementor\Core\DynamicTags\Tag {
    public function get_group(): string {
        return 'duo-desk-promotion';
    }

    public function get_categories(): array {
        return [\Elementor\Modules\DynamicTags\Module::TEXT_CATEGORY];
    }

    public function render(): void {
        echo esc_html($this->field_value());
    }

    protected function promotion(): array {
        return Duo_Desk_Booking_Connector_Promotions::promotion_for_post((int)get_the_ID());
    }

    abstract protected function field_value(): string;
}

final class Duo_Desk_Promotion_Title_Tag extends Duo_Desk_Promotion_Text_Tag_Base {
    public function get_name(): string { return 'duo_desk_promotion_title'; }
    public function get_title(): string { return __('Promotion title', 'duo-desk-booking'); }
    protected function field_value(): string { return (string)($this->promotion()['title'] ?? ''); }
}

final class Duo_Desk_Promotion_Description_Tag extends Duo_Desk_Promotion_Text_Tag_Base {
    public function get_name(): string { return 'duo_desk_promotion_description'; }
    public function get_title(): string { return __('Promotion description', 'duo-desk-booking'); }
    protected function field_value(): string { return (string)($this->promotion()['description'] ?? ''); }
}

final class Duo_Desk_Promotion_Badge_Tag extends Duo_Desk_Promotion_Text_Tag_Base {
    public function get_name(): string { return 'duo_desk_promotion_badge'; }
    public function get_title(): string { return __('Promotion badge', 'duo-desk-booking'); }
    protected function field_value(): string { return (string)($this->promotion()['badge'] ?? ''); }
}

final class Duo_Desk_Promotion_Discount_Tag extends Duo_Desk_Promotion_Text_Tag_Base {
    public function get_name(): string { return 'duo_desk_promotion_discount'; }
    public function get_title(): string { return __('Promotion discount', 'duo-desk-booking'); }
    protected function field_value(): string { return (string)($this->promotion()['discount_label'] ?? ''); }
}

final class Duo_Desk_Promotion_Period_Tag extends Duo_Desk_Promotion_Text_Tag_Base {
    public function get_name(): string { return 'duo_desk_promotion_period'; }
    public function get_title(): string { return __('Promotion period', 'duo-desk-booking'); }
    protected function field_value(): string { return (string)($this->promotion()['period'] ?? ''); }
}

final class Duo_Desk_Promotion_CTA_Label_Tag extends Duo_Desk_Promotion_Text_Tag_Base {
    public function get_name(): string { return 'duo_desk_promotion_cta_label'; }
    public function get_title(): string { return __('Promotion CTA label', 'duo-desk-booking'); }
    protected function field_value(): string { return (string)($this->promotion()['cta_label'] ?? ''); }
}

final class Duo_Desk_Promotion_CTA_URL_Tag extends \Elementor\Core\DynamicTags\Tag {
    public function get_name(): string { return 'duo_desk_promotion_cta_url'; }
    public function get_title(): string { return __('Promotion CTA URL', 'duo-desk-booking'); }
    public function get_group(): string { return 'duo-desk-promotion'; }
    public function get_categories(): array { return [\Elementor\Modules\DynamicTags\Module::URL_CATEGORY]; }

    public function render(): void {
        $promotion = Duo_Desk_Booking_Connector_Promotions::promotion_for_post((int)get_the_ID());
        echo esc_url((string)($promotion['cta_url'] ?? '#'));
    }
}

if (class_exists('\Elementor\Core\DynamicTags\Data_Tag')) {
    final class Duo_Desk_Promotion_Image_Tag extends \Elementor\Core\DynamicTags\Data_Tag {
        public function get_name(): string { return 'duo_desk_promotion_image'; }
        public function get_title(): string { return __('Promotion image', 'duo-desk-booking'); }
        public function get_group(): string { return 'duo-desk-promotion'; }
        public function get_categories(): array { return [\Elementor\Modules\DynamicTags\Module::IMAGE_CATEGORY]; }

        public function get_value(array $options = []) {
            $promotion = Duo_Desk_Booking_Connector_Promotions::promotion_for_post((int)get_the_ID());
            return ['id' => 0, 'url' => (string)($promotion['image_url'] ?? '')];
        }
    }
}
