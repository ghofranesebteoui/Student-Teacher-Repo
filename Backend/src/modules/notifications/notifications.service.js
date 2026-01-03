const { pool } = require("../../config/db");

// Créer une notification
const createNotification = async (
  userId,
  type,
  title,
  message,
  category = null
) => {
  try {
    const sql = `
      INSERT INTO notifications (user_id, type, title, message, category, is_read, created_at)
      VALUES (?, ?, ?, ?, ?, 0, NOW())
    `;
    const [result] = await pool.query(sql, [
      userId,
      type,
      title,
      message,
      category,
    ]);
    return result.insertId;
  } catch (error) {
    console.error("Erreur création notification:", error);
    return null;
  }
};

// Notification pour nouveau message
const notifyNewMessage = async (receiverId, senderName, messagePreview) => {
  const title = "Nouveau message";
  const message = `${senderName} vous a envoyé un message: "${messagePreview.substring(
    0,
    50
  )}${messagePreview.length > 50 ? "..." : ""}"`;
  return await createNotification(
    receiverId,
    "info",
    title,
    message,
    "message"
  );
};

// Notification pour deadline proche (quiz/devoir)
const notifyDeadlineApproaching = async (
  userId,
  assignmentTitle,
  dueDate,
  daysLeft
) => {
  const title = "Deadline proche";
  let message;
  if (daysLeft === 0) {
    message = `Le devoir "${assignmentTitle}" doit être rendu aujourd'hui!`;
  } else if (daysLeft === 1) {
    message = `Le devoir "${assignmentTitle}" doit être rendu demain!`;
  } else {
    message = `Le devoir "${assignmentTitle}" doit être rendu dans ${daysLeft} jours`;
  }
  return await createNotification(
    userId,
    "warning",
    title,
    message,
    "assignment"
  );
};

// Notification pour résultat de quiz
const notifyQuizResult = async (userId, quizTitle, score, totalPoints) => {
  const percentage = Math.round((score / totalPoints) * 100);
  const title = "Résultat de quiz";
  const message = `Vous avez obtenu ${percentage}% au quiz "${quizTitle}"`;
  const type =
    percentage >= 70 ? "success" : percentage >= 50 ? "info" : "warning";
  return await createNotification(userId, type, title, message, "quiz");
};

// Notification pour nouveau contenu de cours
const notifyNewCourseContent = async (userId, courseName, contentTitle) => {
  const title = "Nouveau contenu disponible";
  const message = `Un nouveau contenu "${contentTitle}" a été ajouté au cours "${courseName}"`;
  return await createNotification(userId, "info", title, message, "course");
};

// Notification pour inscription à un cours
const notifyCourseEnrollment = async (userId, courseName) => {
  const title = "Inscription confirmée";
  const message = `Vous êtes maintenant inscrit au cours "${courseName}"`;
  return await createNotification(userId, "success", title, message, "course");
};

// Vérifier les deadlines proches et créer des notifications
const checkUpcomingDeadlines = async () => {
  try {
    // Récupérer les devoirs avec deadline dans les 3 prochains jours
    const sql = `
      SELECT 
        a.id, a.title, a.due_date,
        ce.student_id,
        u.first_name, u.last_name
      FROM assignments a
      JOIN courses c ON a.course_id = c.id
      JOIN course_enrollments ce ON c.id = ce.course_id AND ce.status = 'active'
      JOIN users u ON ce.student_id = u.id
      WHERE a.due_date IS NOT NULL 
        AND a.due_date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 DAY)
        AND a.status = 'active'
        AND NOT EXISTS (
          SELECT 1 FROM notifications n 
          WHERE n.user_id = ce.student_id 
            AND n.category = 'assignment'
            AND n.title = 'Deadline proche'
            AND n.message LIKE CONCAT('%', a.title, '%')
            AND DATE(n.created_at) = CURDATE()
        )
    `;

    const [deadlines] = await pool.query(sql);

    for (const deadline of deadlines) {
      const dueDate = new Date(deadline.due_date);
      const now = new Date();
      const diffTime = dueDate - now;
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (daysLeft >= 0 && daysLeft <= 3) {
        await notifyDeadlineApproaching(
          deadline.student_id,
          deadline.title,
          deadline.due_date,
          daysLeft
        );
      }
    }

    console.log(
      `[Notifications] ${deadlines.length} notifications de deadline créées`
    );
  } catch (error) {
    console.error("Erreur vérification deadlines:", error);
  }
};

// Vérifier les messages non lus et créer des rappels
const checkUnreadMessages = async () => {
  try {
    // Récupérer les messages non lus vieux de plus d'une heure sans notification
    const sql = `
      SELECT 
        m.id, m.message, m.receiver_id, m.created_at,
        sender.first_name as sender_first_name,
        sender.last_name as sender_last_name
      FROM messages m
      JOIN users sender ON m.sender_id = sender.id
      WHERE m.is_read = FALSE
        AND m.created_at < DATE_SUB(NOW(), INTERVAL 1 HOUR)
        AND NOT EXISTS (
          SELECT 1 FROM notifications n 
          WHERE n.user_id = m.receiver_id 
            AND n.category = 'message'
            AND n.created_at > m.created_at
        )
      LIMIT 50
    `;

    const [unreadMessages] = await pool.query(sql);

    for (const msg of unreadMessages) {
      const senderName = `${msg.sender_first_name} ${msg.sender_last_name}`;
      await createNotification(
        msg.receiver_id,
        "info",
        "Message non lu",
        `Vous avez un message non lu de ${senderName}`,
        "message"
      );
    }
  } catch (error) {
    console.error("Erreur vérification messages non lus:", error);
  }
};

module.exports = {
  createNotification,
  notifyNewMessage,
  notifyDeadlineApproaching,
  notifyQuizResult,
  notifyNewCourseContent,
  notifyCourseEnrollment,
  checkUpcomingDeadlines,
  checkUnreadMessages,
};
