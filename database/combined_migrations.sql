-- ============================================================================
-- CANBROAD Study Abroad Consultancy - Combined Migrations (001 through 004)
-- Generated without modifying original migration files
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BEGIN: 001_initial_schema.sql
-- ----------------------------------------------------------------------------
-- CANBROAD Study Abroad Consultancy
-- Initial 21-table normalized schema (MySQL 8.0+ and Hostinger MariaDB compatible)
-- Default engine: InnoDB, Charset: utf8mb4, Collation: utf8mb4_unicode_ci

-- ============================================================================
-- A. SYSTEM AND AUTHENTICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS `schema_migrations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `version` VARCHAR(64) NOT NULL,
  `filename` VARCHAR(255) NOT NULL,
  `checksum` CHAR(64) NOT NULL,
  `applied_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `execution_time_ms` INT UNSIGNED NOT NULL DEFAULT 0,
  `status` VARCHAR(32) NOT NULL DEFAULT 'applied',
  `notes` VARCHAR(500) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_schema_migrations_version` (`version`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `role` VARCHAR(50) NOT NULL DEFAULT 'admin',
  `password_hash` VARCHAR(255) NOT NULL,
  `password_salt` VARCHAR(128) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_users_email` (`email`),
  KEY `idx_admin_users_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_user_id` BIGINT UNSIGNED NOT NULL,
  `token_hash` CHAR(64) NOT NULL,
  `ip_address` VARCHAR(64) NULL,
  `user_agent` VARCHAR(512) NULL,
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME NULL,
  `last_seen_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_sessions_token_hash` (`token_hash`),
  KEY `idx_admin_sessions_user` (`admin_user_id`),
  KEY `idx_admin_sessions_expires` (`expires_at`),
  CONSTRAINT `fk_admin_sessions_user`
    FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- B. WEBSITE SETTINGS AND PAGES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `setting_key` VARCHAR(120) NOT NULL,
  `setting_group` VARCHAR(64) NOT NULL,
  `label` VARCHAR(150) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `value_type` VARCHAR(32) NOT NULL DEFAULT 'text',
  `description` VARCHAR(500) NULL,
  `is_public` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_site_settings_key` (`setting_key`),
  KEY `idx_site_settings_group` (`setting_group`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `office_locations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(100) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `office_title` VARCHAR(150) NOT NULL,
  `badge_label` VARCHAR(150) NOT NULL,
  `area_label` VARCHAR(150) NOT NULL,
  `address_line_1` VARCHAR(255) NOT NULL,
  `address_line_2` VARCHAR(255) NULL,
  `address_line_3` VARCHAR(255) NULL,
  `locality` VARCHAR(100) NOT NULL,
  `region` VARCHAR(100) NOT NULL,
  `postal_code` VARCHAR(32) NOT NULL,
  `country_code` VARCHAR(10) NOT NULL DEFAULT 'IN',
  `phone_primary` VARCHAR(50) NULL,
  `phone_secondary` VARCHAR(50) NULL,
  `email` VARCHAR(191) NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `image_alt` VARCHAR(255) NOT NULL,
  `maps_search_url` VARCHAR(1000) NOT NULL,
  `maps_embed_url` VARCHAR(1000) NULL,
  `is_primary` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_office_locations_slug` (`slug`),
  KEY `idx_office_locations_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `page_metadata` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `route_path` VARCHAR(191) NOT NULL,
  `page_key` VARCHAR(80) NOT NULL,
  `page_label` VARCHAR(120) NOT NULL,
  `seo_title` VARCHAR(160) NOT NULL,
  `seo_description` VARCHAR(500) NOT NULL,
  `og_image_url` VARCHAR(500) NULL,
  `og_image_alt` VARCHAR(255) NULL,
  `no_index` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_page_metadata_route_path` (`route_path`),
  KEY `idx_page_metadata_key` (`page_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `page_sections` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `page_key` VARCHAR(80) NOT NULL,
  `section_key` VARCHAR(100) NOT NULL,
  `section_label` VARCHAR(150) NOT NULL,
  `eyebrow` VARCHAR(150) NULL,
  `heading_before` VARCHAR(255) NULL,
  `heading_highlight` VARCHAR(255) NULL,
  `heading_after` VARCHAR(255) NULL,
  `heading_full` VARCHAR(300) NULL,
  `subtitle` VARCHAR(500) NULL,
  `body` MEDIUMTEXT NULL,
  `body_secondary` MEDIUMTEXT NULL,
  `cta_primary_label` VARCHAR(120) NULL,
  `cta_primary_href` VARCHAR(255) NULL,
  `cta_secondary_label` VARCHAR(120) NULL,
  `cta_secondary_href` VARCHAR(255) NULL,
  `image_url` VARCHAR(500) NULL,
  `image_alt` VARCHAR(255) NULL,
  `extra_json` MEDIUMTEXT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_page_sections_page_section` (`page_key`, `section_key`),
  KEY `idx_page_sections_order` (`page_key`, `is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- C. MAIN CONTENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `stats` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `stat_key` VARCHAR(64) NOT NULL,
  `value` INT UNSIGNED NOT NULL,
  `suffix` VARCHAR(16) NOT NULL DEFAULT '+',
  `label` VARCHAR(120) NOT NULL,
  `description` VARCHAR(255) NULL,
  `icon_name` VARCHAR(64) NOT NULL DEFAULT 'Globe',
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stats_key` (`stat_key`),
  KEY `idx_stats_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `destinations` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(120) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `cta_label` VARCHAR(120) NOT NULL,
  `summary` TEXT NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `image_alt` VARCHAR(255) NOT NULL,
  `capital` VARCHAR(120) NOT NULL,
  `language` VARCHAR(150) NOT NULL,
  `currency` VARCHAR(120) NOT NULL,
  `article_title` VARCHAR(300) NOT NULL,
  `seo_title` VARCHAR(160) NULL,
  `seo_description` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_destinations_slug` (`slug`),
  KEY `idx_destinations_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `destination_sections` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `destination_id` BIGINT UNSIGNED NOT NULL,
  `heading` VARCHAR(255) NOT NULL,
  `body` MEDIUMTEXT NOT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_destination_sections_order` (`destination_id`, `display_order`),
  KEY `idx_destination_sections_dest` (`destination_id`),
  CONSTRAINT `fk_destination_sections_dest`
    FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `services` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(120) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `short_title` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  `image_url` VARCHAR(500) NOT NULL,
  `image_alt` VARCHAR(255) NOT NULL,
  `seo_title` VARCHAR(160) NULL,
  `seo_description` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_services_slug` (`slug`),
  KEY `idx_services_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `service_highlights` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `service_id` BIGINT UNSIGNED NOT NULL,
  `highlight_text` VARCHAR(500) NOT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_service_highlights_order` (`service_id`, `display_order`),
  KEY `idx_service_highlights_service` (`service_id`),
  CONSTRAINT `fk_service_highlights_service`
    FOREIGN KEY (`service_id`) REFERENCES `services` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `intakes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `destination_id` BIGINT UNSIGNED NOT NULL,
  `seasons` VARCHAR(255) NOT NULL,
  `notes` TEXT NULL,
  `disclaimer` TEXT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_intakes_destination_id` (`destination_id`),
  KEY `idx_intakes_active_featured_order` (`is_active`, `is_featured`, `display_order`),
  CONSTRAINT `fk_intakes_destination`
    FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `testimonials` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(120) NOT NULL,
  `student_name` VARCHAR(150) NOT NULL,
  `quote` TEXT NOT NULL,
  `destination_label` VARCHAR(150) NULL,
  `university_label` VARCHAR(200) NULL,
  `photo_url` VARCHAR(500) NOT NULL,
  `photo_alt` VARCHAR(255) NOT NULL,
  `photo_position` VARCHAR(64) NOT NULL DEFAULT '50% 25%',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_testimonials_slug` (`slug`),
  KEY `idx_testimonials_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `blog_posts` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(160) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `excerpt` TEXT NOT NULL,
  `content` MEDIUMTEXT NULL,
  `featured_image_url` VARCHAR(500) NOT NULL,
  `featured_image_alt` VARCHAR(255) NOT NULL,
  `status` VARCHAR(32) NOT NULL DEFAULT 'published',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `published_at` DATETIME NULL,
  `seo_title` VARCHAR(160) NULL,
  `seo_description` VARCHAR(500) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_blog_posts_slug` (`slug`),
  KEY `idx_blog_posts_status_order` (`status`, `display_order`, `published_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- D. EDUCATION AND LEAD MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `study_levels` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(80) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `short_code` VARCHAR(32) NOT NULL,
  `description` VARCHAR(255) NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_study_levels_slug` (`slug`),
  KEY `idx_study_levels_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `study_areas` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(80) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `description` VARCHAR(500) NOT NULL,
  `icon_name` VARCHAR(64) NOT NULL DEFAULT 'Compass',
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_study_areas_slug` (`slug`),
  KEY `idx_study_areas_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `partner_universities` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(160) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `destination_id` BIGINT UNSIGNED NOT NULL,
  `city` VARCHAR(120) NULL,
  `website_url` VARCHAR(500) NULL,
  `logo_url` VARCHAR(500) NULL,
  `logo_alt` VARCHAR(255) NULL,
  `description` TEXT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_partner_universities_slug` (`slug`),
  KEY `idx_partner_universities_dest_active` (`destination_id`, `is_active`, `display_order`),
  CONSTRAINT `fk_partner_universities_dest`
    FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `courses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(180) NOT NULL,
  `title` VARCHAR(220) NOT NULL,
  `destination_id` BIGINT UNSIGNED NOT NULL,
  `study_level_id` BIGINT UNSIGNED NOT NULL,
  `study_area_id` BIGINT UNSIGNED NOT NULL,
  `university_id` BIGINT UNSIGNED NULL,
  `duration` VARCHAR(100) NULL,
  `intake_months` VARCHAR(150) NULL,
  `tuition_note` VARCHAR(255) NULL,
  `description` MEDIUMTEXT NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_courses_slug` (`slug`),
  KEY `idx_courses_filters` (`is_active`, `destination_id`, `study_level_id`, `study_area_id`),
  KEY `idx_courses_university` (`university_id`),
  CONSTRAINT `fk_courses_destination`
    FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_courses_study_level`
    FOREIGN KEY (`study_level_id`) REFERENCES `study_levels` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_courses_study_area`
    FOREIGN KEY (`study_area_id`) REFERENCES `study_areas` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_courses_university`
    FOREIGN KEY (`university_id`) REFERENCES `partner_universities` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `events` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(160) NOT NULL,
  `title` VARCHAR(220) NOT NULL,
  `event_type` VARCHAR(80) NOT NULL DEFAULT 'Counselling Fair',
  `event_date` DATETIME NOT NULL,
  `end_date` DATETIME NULL,
  `date_label` VARCHAR(120) NULL,
  `location` VARCHAR(220) NOT NULL,
  `mode` VARCHAR(50) NOT NULL DEFAULT 'In-Person',
  `destination_id` BIGINT UNSIGNED NULL,
  `description` MEDIUMTEXT NOT NULL,
  `image_url` VARCHAR(500) NULL,
  `image_alt` VARCHAR(255) NULL,
  `registration_url` VARCHAR(500) NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_events_slug` (`slug`),
  KEY `idx_events_active_date` (`is_active`, `event_date`, `display_order`),
  KEY `idx_events_destination` (`destination_id`),
  CONSTRAINT `fk_events_destination`
    FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `enquiries` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `destination_name` VARCHAR(120) NULL,
  `destination_id` BIGINT UNSIGNED NULL,
  `study_level` VARCHAR(100) NULL,
  `message` TEXT NULL,
  `source_page` VARCHAR(120) NOT NULL DEFAULT 'website',
  `status` VARCHAR(32) NOT NULL DEFAULT 'new',
  `admin_notes` MEDIUMTEXT NULL,
  `assigned_admin_id` BIGINT UNSIGNED NULL,
  `ip_address` VARCHAR(64) NULL,
  `user_agent` VARCHAR(512) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_enquiries_status_created` (`status`, `created_at`),
  KEY `idx_enquiries_email` (`email`),
  KEY `idx_enquiries_dest` (`destination_id`),
  KEY `idx_enquiries_assigned_admin` (`assigned_admin_id`),
  CONSTRAINT `fk_enquiries_destination`
    FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enquiries_assigned_admin`
    FOREIGN KEY (`assigned_admin_id`) REFERENCES `admin_users` (`id`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- END: 001_initial_schema.sql

-- ----------------------------------------------------------------------------
-- BEGIN: 002_media_assets.sql
-- ----------------------------------------------------------------------------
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

-- END: 002_media_assets.sql

-- ----------------------------------------------------------------------------
-- BEGIN: 003_accepted_students.sql
-- ----------------------------------------------------------------------------
-- ============================================================================
-- 003_accepted_students.sql
-- Additive schema for CMS-managed Accepted Students acceptance showcase cards
-- ============================================================================

CREATE TABLE IF NOT EXISTS `accepted_students` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(160) NOT NULL,
  `student_name` VARCHAR(150) NOT NULL,
  `university_name` VARCHAR(220) NOT NULL,
  `course_name` VARCHAR(220) NOT NULL,
  `destination_label` VARCHAR(120) NULL,
  `photo_url` VARCHAR(500) NOT NULL,
  `photo_alt` VARCHAR(255) NOT NULL,
  `photo_public_id` VARCHAR(255) NULL,
  `photo_position` VARCHAR(40) NOT NULL DEFAULT '50% 20%',
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_accepted_students_slug` (`slug`),
  KEY `idx_accepted_students_active_order` (`is_active`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- END: 003_accepted_students.sql

-- ----------------------------------------------------------------------------
-- BEGIN: 004_cloudinary_media_urls.sql
-- ----------------------------------------------------------------------------
-- ============================================================================
-- 004_cloudinary_media_urls.sql
-- Idempotent migration: register migrated assets in media_assets and replace
-- local /images/... paths with Cloudinary secure URLs and public IDs.
-- ============================================================================

-- 1. Register all 31 migrated Cloudinary assets in media_assets
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/blogs/benefits-of-studying-abroad', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', 'benefits-of-studying-abroad.jpg', 'image', 'jpg', 600, 373, 34732, 'canbroad/blogs', 'blogs')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/blogs/choose-the-right-program', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', 'choose-the-right-program.jpg', 'image', 'jpg', 600, 373, 30904, 'canbroad/blogs', 'blogs')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/blogs/financial-planning', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', 'financial-planning.jpg', 'image', 'jpg', 600, 373, 33687, 'canbroad/blogs', 'blogs')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/blogs/navigating-cultural-differences', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', 'navigating-cultural-differences.jpg', 'image', 'jpg', 600, 373, 52757, 'canbroad/blogs', 'blogs')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/blogs/successful-study-abroad-tips', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', 'successful-study-abroad-tips.jpg', 'image', 'jpg', 600, 373, 36246, 'canbroad/blogs', 'blogs')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/general/canbroad-logo-white', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', 'canbroad-logo-white.png', 'image', 'png', 757, 603, 27246, 'canbroad/general', 'general')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/general/canbroad-logo', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', 'canbroad-logo.png', 'image', 'png', 472, 375, 19906, 'canbroad/general', 'general')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/australia', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', 'australia.jpg', 'image', 'jpg', 815, 500, 52349, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/canada', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', 'canada.jpg', 'image', 'jpg', 848, 579, 56975, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/france', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', 'france.jpg', 'image', 'jpg', 670, 450, 35880, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/germany', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', 'germany.jpg', 'image', 'jpg', 1600, 1135, 353057, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/poland', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', 'poland.png', 'image', 'png', 1168, 641, 277619, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/switzerland', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', 'switzerland.jpg', 'image', 'jpg', 569, 310, 35011, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/united-kingdom', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', 'united-kingdom.jpg', 'image', 'jpg', 1000, 667, 80079, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/destinations/united-states', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', 'united-states.jpg', 'image', 'jpg', 1200, 675, 127680, 'canbroad/destinations', 'destinations')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/pages/graduation', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', 'graduation.jpg', 'image', 'jpg', 1264, 848, 904872, 'canbroad/pages', 'pages')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/pages/hero-student-cutout', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', 'hero-student-cutout.png', 'image', 'png', 701, 1081, 1227667, 'canbroad/pages', 'pages')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/pages/hero-student', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', 'hero-student.jpg', 'image', 'jpg', 896, 1200, 625822, 'canbroad/pages', 'pages')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/offices/counselling', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', 'counselling.jpg', 'image', 'jpg', 1200, 896, 754758, 'canbroad/offices', 'offices')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/services/accommodation-assistance', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', 'accommodation-assistance.jpg', 'image', 'jpg', 1600, 1067, 76647, 'canbroad/services', 'services')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/services/course-advice', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', 'course-advice.jpg', 'image', 'jpg', 1600, 1380, 103887, 'canbroad/services', 'services')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/services/study-abroad-counselling', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', 'study-abroad-counselling.jpg', 'image', 'jpg', 1600, 1000, 62987, 'canbroad/services', 'services')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/services/university-application-processing', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', 'university-application-processing.jpg', 'image', 'jpg', 1600, 1463, 144461, 'canbroad/services', 'services')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/services/visa-application-assistance', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', 'visa-application-assistance.jpg', 'image', 'jpg', 1600, 1411, 168914, 'canbroad/services', 'services')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/testimonials/amal', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', 'amal.png', 'image', 'png', 390, 539, 103241, 'canbroad/testimonials', 'testimonials')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/testimonials/ashik-anish', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', 'ashik-anish.png', 'image', 'png', 427, 390, 90206, 'canbroad/testimonials', 'testimonials')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/testimonials/mayoogh-muraleedharan', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', 'mayoogh-muraleedharan.png', 'image', 'png', 537, 465, 97262, 'canbroad/testimonials', 'testimonials')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/testimonials/milen-shibu', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', 'milen-shibu.png', 'image', 'png', 414, 404, 90462, 'canbroad/testimonials', 'testimonials')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/testimonials/nabeel', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', 'nabeel.png', 'image', 'png', 472, 608, 140527, 'canbroad/testimonials', 'testimonials')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/testimonials/sharon-das', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', 'sharon-das.png', 'image', 'png', 444, 434, 85640, 'canbroad/testimonials', 'testimonials')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);
INSERT INTO `media_assets` (`cloudinary_public_id`, `secure_url`, `original_filename`, `resource_type`, `format`, `width`, `height`, `bytes`, `folder`, `category`)
VALUES ('canbroad/universities/campus', 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', 'campus.jpg', 'image', 'jpg', 1376, 768, 1007966, 'canbroad/universities', 'universities')
ON DUPLICATE KEY UPDATE `secure_url` = VALUES(`secure_url`), `width` = VALUES(`width`), `height` = VALUES(`height`), `bytes` = VALUES(`bytes`), `folder` = VALUES(`folder`), `category` = VALUES(`category`);

-- 2. Update media URLs and public IDs across content tables

-- office_locations
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `image_public_id` = 'canbroad/blogs/financial-planning' WHERE `image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `image_public_id` = 'canbroad/general/canbroad-logo' WHERE `image_url` = '/images/branding/canbroad-logo.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `image_public_id` = 'canbroad/destinations/australia' WHERE `image_url` = '/images/destinations/australia.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `image_public_id` = 'canbroad/destinations/canada' WHERE `image_url` = '/images/destinations/canada.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `image_public_id` = 'canbroad/destinations/france' WHERE `image_url` = '/images/destinations/france.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `image_public_id` = 'canbroad/destinations/germany' WHERE `image_url` = '/images/destinations/germany.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `image_public_id` = 'canbroad/destinations/poland' WHERE `image_url` = '/images/destinations/poland.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `image_public_id` = 'canbroad/destinations/switzerland' WHERE `image_url` = '/images/destinations/switzerland.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `image_public_id` = 'canbroad/destinations/united-states' WHERE `image_url` = '/images/destinations/united-states.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `image_public_id` = 'canbroad/pages/graduation' WHERE `image_url` = '/images/hero/graduation.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `image_public_id` = 'canbroad/pages/hero-student' WHERE `image_url` = '/images/hero/hero-student.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `image_public_id` = 'canbroad/offices/counselling' WHERE `image_url` = '/images/offices/counselling.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `image_public_id` = 'canbroad/services/course-advice' WHERE `image_url` = '/images/services/course-advice.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `image_public_id` = 'canbroad/services/university-application-processing' WHERE `image_url` = '/images/services/university-application-processing.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `image_public_id` = 'canbroad/testimonials/amal' WHERE `image_url` = '/images/testimonials/amal.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `image_public_id` = 'canbroad/testimonials/nabeel' WHERE `image_url` = '/images/testimonials/nabeel.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `image_url` = '/images/testimonials/sharon-das.png';
UPDATE `office_locations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `image_public_id` = 'canbroad/universities/campus' WHERE `image_url` = '/images/universities/campus.jpg';

-- page_metadata
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `og_image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `og_image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `og_image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `og_image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `og_image_public_id` = 'canbroad/blogs/financial-planning' WHERE `og_image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `og_image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `og_image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `og_image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `og_image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `og_image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `og_image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `og_image_public_id` = 'canbroad/general/canbroad-logo' WHERE `og_image_url` = '/images/branding/canbroad-logo.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `og_image_public_id` = 'canbroad/destinations/australia' WHERE `og_image_url` = '/images/destinations/australia.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `og_image_public_id` = 'canbroad/destinations/canada' WHERE `og_image_url` = '/images/destinations/canada.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `og_image_public_id` = 'canbroad/destinations/france' WHERE `og_image_url` = '/images/destinations/france.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `og_image_public_id` = 'canbroad/destinations/germany' WHERE `og_image_url` = '/images/destinations/germany.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `og_image_public_id` = 'canbroad/destinations/poland' WHERE `og_image_url` = '/images/destinations/poland.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `og_image_public_id` = 'canbroad/destinations/switzerland' WHERE `og_image_url` = '/images/destinations/switzerland.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `og_image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `og_image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `og_image_public_id` = 'canbroad/destinations/united-states' WHERE `og_image_url` = '/images/destinations/united-states.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `og_image_public_id` = 'canbroad/pages/graduation' WHERE `og_image_url` = '/images/hero/graduation.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `og_image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `og_image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `og_image_public_id` = 'canbroad/pages/hero-student' WHERE `og_image_url` = '/images/hero/hero-student.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `og_image_public_id` = 'canbroad/offices/counselling' WHERE `og_image_url` = '/images/offices/counselling.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `og_image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `og_image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `og_image_public_id` = 'canbroad/services/course-advice' WHERE `og_image_url` = '/images/services/course-advice.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `og_image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `og_image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `og_image_public_id` = 'canbroad/services/university-application-processing' WHERE `og_image_url` = '/images/services/university-application-processing.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `og_image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `og_image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `og_image_public_id` = 'canbroad/testimonials/amal' WHERE `og_image_url` = '/images/testimonials/amal.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `og_image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `og_image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `og_image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `og_image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `og_image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `og_image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `og_image_public_id` = 'canbroad/testimonials/nabeel' WHERE `og_image_url` = '/images/testimonials/nabeel.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `og_image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `og_image_url` = '/images/testimonials/sharon-das.png';
UPDATE `page_metadata` SET `og_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `og_image_public_id` = 'canbroad/universities/campus' WHERE `og_image_url` = '/images/universities/campus.jpg';

-- page_sections
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `image_public_id` = 'canbroad/blogs/financial-planning' WHERE `image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `image_public_id` = 'canbroad/general/canbroad-logo' WHERE `image_url` = '/images/branding/canbroad-logo.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `image_public_id` = 'canbroad/destinations/australia' WHERE `image_url` = '/images/destinations/australia.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `image_public_id` = 'canbroad/destinations/canada' WHERE `image_url` = '/images/destinations/canada.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `image_public_id` = 'canbroad/destinations/france' WHERE `image_url` = '/images/destinations/france.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `image_public_id` = 'canbroad/destinations/germany' WHERE `image_url` = '/images/destinations/germany.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `image_public_id` = 'canbroad/destinations/poland' WHERE `image_url` = '/images/destinations/poland.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `image_public_id` = 'canbroad/destinations/switzerland' WHERE `image_url` = '/images/destinations/switzerland.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `image_public_id` = 'canbroad/destinations/united-states' WHERE `image_url` = '/images/destinations/united-states.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `image_public_id` = 'canbroad/pages/graduation' WHERE `image_url` = '/images/hero/graduation.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `image_public_id` = 'canbroad/pages/hero-student' WHERE `image_url` = '/images/hero/hero-student.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `image_public_id` = 'canbroad/offices/counselling' WHERE `image_url` = '/images/offices/counselling.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `image_public_id` = 'canbroad/services/course-advice' WHERE `image_url` = '/images/services/course-advice.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `image_public_id` = 'canbroad/services/university-application-processing' WHERE `image_url` = '/images/services/university-application-processing.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `image_public_id` = 'canbroad/testimonials/amal' WHERE `image_url` = '/images/testimonials/amal.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `image_public_id` = 'canbroad/testimonials/nabeel' WHERE `image_url` = '/images/testimonials/nabeel.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `image_url` = '/images/testimonials/sharon-das.png';
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `image_public_id` = 'canbroad/universities/campus' WHERE `image_url` = '/images/universities/campus.jpg';

-- destinations
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `image_public_id` = 'canbroad/blogs/financial-planning' WHERE `image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `image_public_id` = 'canbroad/general/canbroad-logo' WHERE `image_url` = '/images/branding/canbroad-logo.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `image_public_id` = 'canbroad/destinations/australia' WHERE `image_url` = '/images/destinations/australia.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `image_public_id` = 'canbroad/destinations/canada' WHERE `image_url` = '/images/destinations/canada.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `image_public_id` = 'canbroad/destinations/france' WHERE `image_url` = '/images/destinations/france.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `image_public_id` = 'canbroad/destinations/germany' WHERE `image_url` = '/images/destinations/germany.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `image_public_id` = 'canbroad/destinations/poland' WHERE `image_url` = '/images/destinations/poland.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `image_public_id` = 'canbroad/destinations/switzerland' WHERE `image_url` = '/images/destinations/switzerland.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `image_public_id` = 'canbroad/destinations/united-states' WHERE `image_url` = '/images/destinations/united-states.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `image_public_id` = 'canbroad/pages/graduation' WHERE `image_url` = '/images/hero/graduation.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `image_public_id` = 'canbroad/pages/hero-student' WHERE `image_url` = '/images/hero/hero-student.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `image_public_id` = 'canbroad/offices/counselling' WHERE `image_url` = '/images/offices/counselling.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `image_public_id` = 'canbroad/services/course-advice' WHERE `image_url` = '/images/services/course-advice.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `image_public_id` = 'canbroad/services/university-application-processing' WHERE `image_url` = '/images/services/university-application-processing.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `image_public_id` = 'canbroad/testimonials/amal' WHERE `image_url` = '/images/testimonials/amal.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `image_public_id` = 'canbroad/testimonials/nabeel' WHERE `image_url` = '/images/testimonials/nabeel.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `image_url` = '/images/testimonials/sharon-das.png';
UPDATE `destinations` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `image_public_id` = 'canbroad/universities/campus' WHERE `image_url` = '/images/universities/campus.jpg';

-- services
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `image_public_id` = 'canbroad/blogs/financial-planning' WHERE `image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `image_public_id` = 'canbroad/general/canbroad-logo' WHERE `image_url` = '/images/branding/canbroad-logo.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `image_public_id` = 'canbroad/destinations/australia' WHERE `image_url` = '/images/destinations/australia.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `image_public_id` = 'canbroad/destinations/canada' WHERE `image_url` = '/images/destinations/canada.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `image_public_id` = 'canbroad/destinations/france' WHERE `image_url` = '/images/destinations/france.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `image_public_id` = 'canbroad/destinations/germany' WHERE `image_url` = '/images/destinations/germany.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `image_public_id` = 'canbroad/destinations/poland' WHERE `image_url` = '/images/destinations/poland.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `image_public_id` = 'canbroad/destinations/switzerland' WHERE `image_url` = '/images/destinations/switzerland.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `image_public_id` = 'canbroad/destinations/united-states' WHERE `image_url` = '/images/destinations/united-states.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `image_public_id` = 'canbroad/pages/graduation' WHERE `image_url` = '/images/hero/graduation.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `image_public_id` = 'canbroad/pages/hero-student' WHERE `image_url` = '/images/hero/hero-student.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `image_public_id` = 'canbroad/offices/counselling' WHERE `image_url` = '/images/offices/counselling.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `image_public_id` = 'canbroad/services/course-advice' WHERE `image_url` = '/images/services/course-advice.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `image_public_id` = 'canbroad/services/university-application-processing' WHERE `image_url` = '/images/services/university-application-processing.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `image_public_id` = 'canbroad/testimonials/amal' WHERE `image_url` = '/images/testimonials/amal.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `image_public_id` = 'canbroad/testimonials/nabeel' WHERE `image_url` = '/images/testimonials/nabeel.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `image_url` = '/images/testimonials/sharon-das.png';
UPDATE `services` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `image_public_id` = 'canbroad/universities/campus' WHERE `image_url` = '/images/universities/campus.jpg';

-- testimonials
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `photo_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `photo_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `photo_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `photo_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `photo_public_id` = 'canbroad/blogs/financial-planning' WHERE `photo_url` = '/images/blogs/financial-planning.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `photo_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `photo_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `photo_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `photo_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `photo_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `photo_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `photo_public_id` = 'canbroad/general/canbroad-logo' WHERE `photo_url` = '/images/branding/canbroad-logo.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `photo_public_id` = 'canbroad/destinations/australia' WHERE `photo_url` = '/images/destinations/australia.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `photo_public_id` = 'canbroad/destinations/canada' WHERE `photo_url` = '/images/destinations/canada.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `photo_public_id` = 'canbroad/destinations/france' WHERE `photo_url` = '/images/destinations/france.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `photo_public_id` = 'canbroad/destinations/germany' WHERE `photo_url` = '/images/destinations/germany.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `photo_public_id` = 'canbroad/destinations/poland' WHERE `photo_url` = '/images/destinations/poland.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `photo_public_id` = 'canbroad/destinations/switzerland' WHERE `photo_url` = '/images/destinations/switzerland.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `photo_public_id` = 'canbroad/destinations/united-kingdom' WHERE `photo_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `photo_public_id` = 'canbroad/destinations/united-states' WHERE `photo_url` = '/images/destinations/united-states.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `photo_public_id` = 'canbroad/pages/graduation' WHERE `photo_url` = '/images/hero/graduation.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `photo_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `photo_url` = '/images/hero/hero-student-cutout.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `photo_public_id` = 'canbroad/pages/hero-student' WHERE `photo_url` = '/images/hero/hero-student.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `photo_public_id` = 'canbroad/offices/counselling' WHERE `photo_url` = '/images/offices/counselling.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `photo_public_id` = 'canbroad/services/accommodation-assistance' WHERE `photo_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `photo_public_id` = 'canbroad/services/course-advice' WHERE `photo_url` = '/images/services/course-advice.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `photo_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `photo_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `photo_public_id` = 'canbroad/services/university-application-processing' WHERE `photo_url` = '/images/services/university-application-processing.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `photo_public_id` = 'canbroad/services/visa-application-assistance' WHERE `photo_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `photo_public_id` = 'canbroad/testimonials/amal' WHERE `photo_url` = '/images/testimonials/amal.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `photo_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `photo_url` = '/images/testimonials/ashik-anish.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `photo_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `photo_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `photo_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `photo_url` = '/images/testimonials/milen-shibu.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `photo_public_id` = 'canbroad/testimonials/nabeel' WHERE `photo_url` = '/images/testimonials/nabeel.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `photo_public_id` = 'canbroad/testimonials/sharon-das' WHERE `photo_url` = '/images/testimonials/sharon-das.png';
UPDATE `testimonials` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `photo_public_id` = 'canbroad/universities/campus' WHERE `photo_url` = '/images/universities/campus.jpg';

-- accepted_students
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `photo_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `photo_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `photo_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `photo_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `photo_public_id` = 'canbroad/blogs/financial-planning' WHERE `photo_url` = '/images/blogs/financial-planning.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `photo_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `photo_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `photo_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `photo_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `photo_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `photo_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `photo_public_id` = 'canbroad/general/canbroad-logo' WHERE `photo_url` = '/images/branding/canbroad-logo.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `photo_public_id` = 'canbroad/destinations/australia' WHERE `photo_url` = '/images/destinations/australia.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `photo_public_id` = 'canbroad/destinations/canada' WHERE `photo_url` = '/images/destinations/canada.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `photo_public_id` = 'canbroad/destinations/france' WHERE `photo_url` = '/images/destinations/france.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `photo_public_id` = 'canbroad/destinations/germany' WHERE `photo_url` = '/images/destinations/germany.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `photo_public_id` = 'canbroad/destinations/poland' WHERE `photo_url` = '/images/destinations/poland.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `photo_public_id` = 'canbroad/destinations/switzerland' WHERE `photo_url` = '/images/destinations/switzerland.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `photo_public_id` = 'canbroad/destinations/united-kingdom' WHERE `photo_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `photo_public_id` = 'canbroad/destinations/united-states' WHERE `photo_url` = '/images/destinations/united-states.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `photo_public_id` = 'canbroad/pages/graduation' WHERE `photo_url` = '/images/hero/graduation.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `photo_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `photo_url` = '/images/hero/hero-student-cutout.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `photo_public_id` = 'canbroad/pages/hero-student' WHERE `photo_url` = '/images/hero/hero-student.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `photo_public_id` = 'canbroad/offices/counselling' WHERE `photo_url` = '/images/offices/counselling.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `photo_public_id` = 'canbroad/services/accommodation-assistance' WHERE `photo_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `photo_public_id` = 'canbroad/services/course-advice' WHERE `photo_url` = '/images/services/course-advice.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `photo_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `photo_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `photo_public_id` = 'canbroad/services/university-application-processing' WHERE `photo_url` = '/images/services/university-application-processing.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `photo_public_id` = 'canbroad/services/visa-application-assistance' WHERE `photo_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `photo_public_id` = 'canbroad/testimonials/amal' WHERE `photo_url` = '/images/testimonials/amal.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `photo_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `photo_url` = '/images/testimonials/ashik-anish.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `photo_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `photo_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `photo_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `photo_url` = '/images/testimonials/milen-shibu.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `photo_public_id` = 'canbroad/testimonials/nabeel' WHERE `photo_url` = '/images/testimonials/nabeel.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `photo_public_id` = 'canbroad/testimonials/sharon-das' WHERE `photo_url` = '/images/testimonials/sharon-das.png';
UPDATE `accepted_students` SET `photo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `photo_public_id` = 'canbroad/universities/campus' WHERE `photo_url` = '/images/universities/campus.jpg';

-- blog_posts
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `featured_image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `featured_image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `featured_image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `featured_image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `featured_image_public_id` = 'canbroad/blogs/financial-planning' WHERE `featured_image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `featured_image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `featured_image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `featured_image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `featured_image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `featured_image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `featured_image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `featured_image_public_id` = 'canbroad/general/canbroad-logo' WHERE `featured_image_url` = '/images/branding/canbroad-logo.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `featured_image_public_id` = 'canbroad/destinations/australia' WHERE `featured_image_url` = '/images/destinations/australia.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `featured_image_public_id` = 'canbroad/destinations/canada' WHERE `featured_image_url` = '/images/destinations/canada.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `featured_image_public_id` = 'canbroad/destinations/france' WHERE `featured_image_url` = '/images/destinations/france.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `featured_image_public_id` = 'canbroad/destinations/germany' WHERE `featured_image_url` = '/images/destinations/germany.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `featured_image_public_id` = 'canbroad/destinations/poland' WHERE `featured_image_url` = '/images/destinations/poland.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `featured_image_public_id` = 'canbroad/destinations/switzerland' WHERE `featured_image_url` = '/images/destinations/switzerland.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `featured_image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `featured_image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `featured_image_public_id` = 'canbroad/destinations/united-states' WHERE `featured_image_url` = '/images/destinations/united-states.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `featured_image_public_id` = 'canbroad/pages/graduation' WHERE `featured_image_url` = '/images/hero/graduation.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `featured_image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `featured_image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `featured_image_public_id` = 'canbroad/pages/hero-student' WHERE `featured_image_url` = '/images/hero/hero-student.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `featured_image_public_id` = 'canbroad/offices/counselling' WHERE `featured_image_url` = '/images/offices/counselling.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `featured_image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `featured_image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `featured_image_public_id` = 'canbroad/services/course-advice' WHERE `featured_image_url` = '/images/services/course-advice.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `featured_image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `featured_image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `featured_image_public_id` = 'canbroad/services/university-application-processing' WHERE `featured_image_url` = '/images/services/university-application-processing.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `featured_image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `featured_image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `featured_image_public_id` = 'canbroad/testimonials/amal' WHERE `featured_image_url` = '/images/testimonials/amal.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `featured_image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `featured_image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `featured_image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `featured_image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `featured_image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `featured_image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `featured_image_public_id` = 'canbroad/testimonials/nabeel' WHERE `featured_image_url` = '/images/testimonials/nabeel.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `featured_image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `featured_image_url` = '/images/testimonials/sharon-das.png';
UPDATE `blog_posts` SET `featured_image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `featured_image_public_id` = 'canbroad/universities/campus' WHERE `featured_image_url` = '/images/universities/campus.jpg';

-- partner_universities
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `logo_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `logo_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `logo_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `logo_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `logo_public_id` = 'canbroad/blogs/financial-planning' WHERE `logo_url` = '/images/blogs/financial-planning.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `logo_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `logo_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `logo_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `logo_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `logo_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `logo_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `logo_public_id` = 'canbroad/general/canbroad-logo' WHERE `logo_url` = '/images/branding/canbroad-logo.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `logo_public_id` = 'canbroad/destinations/australia' WHERE `logo_url` = '/images/destinations/australia.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `logo_public_id` = 'canbroad/destinations/canada' WHERE `logo_url` = '/images/destinations/canada.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `logo_public_id` = 'canbroad/destinations/france' WHERE `logo_url` = '/images/destinations/france.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `logo_public_id` = 'canbroad/destinations/germany' WHERE `logo_url` = '/images/destinations/germany.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `logo_public_id` = 'canbroad/destinations/poland' WHERE `logo_url` = '/images/destinations/poland.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `logo_public_id` = 'canbroad/destinations/switzerland' WHERE `logo_url` = '/images/destinations/switzerland.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `logo_public_id` = 'canbroad/destinations/united-kingdom' WHERE `logo_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `logo_public_id` = 'canbroad/destinations/united-states' WHERE `logo_url` = '/images/destinations/united-states.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `logo_public_id` = 'canbroad/pages/graduation' WHERE `logo_url` = '/images/hero/graduation.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `logo_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `logo_url` = '/images/hero/hero-student-cutout.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `logo_public_id` = 'canbroad/pages/hero-student' WHERE `logo_url` = '/images/hero/hero-student.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `logo_public_id` = 'canbroad/offices/counselling' WHERE `logo_url` = '/images/offices/counselling.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `logo_public_id` = 'canbroad/services/accommodation-assistance' WHERE `logo_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `logo_public_id` = 'canbroad/services/course-advice' WHERE `logo_url` = '/images/services/course-advice.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `logo_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `logo_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `logo_public_id` = 'canbroad/services/university-application-processing' WHERE `logo_url` = '/images/services/university-application-processing.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `logo_public_id` = 'canbroad/services/visa-application-assistance' WHERE `logo_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `logo_public_id` = 'canbroad/testimonials/amal' WHERE `logo_url` = '/images/testimonials/amal.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `logo_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `logo_url` = '/images/testimonials/ashik-anish.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `logo_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `logo_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `logo_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `logo_url` = '/images/testimonials/milen-shibu.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `logo_public_id` = 'canbroad/testimonials/nabeel' WHERE `logo_url` = '/images/testimonials/nabeel.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `logo_public_id` = 'canbroad/testimonials/sharon-das' WHERE `logo_url` = '/images/testimonials/sharon-das.png';
UPDATE `partner_universities` SET `logo_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `logo_public_id` = 'canbroad/universities/campus' WHERE `logo_url` = '/images/universities/campus.jpg';

-- events
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905302/canbroad/blogs/benefits-of-studying-abroad.jpg', `image_public_id` = 'canbroad/blogs/benefits-of-studying-abroad' WHERE `image_url` = '/images/blogs/benefits-of-studying-abroad.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905305/canbroad/blogs/choose-the-right-program.jpg', `image_public_id` = 'canbroad/blogs/choose-the-right-program' WHERE `image_url` = '/images/blogs/choose-the-right-program.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905306/canbroad/blogs/financial-planning.jpg', `image_public_id` = 'canbroad/blogs/financial-planning' WHERE `image_url` = '/images/blogs/financial-planning.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905309/canbroad/blogs/navigating-cultural-differences.jpg', `image_public_id` = 'canbroad/blogs/navigating-cultural-differences' WHERE `image_url` = '/images/blogs/navigating-cultural-differences.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905311/canbroad/blogs/successful-study-abroad-tips.jpg', `image_public_id` = 'canbroad/blogs/successful-study-abroad-tips' WHERE `image_url` = '/images/blogs/successful-study-abroad-tips.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905312/canbroad/general/canbroad-logo-white.png', `image_public_id` = 'canbroad/general/canbroad-logo-white' WHERE `image_url` = '/images/branding/canbroad-logo-white.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905314/canbroad/general/canbroad-logo.png', `image_public_id` = 'canbroad/general/canbroad-logo' WHERE `image_url` = '/images/branding/canbroad-logo.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905316/canbroad/destinations/australia.jpg', `image_public_id` = 'canbroad/destinations/australia' WHERE `image_url` = '/images/destinations/australia.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905318/canbroad/destinations/canada.jpg', `image_public_id` = 'canbroad/destinations/canada' WHERE `image_url` = '/images/destinations/canada.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905320/canbroad/destinations/france.jpg', `image_public_id` = 'canbroad/destinations/france' WHERE `image_url` = '/images/destinations/france.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905322/canbroad/destinations/germany.jpg', `image_public_id` = 'canbroad/destinations/germany' WHERE `image_url` = '/images/destinations/germany.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905324/canbroad/destinations/poland.png', `image_public_id` = 'canbroad/destinations/poland' WHERE `image_url` = '/images/destinations/poland.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905326/canbroad/destinations/switzerland.jpg', `image_public_id` = 'canbroad/destinations/switzerland' WHERE `image_url` = '/images/destinations/switzerland.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905328/canbroad/destinations/united-kingdom.jpg', `image_public_id` = 'canbroad/destinations/united-kingdom' WHERE `image_url` = '/images/destinations/united-kingdom.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905330/canbroad/destinations/united-states.jpg', `image_public_id` = 'canbroad/destinations/united-states' WHERE `image_url` = '/images/destinations/united-states.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905332/canbroad/pages/graduation.jpg', `image_public_id` = 'canbroad/pages/graduation' WHERE `image_url` = '/images/hero/graduation.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `image_url` = '/images/hero/hero-student-cutout.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg', `image_public_id` = 'canbroad/pages/hero-student' WHERE `image_url` = '/images/hero/hero-student.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905339/canbroad/offices/counselling.jpg', `image_public_id` = 'canbroad/offices/counselling' WHERE `image_url` = '/images/offices/counselling.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905341/canbroad/services/accommodation-assistance.jpg', `image_public_id` = 'canbroad/services/accommodation-assistance' WHERE `image_url` = '/images/services/accommodation-assistance.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905343/canbroad/services/course-advice.jpg', `image_public_id` = 'canbroad/services/course-advice' WHERE `image_url` = '/images/services/course-advice.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905345/canbroad/services/study-abroad-counselling.jpg', `image_public_id` = 'canbroad/services/study-abroad-counselling' WHERE `image_url` = '/images/services/study-abroad-counselling.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905347/canbroad/services/university-application-processing.jpg', `image_public_id` = 'canbroad/services/university-application-processing' WHERE `image_url` = '/images/services/university-application-processing.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905349/canbroad/services/visa-application-assistance.jpg', `image_public_id` = 'canbroad/services/visa-application-assistance' WHERE `image_url` = '/images/services/visa-application-assistance.jpg';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905351/canbroad/testimonials/amal.png', `image_public_id` = 'canbroad/testimonials/amal' WHERE `image_url` = '/images/testimonials/amal.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905353/canbroad/testimonials/ashik-anish.png', `image_public_id` = 'canbroad/testimonials/ashik-anish' WHERE `image_url` = '/images/testimonials/ashik-anish.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905355/canbroad/testimonials/mayoogh-muraleedharan.png', `image_public_id` = 'canbroad/testimonials/mayoogh-muraleedharan' WHERE `image_url` = '/images/testimonials/mayoogh-muraleedharan.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905357/canbroad/testimonials/milen-shibu.png', `image_public_id` = 'canbroad/testimonials/milen-shibu' WHERE `image_url` = '/images/testimonials/milen-shibu.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905359/canbroad/testimonials/nabeel.png', `image_public_id` = 'canbroad/testimonials/nabeel' WHERE `image_url` = '/images/testimonials/nabeel.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905361/canbroad/testimonials/sharon-das.png', `image_public_id` = 'canbroad/testimonials/sharon-das' WHERE `image_url` = '/images/testimonials/sharon-das.png';
UPDATE `events` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905363/canbroad/universities/campus.jpg', `image_public_id` = 'canbroad/universities/campus' WHERE `image_url` = '/images/universities/campus.jpg';

-- 3. Upgrade home hero section from legacy opaque hero-student.jpg to transparent hero-student-cutout.png
UPDATE `page_sections` SET `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905335/canbroad/pages/hero-student-cutout.png', `image_public_id` = 'canbroad/pages/hero-student-cutout' WHERE `page_key` = 'home' AND `section_key` = 'hero' AND `image_url` = 'https://res.cloudinary.com/qtwjocmk/image/upload/v1796905337/canbroad/pages/hero-student.jpg';

-- END: 004_cloudinary_media_urls.sql

