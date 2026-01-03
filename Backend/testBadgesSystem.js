const { pool } = require("./src/config/db");

async function testBadgesSystem() {
  try {
    console.log("🧪 Test du système de badges\n");

    // 1. Vérifier les badges
    const [badges] = await pool.query("SELECT * FROM badges ORDER BY id");
    console.log("📛 Badges configurés :");
    console.table(badges);

    // 2. Vérifier les étudiants
    const [students] = await pool.query(
      "SELECT id, email, first_name, last_name FROM users WHERE role = 'etudiant' LIMIT 1"
    );

    if (students.length === 0) {
      console.log("\n❌ Aucun étudiant trouvé");
      process.exit();
    }

    const student = students[0];
    console.log(
      `\n👤 Test avec l'étudiant: ${student.first_name} ${student.last_name} (${student.email})`
    );

    // 3. Vérifier les quiz complétés
    const [submissions] = await pool.query(
      `SELECT COUNT(*) as count FROM assignment_submissions 
       WHERE student_id = ? AND status = 'graded'`,
      [student.id]
    );

    console.log(`\n📊 Quiz complétés: ${submissions[0].count}`);

    // 4. Vérifier les badges obtenus
    const [studentBadges] = await pool.query(
      `SELECT b.*, sb.earned_at, a.title as quiz_title
       FROM student_badges sb
       JOIN badges b ON sb.badge_id = b.id
       LEFT JOIN assignments a ON sb.quiz_id = a.id
       WHERE sb.student_id = ?
       ORDER BY sb.earned_at DESC`,
      [student.id]
    );

    console.log(`\n🏆 Badges obtenus: ${studentBadges.length}`);
    if (studentBadges.length > 0) {
      console.table(studentBadges);
    } else {
      console.log("Aucun badge obtenu pour le moment");
    }

    // 5. Simuler l'attribution de badges
    console.log("\n🎯 Simulation d'attribution de badges:");

    const completedQuizzes = submissions[0].count;

    badges.forEach((badge) => {
      let eligible = false;
      let reason = "";

      if (badge.criteria_type === "quiz_completion") {
        eligible = completedQuizzes >= badge.criteria_value;
        reason = `${completedQuizzes} quiz complétés ${eligible ? "≥" : "<"} ${
          badge.criteria_value
        } requis`;
      } else if (badge.criteria_type === "quiz_score") {
        reason = `Nécessite un score de ${badge.criteria_value}% ou plus sur un quiz`;
      }

      const status = eligible ? "✅" : "❌";
      console.log(`${status} ${badge.name}: ${reason}`);
    });

    // 6. Conseils
    console.log("\n💡 Pour obtenir des badges:");
    console.log("1. Passez des quiz via /etudiant/quiz");
    console.log("2. Les badges sont attribués automatiquement");
    console.log("3. Consultez vos badges via GET /api/student/badges");
    console.log("4. Ou vérifiez la réponse après soumission d'un quiz");
  } catch (error) {
    console.error("❌ Erreur:", error);
  } finally {
    process.exit();
  }
}

testBadgesSystem();
