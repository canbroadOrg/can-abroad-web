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
