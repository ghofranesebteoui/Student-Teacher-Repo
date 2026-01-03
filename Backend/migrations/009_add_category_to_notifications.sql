-- Migration: Ajouter la colonne category à notifications
-- Date: 2025-12-28

-- Ajouter la colonne category si elle n'existe pas
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT NULL 
AFTER message;

-- Ajouter un index sur la catégorie
CREATE INDEX IF NOT EXISTS idx_category ON notifications(category);

-- Mettre à jour les notifications existantes avec des catégories basées sur le contenu
UPDATE notifications SET category = 'quiz' WHERE title LIKE '%quiz%' OR title LIKE '%Quiz%';
UPDATE notifications SET category = 'message' WHERE title LIKE '%message%' OR title LIKE '%Message%';
UPDATE notifications SET category = 'course' WHERE title LIKE '%cours%' OR title LIKE '%Cours%' OR title LIKE '%contenu%';
UPDATE notifications SET category = 'assignment' WHERE title LIKE '%devoir%' OR title LIKE '%Devoir%' OR title LIKE '%deadline%';
