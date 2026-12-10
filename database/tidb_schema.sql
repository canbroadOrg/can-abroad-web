-- ============================================================================
-- CANBROAD Study Abroad Consultancy - Complete TiDB Cloud / MySQL Schema
-- Combines migrations 001, 002, and 003 (23 tables, idempotent)
-- Paste & run all statements (Ctrl+A -> Run) in TiDB Cloud SQL Editor
-- ============================================================================

SET NAMES utf8mb4;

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
  `image_public_id` VARCHAR(255) NULL,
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
  `og_image_public_id` VARCHAR(255) NULL,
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
  `image_public_id` VARCHAR(255) NULL,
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
  `image_public_id` VARCHAR(255) NULL,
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
  `image_public_id` VARCHAR(255) NULL,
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
  `photo_public_id` VARCHAR(255) NULL,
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
  `featured_image_public_id` VARCHAR(255) NULL,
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
  `logo_public_id` VARCHAR(255) NULL,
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
  `image_public_id` VARCHAR(255) NULL,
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

-- ============================================================================
-- E. MEDIA ASSETS & ACCEPTED STUDENTS (from 002 & 003)
-- ============================================================================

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
