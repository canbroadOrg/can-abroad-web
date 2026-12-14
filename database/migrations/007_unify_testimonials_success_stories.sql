-- ============================================================================
-- 007_unify_testimonials_success_stories.sql
-- Unifies Accepted Students into Testimonials with optional course_name.
-- MySQL 8.0+ and Hostinger MariaDB 10.6+ compatible.
-- ============================================================================

ALTER TABLE `testimonials`
  ADD COLUMN `course_name` VARCHAR(220) NULL AFTER `university_label`;

INSERT INTO `testimonials`
  (`slug`, `student_name`, `quote`, `destination_label`, `university_label`, `course_name`,
   `photo_url`, `photo_alt`, `photo_public_id`, `photo_position`, `is_active`, `display_order`)
SELECT
  `slug`,
  `student_name`,
  CONCAT('Accepted to ', `university_name`, ' for ', `course_name`, '.'),
  `destination_label`,
  `university_name`,
  `course_name`,
  `photo_url`,
  `photo_alt`,
  `photo_public_id`,
  `photo_position`,
  `is_active`,
  `display_order`
FROM `accepted_students`
ON DUPLICATE KEY UPDATE
  `university_label` = COALESCE(`testimonials`.`university_label`, VALUES(`university_label`)),
  `course_name` = COALESCE(`testimonials`.`course_name`, VALUES(`course_name`)),
  `destination_label` = COALESCE(`testimonials`.`destination_label`, VALUES(`destination_label`));
