-- ============================================================================
-- 005_stats_prefix_and_video_thumbnails.sql
-- Minimal, idempotent migration:
-- 1. Add optional prefix column to stats for metric formatting (e.g. "+", "$").
-- 2. Register optional tour video thumbnail settings in site_settings.
-- ============================================================================

SET @has_stats_prefix := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'stats'
    AND COLUMN_NAME = 'prefix'
);

SET @add_stats_prefix_sql := IF(
  @has_stats_prefix = 0,
  'ALTER TABLE `stats` ADD COLUMN `prefix` VARCHAR(16) NOT NULL DEFAULT '''' AFTER `value`',
  'SELECT 1'
);

PREPARE stmt_add_stats_prefix FROM @add_stats_prefix_sql;
EXECUTE stmt_add_stats_prefix;
DEALLOCATE PREPARE stmt_add_stats_prefix;

INSERT IGNORE INTO `site_settings` (`setting_key`, `setting_group`, `label`, `setting_value`, `value_type`, `description`, `is_public`, `display_order`)
VALUES
  ('tour_video_thumbnail_url', 'video', 'Tour Video Thumbnail URL', '', 'image', 'Optional custom thumbnail image URL displayed before the tour video plays.', 1, 4),
  ('tour_video_thumbnail_public_id', 'video', 'Tour Video Thumbnail Public ID', '', 'text', 'Cloudinary public ID for the optional custom tour video thumbnail.', 1, 5);
