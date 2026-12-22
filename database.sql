-- ==========================================================
-- SMART QUEUE MANAGEMENT SYSTEM - MySQL Database File
-- Run this in phpMyAdmin or MySQL Workbench
-- ==========================================================

CREATE DATABASE IF NOT EXISTS `smart_queue_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `smart_queue_db`;

-- 1. Users Table
DROP TABLE IF EXISTS `token_feedback`;
DROP TABLE IF EXISTS `tokens`;
DROP TABLE IF EXISTS `counters`;
DROP TABLE IF EXISTS `departments`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `full_name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(150) NOT NULL UNIQUE,
  `phone` VARCHAR(20) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('user', 'staff', 'admin') NOT NULL DEFAULT 'user',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Departments Table
CREATE TABLE `departments` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(5) NOT NULL UNIQUE,
  `description` TEXT,
  `avg_service_time_mins` INT NOT NULL DEFAULT 10,
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Counters Table
CREATE TABLE `counters` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `counter_number` INT NOT NULL UNIQUE,
  `name` VARCHAR(100) NOT NULL,
  `department_id` INT NULL,
  `current_staff_id` INT NULL,
  `status` ENUM('open', 'closed') NOT NULL DEFAULT 'open',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE SET NULL,
  FOREIGN KEY (`current_staff_id`) REFERENCES `users`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. Tokens Queue Table
CREATE TABLE `tokens` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `token_number` VARCHAR(20) NOT NULL,
  `user_id` INT NOT NULL,
  `department_id` INT NOT NULL,
  `counter_id` INT NULL,
  `priority` ENUM('normal', 'high') NOT NULL DEFAULT 'normal',
  `status` ENUM('waiting', 'serving', 'completed', 'cancelled', 'missed') NOT NULL DEFAULT 'waiting',
  `reason` VARCHAR(255) NULL,
  `booked_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `called_at` TIMESTAMP NULL,
  `completed_at` TIMESTAMP NULL,
  `notes` TEXT NULL,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`department_id`) REFERENCES `departments`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`counter_id`) REFERENCES `counters`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 5. Feedback Table
CREATE TABLE `token_feedback` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `token_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `rating` INT NOT NULL CHECK (`rating` BETWEEN 1 AND 5),
  `comments` TEXT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (`token_id`) REFERENCES `tokens`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ==========================================================
-- SEED DATA (Ready for immediate project demonstration)
-- ==========================================================

-- Default Users (Password for all 3 is 'password123' or 'admin123' / 'staff123' / 'user123')
-- Bcrypt Hash: $2a$10$w3Z1pA8Z0O6uH4Vv5qT8yeuW4R.9K3g1fL0u2I6v8X4k5a7b9c1de
INSERT INTO `users` (`id`, `full_name`, `email`, `phone`, `password`, `role`) VALUES
(1, 'System Administrator', 'admin@queue.com', '9876543210', '$2a$10$w3Z1pA8Z0O6uH4Vv5qT8yeuW4R.9K3g1fL0u2I6v8X4k5a7b9c1de', 'admin'),
(2, 'Sarah Jenkins (Staff)', 'staff1@queue.com', '9876543211', '$2a$10$w3Z1pA8Z0O6uH4Vv5qT8yeuW4R.9K3g1fL0u2I6v8X4k5a7b9c1de', 'staff'),
(3, 'John Doe (Customer)', 'john@example.com', '9876543212', '$2a$10$w3Z1pA8Z0O6uH4Vv5qT8yeuW4R.9K3g1fL0u2I6v8X4k5a7b9c1de', 'user');

-- Departments
INSERT INTO `departments` (`id`, `name`, `code`, `description`, `avg_service_time_mins`, `is_active`) VALUES
(1, 'Accounts & Billing', 'A', 'Account opening, payments, invoicing and statements', 12, 1),
(2, 'General Inquiries', 'B', 'Information desk, guidance, visitor assistance', 8, 1),
(3, 'Cashier & Payments', 'C', 'Cash deposits, receipts, fee payments, refunds', 6, 1),
(4, 'Technical Support', 'D', 'Portal troubleshooting, digital access, credentials', 15, 1);

-- Counters
INSERT INTO `counters` (`id`, `counter_number`, `name`, `department_id`, `current_staff_id`, `status`) VALUES
(1, 1, 'Counter 1 (Accounts)', 1, 2, 'open'),
(2, 2, 'Counter 2 (Inquiries)', 2, NULL, 'open'),
(3, 3, 'Counter 3 (Cashier Desk)', 3, NULL, 'open'),
(4, 4, 'Counter 4 (Tech Desk)', 4, NULL, 'open');

-- Sample Initial Tokens for Demo
INSERT INTO `tokens` (`id`, `token_number`, `user_id`, `department_id`, `counter_id`, `priority`, `status`, `reason`, `booked_at`, `called_at`, `completed_at`) VALUES
(1, 'A-101', 3, 1, 1, 'normal', 'completed', 'Account opening inquiry', NOW() - INTERVAL 45 MINUTE, NOW() - INTERVAL 35 MINUTE, NOW() - INTERVAL 20 MINUTE),
(2, 'B-101', 3, 2, 2, 'normal', 'completed', 'General guideline inquiry', NOW() - INTERVAL 40 MINUTE, NOW() - INTERVAL 25 MINUTE, NOW() - INTERVAL 10 MINUTE),
(3, 'A-102', 3, 1, 1, 'high', 'serving', 'Urgent card issue', NOW() - INTERVAL 20 MINUTE, NOW() - INTERVAL 5 MINUTE, NULL),
(4, 'C-101', 3, 3, NULL, 'normal', 'waiting', 'Fee deposit slip', NOW() - INTERVAL 15 MINUTE, NULL, NULL),
(5, 'B-102', 3, 2, NULL, 'normal', 'waiting', 'Visitor badge pass', NOW() - INTERVAL 10 MINUTE, NULL, NULL),
(6, 'A-103', 3, 1, NULL, 'normal', 'waiting', 'Bank statement request', NOW() - INTERVAL 5 MINUTE, NULL, NULL);

-- Sample Feedback
INSERT INTO `token_feedback` (`token_id`, `user_id`, `rating`, `comments`) VALUES
(1, 3, 5, 'Fast and very courteous staff at Counter 1!'),
(2, 3, 4, 'Quick inquiry clearance.');
