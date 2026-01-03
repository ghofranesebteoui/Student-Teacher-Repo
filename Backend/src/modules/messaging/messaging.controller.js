const { pool } = require("../../config/db");
const { notifyNewMessage } = require("../notifications/notifications.service");

// Récupérer toutes les conversations (enseignant OU étudiant)
exports.getTeacherConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;

    let conversations;

    if (userRole === "enseignant" || userRole === "teacher") {
      // Pour les enseignants: voir les conversations avec les étudiants
      [conversations] = await pool.query(
        `SELECT 
          c.*,
          u.first_name,
          u.last_name,
          u.email,
          p.profile_image,
          'student' as other_role,
          (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND receiver_id = ? AND is_read = FALSE) as unread_count,
          (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message
         FROM conversations c
         JOIN users u ON c.student_id = u.id
         LEFT JOIN profile p ON u.email COLLATE utf8mb4_unicode_ci = p.email COLLATE utf8mb4_unicode_ci
         WHERE c.teacher_id = ?
         ORDER BY c.last_message_at DESC`,
        [userId, userId]
      );
    } else {
      // Pour les étudiants: voir les conversations avec les enseignants
      [conversations] = await pool.query(
        `SELECT 
          c.*,
          u.first_name,
          u.last_name,
          u.email,
          p.profile_image,
          c.teacher_id as other_user_id,
          'teacher' as other_role,
          (SELECT COUNT(*) FROM messages WHERE conversation_id = c.id AND receiver_id = ? AND is_read = FALSE) as unread_count,
          (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message
         FROM conversations c
         JOIN users u ON c.teacher_id = u.id
         LEFT JOIN profile p ON u.email COLLATE utf8mb4_unicode_ci = p.email COLLATE utf8mb4_unicode_ci
         WHERE c.student_id = ?
         ORDER BY c.last_message_at DESC`,
        [userId, userId]
      );
    }

    res.json(conversations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer les messages d'une conversation
exports.getConversationMessages = async (req, res) => {
  try {
    const conversationId = req.params.conversationId;
    const userId = req.user.id;

    // Vérifier que la conversation appartient à l'utilisateur (enseignant OU étudiant)
    const [conversations] = await pool.query(
      `SELECT * FROM conversations WHERE id = ? AND (teacher_id = ? OR student_id = ?)`,
      [conversationId, userId, userId]
    );

    if (conversations.length === 0) {
      return res.status(404).json({ message: "Conversation non trouvée" });
    }

    // Récupérer les messages
    const [messages] = await pool.query(
      `SELECT 
        m.*,
        sender.first_name as sender_first_name,
        sender.last_name as sender_last_name,
        receiver.first_name as receiver_first_name,
        receiver.last_name as receiver_last_name
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       JOIN users receiver ON m.receiver_id = receiver.id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at ASC`,
      [conversationId]
    );

    // Marquer les messages comme lus
    await pool.query(
      `UPDATE messages SET is_read = TRUE 
       WHERE conversation_id = ? AND receiver_id = ? AND is_read = FALSE`,
      [conversationId, userId]
    );

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Envoyer un message
exports.sendMessage = async (req, res) => {
  try {
    const { conversation_id, receiver_id, message } = req.body;
    const userId = req.user.id;

    if (!message || !message.trim()) {
      return res
        .status(400)
        .json({ message: "Le message ne peut pas être vide" });
    }

    if (!conversation_id || !receiver_id) {
      return res.status(400).json({ message: "Données manquantes" });
    }

    // Vérifier que la conversation existe et appartient à l'utilisateur (enseignant OU étudiant)
    const [conversations] = await pool.query(
      `SELECT * FROM conversations WHERE id = ? AND (teacher_id = ? OR student_id = ?)`,
      [conversation_id, userId, userId]
    );

    if (conversations.length === 0) {
      return res.status(404).json({ message: "Conversation non trouvée" });
    }

    // Insérer le message
    const [result] = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, receiver_id, message)
       VALUES (?, ?, ?, ?)`,
      [conversation_id, req.user.id, receiver_id, message]
    );

    // Mettre à jour la date du dernier message dans la conversation
    await pool.query(
      `UPDATE conversations SET last_message_at = NOW() WHERE id = ?`,
      [conversation_id]
    );

    // Récupérer le message créé
    const [newMessage] = await pool.query(
      `SELECT 
        m.*,
        sender.first_name as sender_first_name,
        sender.last_name as sender_last_name,
        receiver.first_name as receiver_first_name,
        receiver.last_name as receiver_last_name
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       JOIN users receiver ON m.receiver_id = receiver.id
       WHERE m.id = ?`,
      [result.insertId]
    );

    // Créer une notification pour le destinataire
    const senderName = `${newMessage[0].sender_first_name} ${newMessage[0].sender_last_name}`;
    await notifyNewMessage(receiver_id, senderName, message);

    res.status(201).json(newMessage[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur lors de l'envoi du message" });
  }
};

// Créer une nouvelle conversation (si elle n'existe pas)
exports.createConversation = async (req, res) => {
  try {
    const { student_id, teacher_id, course_id } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    let finalTeacherId, finalStudentId;

    if (userRole === "enseignant" || userRole === "teacher") {
      // Enseignant crée une conversation avec un étudiant
      if (!student_id) {
        return res.status(400).json({ message: "ID étudiant requis" });
      }
      finalTeacherId = userId;
      finalStudentId = student_id;
    } else {
      // Étudiant crée une conversation avec un enseignant
      if (!teacher_id) {
        return res.status(400).json({ message: "ID enseignant requis" });
      }
      finalTeacherId = teacher_id;
      finalStudentId = userId;
    }

    // Vérifier si la conversation existe déjà
    const [existing] = await pool.query(
      `SELECT c.*, 
        u.first_name, u.last_name, u.email, p.profile_image
       FROM conversations c
       JOIN users u ON (c.teacher_id = u.id OR c.student_id = u.id) AND u.id != ?
       LEFT JOIN profile p ON u.email COLLATE utf8mb4_unicode_ci = p.email COLLATE utf8mb4_unicode_ci
       WHERE c.teacher_id = ? AND c.student_id = ?`,
      [userId, finalTeacherId, finalStudentId]
    );

    if (existing.length > 0) {
      return res.json(existing[0]);
    }

    // Créer la conversation
    const [result] = await pool.query(
      `INSERT INTO conversations (teacher_id, student_id, course_id)
       VALUES (?, ?, ?)`,
      [finalTeacherId, finalStudentId, course_id || null]
    );

    // Récupérer la conversation créée avec les infos de l'autre utilisateur
    const otherUserId =
      userRole === "enseignant" || userRole === "teacher"
        ? finalStudentId
        : finalTeacherId;
    const [newConversation] = await pool.query(
      `SELECT 
        c.*,
        u.first_name,
        u.last_name,
        u.email,
        p.profile_image
       FROM conversations c
       JOIN users u ON u.id = ?
       LEFT JOIN profile p ON u.email COLLATE utf8mb4_unicode_ci = p.email COLLATE utf8mb4_unicode_ci
       WHERE c.id = ?`,
      [otherUserId, result.insertId]
    );

    res.status(201).json(newConversation[0]);
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ message: "Erreur lors de la création de la conversation" });
  }
};

// Récupérer les enseignants des cours auxquels l'étudiant est inscrit
exports.getMyTeachers = async (req, res) => {
  try {
    const userId = req.user.id;

    // Récupérer les enseignants uniques des cours auxquels l'étudiant est inscrit
    const [teachers] = await pool.query(
      `SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.email,
        p.profile_image,
        GROUP_CONCAT(c.title SEPARATOR ', ') as course_titles,
        GROUP_CONCAT(c.id) as course_ids,
        (SELECT conv.id FROM conversations conv WHERE conv.teacher_id = u.id AND conv.student_id = ? LIMIT 1) as conversation_id
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       JOIN users u ON c.teacherId = u.id
       LEFT JOIN profile p ON u.email COLLATE utf8mb4_unicode_ci = p.email COLLATE utf8mb4_unicode_ci
       WHERE ce.student_id = ? AND ce.status = 'active'
       GROUP BY u.id, u.first_name, u.last_name, u.email, p.profile_image
       ORDER BY u.last_name, u.first_name`,
      [userId, userId]
    );

    res.json(teachers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Marquer une conversation comme lue
exports.markAsRead = async (req, res) => {
  try {
    const conversationId = req.params.conversationId;

    await pool.query(
      `UPDATE messages SET is_read = TRUE 
       WHERE conversation_id = ? AND receiver_id = ? AND is_read = FALSE`,
      [conversationId, req.user.id]
    );

    res.json({ message: "Messages marqués comme lus" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};
