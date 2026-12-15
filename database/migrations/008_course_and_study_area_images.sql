-- ============================================================================
-- 008_course_and_study_area_images.sql
-- Minimal, idempotent migration:
-- Add optional custom image columns (image_url, image_alt, image_public_id)
-- to `study_areas` and `courses` so each card can have its own uploaded photo
-- independent of the destination image or section fallback banner.
-- ============================================================================

-- 1. study_areas.image_url
SET @has_sa_image_url := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'study_areas'
    AND COLUMN_NAME = 'image_url'
);
SET @sql_sa_image_url := IF(
  @has_sa_image_url = 0,
  'ALTER TABLE `study_areas` ADD COLUMN `image_url` VARCHAR(512) NULL DEFAULT NULL AFTER `icon_name`',
  'SELECT 1'
);
PREPARE stmt_sa_image_url FROM @sql_sa_image_url;
EXECUTE stmt_sa_image_url;
DEALLOCATE PREPARE stmt_sa_image_url;

-- 2. study_areas.image_alt
SET @has_sa_image_alt := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'study_areas'
    AND COLUMN_NAME = 'image_alt'
);
SET @sql_sa_image_alt := IF(
  @has_sa_image_alt = 0,
  'ALTER TABLE `study_areas` ADD COLUMN `image_alt` VARCHAR(255) NULL DEFAULT NULL AFTER `image_url`',
  'SELECT 1'
);
PREPARE stmt_sa_image_alt FROM @sql_sa_image_alt;
EXECUTE stmt_sa_image_alt;
DEALLOCATE PREPARE stmt_sa_image_alt;

-- 3. study_areas.image_public_id
SET @has_sa_image_public_id := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'study_areas'
    AND COLUMN_NAME = 'image_public_id'
);
SET @sql_sa_image_public_id := IF(
  @has_sa_image_public_id = 0,
  'ALTER TABLE `study_areas` ADD COLUMN `image_public_id` VARCHAR(255) NULL DEFAULT NULL AFTER `image_alt`',
  'SELECT 1'
);
PREPARE stmt_sa_image_public_id FROM @sql_sa_image_public_id;
EXECUTE stmt_sa_image_public_id;
DEALLOCATE PREPARE stmt_sa_image_public_id;

-- 4. courses.image_url
SET @has_course_image_url := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'courses'
    AND COLUMN_NAME = 'image_url'
);
SET @sql_course_image_url := IF(
  @has_course_image_url = 0,
  'ALTER TABLE `courses` ADD COLUMN `image_url` VARCHAR(512) NULL DEFAULT NULL AFTER `description`',
  'SELECT 1'
);
PREPARE stmt_course_image_url FROM @sql_course_image_url;
EXECUTE stmt_course_image_url;
DEALLOCATE PREPARE stmt_course_image_url;

-- 5. courses.image_alt
SET @has_course_image_alt := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'courses'
    AND COLUMN_NAME = 'image_alt'
);
SET @sql_course_image_alt := IF(
  @has_course_image_alt = 0,
  'ALTER TABLE `courses` ADD COLUMN `image_alt` VARCHAR(255) NULL DEFAULT NULL AFTER `image_url`',
  'SELECT 1'
);
PREPARE stmt_course_image_alt FROM @sql_course_image_alt;
EXECUTE stmt_course_image_alt;
DEALLOCATE PREPARE stmt_course_image_alt;

-- 6. courses.image_public_id
SET @has_course_image_public_id := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'courses'
    AND COLUMN_NAME = 'image_public_id'
);
SET @sql_course_image_public_id := IF(
  @has_course_image_public_id = 0,
  'ALTER TABLE `courses` ADD COLUMN `image_public_id` VARCHAR(255) NULL DEFAULT NULL AFTER `image_alt`',
  'SELECT 1'
);
PREPARE stmt_course_image_public_id FROM @sql_course_image_public_id;
EXECUTE stmt_course_image_public_id;
DEALLOCATE PREPARE stmt_course_image_public_id;
