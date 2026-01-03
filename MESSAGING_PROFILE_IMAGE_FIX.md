# Correction de l'affichage des photos de profil dans la messagerie

## Problème identifié

La photo de profil d'Emna Benhazem ne s'affichait pas dans la messagerie de l'enseignant.

## Cause du problème

Le backend essayait de récupérer `profile_image` depuis la table `users`, mais cette colonne n'existe pas dans cette table. Les photos de profil sont stockées dans la table `profile`.

## Solution appliquée

### Backend - Modifications dans `messaging.controller.js`

Ajout de `LEFT JOIN profile p ON u.email = p.email` dans toutes les requêtes SQL pour récupérer les photos de profil :

#### 1. Méthode `getTeacherConversations`

```sql
-- Pour les enseignants (récupère les photos des étudiants)
SELECT
  c.*,
  u.first_name,
  u.last_name,
  u.email,
  p.profile_image,  -- Ajouté
  'student' as other_role,
  ...
FROM conversations c
JOIN users u ON c.student_id = u.id
LEFT JOIN profile p ON u.email = p.email  -- Ajouté
WHERE c.teacher_id = ?

-- Pour les étudiants (récupère les photos des enseignants)
SELECT
  c.*,
  u.first_name,
  u.last_name,
  u.email,
  p.profile_image,  -- Ajouté
  ...
FROM conversations c
JOIN users u ON c.teacher_id = u.id
LEFT JOIN profile p ON u.email = p.email  -- Ajouté
WHERE c.student_id = ?
```

#### 2. Méthode `getMyTeachers`

```sql
SELECT
  u.id,
  u.first_name,
  u.last_name,
  u.email,
  p.profile_image,  -- Ajouté
  GROUP_CONCAT(c.title SEPARATOR ', ') as course_titles,
  ...
FROM course_enrollments ce
JOIN courses c ON ce.course_id = c.id
JOIN users u ON c.teacherId = u.id
LEFT JOIN profile p ON u.email = p.email  -- Ajouté
WHERE ce.student_id = ? AND ce.status = 'active'
GROUP BY u.id, u.first_name, u.last_name, u.email, p.profile_image  -- Ajouté p.profile_image
```

#### 3. Méthode `createConversation`

```sql
-- Vérification de conversation existante
SELECT c.*,
  u.first_name, u.last_name, u.email, p.profile_image  -- Ajouté
FROM conversations c
JOIN users u ON (c.teacher_id = u.id OR c.student_id = u.id) AND u.id != ?
LEFT JOIN profile p ON u.email = p.email  -- Ajouté
WHERE c.teacher_id = ? AND c.student_id = ?

-- Récupération de la nouvelle conversation
SELECT
  c.*,
  u.first_name,
  u.last_name,
  u.email,
  p.profile_image  -- Ajouté
FROM conversations c
JOIN users u ON u.id = ?
LEFT JOIN profile p ON u.email = p.email  -- Ajouté
WHERE c.id = ?
```

## Structure des tables

### Table `users`

- Contient les informations de base : `id`, `first_name`, `last_name`, `email`, `role`, etc.
- **NE CONTIENT PAS** `profile_image`

### Table `profile`

- Contient les informations de profil détaillées
- **CONTIENT** `profile_image` (stockée en base64)
- Liée à `users` par l'email

## Vérification

### Données d'Emna Benhazem

- **Table users** : `id=23`, `email=benhazemmemna@gmail.com`
- **Table profile** : `email=benhazemmemna@gmail.com`, `profile_image=data:image/jpeg;base64,...`

Le JOIN fonctionne correctement car les emails correspondent.

## Résultat attendu

Après redémarrage du serveur backend, les photos de profil devraient s'afficher correctement dans :

- La liste des conversations (pour enseignants et étudiants)
- Le header de la conversation active
- La liste des enseignants (pour les étudiants)

## Pour tester

1. Redémarrer le serveur backend : `cd Backend && npm start`
2. Se connecter en tant qu'enseignant
3. Accéder à la messagerie
4. Vérifier que la photo d'Emna s'affiche dans la liste des conversations

## Note importante

Le composant `UserAvatar` gère automatiquement :

- L'affichage de la photo si `profile_image` existe
- L'affichage des initiales si `profile_image` est null
- Les erreurs de chargement d'image

Aucune modification n'est nécessaire côté frontend.
