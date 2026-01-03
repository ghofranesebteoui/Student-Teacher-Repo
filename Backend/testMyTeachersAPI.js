const mysql = require("mysql2/promise");
require("dotenv").config();

async function testMyTeachersAPI() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "edunova",
  });

  try {
    console.log("Test de la requête getMyTeachers pour l'étudiant ID 23...\n");

    // Simuler la requête exacte du backend
    const userId = 23;
    const [teachers] = await connection.execute(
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

    console.log(`Nombre d'enseignants trouvés: ${teachers.length}\n`);

    if (teachers.length > 0) {
      console.log("Enseignants:");
      teachers.forEach((teacher, index) => {
        console.log(
          `\n${index + 1}. ${teacher.first_name} ${teacher.last_name}`
        );
        console.log(`   Email: ${teacher.email}`);
        console.log(`   Cours: ${teacher.course_titles}`);
        console.log(`   Course IDs: ${teacher.course_ids}`);
        console.log(
          `   Conversation ID: ${teacher.conversation_id || "Aucune"}`
        );
        console.log(
          `   Photo: ${teacher.profile_image ? "Oui (base64)" : "Non"}`
        );
      });
    } else {
      console.log("❌ Aucun enseignant trouvé!");
      console.log("\nVérification des inscriptions de l'étudiant:");
      const [enrollments] = await connection.execute(
        "SELECT * FROM course_enrollments WHERE student_id = ?",
        [userId]
      );
      console.log(`Nombre d'inscriptions: ${enrollments.length}`);
      if (enrollments.length > 0) {
        console.log("Inscriptions:", enrollments);
      }
    }
  } catch (error) {
    console.error("❌ Erreur:", error);
  } finally {
    await connection.end();
  }
}

testMyTeachersAPI();
