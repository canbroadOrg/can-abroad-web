-- CANBROAD Study Abroad Consultancy
-- Additive migration 002: Cloudinary media_assets catalog + optional public_id columns
-- MySQL 8.0+ and Hostinger MariaDB 10.6+ compatible
-- Preserves all existing seeded data and local /images/ paths without modification

CREATE TABLE IF NOT EXISTS `media_assets` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `cloudinary_public_id` VARCHAR(255) NOT NULL,
  `secure_url` VARCHAR(500) NOT NULL,
  `original_filename` VARCHAR(255) NOT NULL,
  `resource_type` VARCHAR(32) NOT NULL DEFAULT 'image',
  `format` VARCHAR(32) NOT NULL,
  `width` INT UNSIGNED NULL,
  `height` INT UNSIGNED NULL,
  `bytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `folder` VARCHAR(160) NOT NULL,
  `category` VARCHAR(64) NOT NULL DEFAULT 'general',
  `alt_text` VARCHAR(255) NULL,
  `uploaded_by_admin_id` BIGINT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_media_assets_public_id` (`cloudinary_public_id`),
  KEY `idx_media_assets_secure_url` (`secure_url`(255)),
  KEY `idx_media_assets_category_created` (`category`, `created_at`),
  KEY `idx_media_assets_folder` (`folder`),
  KEY `idx_media_assets_filename` (`original_filename`),
  CONSTRAINT `fk_media_assets_admin`
    FOREIGN KEY (`uploaded_by_admin_id`) REFERENCES `admin_users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `office_locations`
  ADD COLUMN `image_public_id` VARCHAR(255) NULL AFTER `image_alt`;

ALTER TABLE `page_metadata`
  ADD COLUMN `og_image_public_id` VARCHAR(255) NULL AFTER `og_image_alt`;

ALTER TABLE `page_sections`
  ADD COLUMN `image_public_id` VARCHAR(255) NULL AFTER `image_alt`;

ALTER TABLE `destinations`
  ADD COLUMN `image_public_id` VARCHAR(255) NULL AFTER `image_alt`;

ALTER TABLE `services`
  ADD COLUMN `image_public_id` VARCHAR(255) NULL AFTER `image_alt`;

ALTER TABLE `testimonials`
  ADD COLUMN `photo_public_id` VARCHAR(255) NULL AFTER `photo_alt`;

ALTER TABLE `blog_posts`
  ADD COLUMN `featured_image_public_id` VARCHAR(255) NULL AFTER `featured_image_alt`;

ALTER TABLE `partner_universities`
  ADD COLUMN `logo_public_id` VARCHAR(255) NULL AFTER `logo_alt`;

ALTER TABLE `events`
  ADD COLUMN `image_public_id` VARCHAR(255) NULL AFTER `image_alt`;
