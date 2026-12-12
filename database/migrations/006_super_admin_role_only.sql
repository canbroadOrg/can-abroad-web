-- Enforce single super_admin role for admin_users
ALTER TABLE `admin_users`
  MODIFY COLUMN `role` VARCHAR(50) NOT NULL DEFAULT 'super_admin';

UPDATE `admin_users`
SET `role` = 'super_admin'
WHERE `role` <> 'super_admin';

