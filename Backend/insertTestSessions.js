const mysql = require("mysql2/promise");
require("dotenv").config();

async function insertTestSessions() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "edunova",
  });

  try {
    console.log("Connexion à la base de données...");

    // Récupérer un enseignant
    const [teachers] = await connection.execute(
      'SELECT id FROM users WHERE role = "enseignant" LIMIT 1'
    );

    if (teachers.length === 0) {
      console.log("Aucun enseignant trouvé");
      return;
    }

    const teacherId = teachers[0].id;
    console.log("Enseignant ID:", teacherId);

    // Récupérer les cours de cet enseignant
    const [courses] = await connection.execute(
      "SELECT id, title FROM courses WHERE teacherId = ? LIMIT 5",
      [teacherId]
    );

    if (courses.length === 0) {
      console.log("Aucun cours trouvé pour cet enseignant");
      return;
    }

    console.log(`${courses.length} cours trouvés`);

    // Supprimer les anciennes sessions de test
    await connection.execute(
      "DELETE FROM course_schedule WHERE teacher_id = ?",
      [teacherId]
    );
    console.log("Anciennes sessions supprimées");

    // Créer des sessions de test
    const now = new Date();
    const sessions = [];

    // Sessions à venir
    for (let i = 0; i < 5; i++) {
      const course = courses[i % courses.length];
      const futureDate = new Date(now);
      futureDate.setDate(futureDate.getDate() + (i + 1) * 2);
      futureDate.setHours(9 + i * 2, 0, 0, 0);

      const types = ["lecture", "lab", "exam", "office_hours"];
      const locations = [
        "Salle A101",
        "Salle B205",
        "Laboratoire C3",
        "En ligne",
        "Amphithéâtre",
      ];
      const durations = [60, 90, 120, 45];

      sessions.push({
        course_id: course.id,
        teacher_id: teacherId,
        title: `Session ${i + 1} - ${course.title}`,
        description: `Description de la session ${i + 1}`,
        scheduled_date: futureDate.toISOString().slice(0, 19).replace("T", " "),
        duration_minutes: durations[i % durations.length],
        location: locations[i % locations.length],
        type: types[i % types.length],
        status: "scheduled",
      });
    }

    // Sessions passées
    for (let i = 0; i < 3; i++) {
      const course = courses[i % courses.length];
      const pastDate = new Date(now);
      pastDate.setDate(pastDate.getDate() - (i + 1) * 3);
      pastDate.setHours(14 + i, 0, 0, 0);

      const types = ["lecture", "lab", "office_hours"];
      const locations = ["Salle A101", "Salle B205", "En ligne"];
      const durations = [90, 120, 60];

      sessions.push({
        course_id: course.id,
        teacher_id: teacherId,
        title: `Session passée ${i + 1} - ${course.title}`,
        description: `Session terminée le ${pastDate.toLocaleDateString(
          "fr-FR"
        )}`,
        scheduled_date: pastDate.toISOString().slice(0, 19).replace("T", " "),
        duration_minutes: durations[i % durations.length],
        location: locations[i % locations.length],
        type: types[i % types.length],
        status: "completed",
      });
    }

    // Insérer les sessions
    for (const session of sessions) {
      await connection.execute(
        `INSERT INTO course_schedule (course_id, teacher_id, title, description, scheduled_date, duration_minutes, location, type, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          session.course_id,
          session.teacher_id,
          session.title,
          session.description,
          session.scheduled_date,
          session.duration_minutes,
          session.location,
          session.type,
          session.status,
        ]
      );
    }

    console.log(`✅ ${sessions.length} sessions de test insérées avec succès!`);
    console.log(
      `   - ${
        sessions.filter((s) => new Date(s.scheduled_date) >= now).length
      } sessions à venir`
    );
    console.log(
      `   - ${
        sessions.filter((s) => new Date(s.scheduled_date) < now).length
      } sessions passées`
    );
  } catch (error) {
    console.error("Erreur:", error);
  } finally {
    await connection.end();
  }
}

insertTestSessions();
