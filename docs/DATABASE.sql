-- Run once in MySQL Workbench / CLI.
CREATE DATABASE IF NOT EXISTS reusehub CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE reusehub;

-- Spring Boot / Hibernate creates and updates every table from the Java entities on startup
-- (spring.jpa.hibernate.ddl-auto=update): users, items, item_images, item_requests,
-- favorites, notifications, chat_messages.

-- ------------------------------------------------------------------
-- ONLY if you are upgrading an existing ReUseHub v1 database:
-- (descriptions used to be limited to 255 characters)
-- ALTER TABLE items MODIFY description TEXT;
-- Old Base64 pictures (items.image_data) are moved automatically into
-- item_images the first time the new backend starts.
-- ------------------------------------------------------------------
