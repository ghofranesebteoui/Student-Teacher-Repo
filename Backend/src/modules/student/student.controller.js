const { pool } = require("../../config/db");
const {
  createNotification,
  notifyQuizResult,
} = require("../notifications/notifications.service");

// Récupérer les cours auxquels l'étudiant est inscrit
exports.getStudentCourses = async (req, res) => {
  try {
    const [courses] = await pool.query(
      `SELECT 
        c.id, c.title, c.description, c.createdAt,
        u.first_name, u.last_name,
        ce.enrolled_at,
        (SELECT COUNT(*) FROM course_contents WHERE course_id = c.id) as total_modules,
        (SELECT COUNT(*) FROM course_contents cc 
         LEFT JOIN student_progress sp ON cc.id = sp.content_id AND sp.student_id = ?
         WHERE cc.course_id = c.id AND sp.completed = 1) as completed_modules
       FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       JOIN users u ON c.teacherId = u.id
       WHERE ce.student_id = ? AND ce.status = 'active'
       ORDER BY ce.enrolled_at DESC`,
      [req.user.id, req.user.id]
    );

    // Calculer la progression pour chaque cours
    const coursesWithProgress = courses.map((course) => ({
      ...course,
      progress:
        course.total_modules > 0
          ? Math.round((course.completed_modules / course.total_modules) * 100)
          : 0,
      instructor: `${course.first_name} ${course.last_name}`,
    }));

    res.json(coursesWithProgress);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer les détails d'un cours pour un étudiant
exports.getStudentCourseById = async (req, res) => {
  try {
    // Vérifier que l'étudiant est inscrit au cours
    const [enrollment] = await pool.query(
      `SELECT ce.id FROM course_enrollments ce
       WHERE ce.student_id = ? AND ce.course_id = ? AND ce.status = 'active'`,
      [req.user.id, req.params.id]
    );

    if (enrollment.length === 0) {
      return res
        .status(403)
        .json({ message: "Vous n'êtes pas inscrit à ce cours" });
    }

    // Récupérer les détails du cours
    const [courses] = await pool.query(
      `SELECT c.*, u.first_name, u.last_name 
       FROM courses c 
       JOIN users u ON c.teacherId = u.id 
       WHERE c.id = ?`,
      [req.params.id]
    );

    if (courses.length === 0) {
      return res.status(404).json({ message: "Cours non trouvé" });
    }

    const course = courses[0];

    // Récupérer les contenus du cours
    const [contents] = await pool.query(
      `SELECT * FROM course_contents WHERE course_id = ? ORDER BY created_at ASC`,
      [req.params.id]
    );

    res.json({ ...course, contents });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer les questions de l'étudiant pour un cours
exports.getStudentQuestions = async (req, res) => {
  try {
    const { courseId } = req.query;

    let query = `
      SELECT sq.*, c.title as course_title
      FROM student_questions sq
      JOIN courses c ON sq.course_id = c.id
      WHERE sq.student_id = ?
    `;

    const params = [req.user.id];

    if (courseId) {
      query += ` AND sq.course_id = ?`;
      params.push(courseId);
    }

    query += ` ORDER BY sq.created_at DESC`;

    const [questions] = await pool.query(query, params);
    res.json(questions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Poser une question
exports.askQuestion = async (req, res) => {
  try {
    const { course_id, question_text } = req.body;

    if (!course_id || !question_text) {
      return res.status(400).json({ message: "Données manquantes" });
    }

    // Vérifier que l'étudiant est inscrit au cours
    const [enrollment] = await pool.query(
      `SELECT ce.id, c.teacherId FROM course_enrollments ce
       JOIN courses c ON ce.course_id = c.id
       WHERE ce.student_id = ? AND ce.course_id = ? AND ce.status = 'active'`,
      [req.user.id, course_id]
    );

    if (enrollment.length === 0) {
      return res
        .status(403)
        .json({ message: "Vous n'êtes pas inscrit à ce cours" });
    }

    const teacher_id = enrollment[0].teacherId;

    // Créer la question
    const [result] = await pool.query(
      `INSERT INTO student_questions (student_id, teacher_id, course_id, question_text, status)
       VALUES (?, ?, ?, ?, 'pending')`,
      [req.user.id, teacher_id, course_id, question_text]
    );

    // Récupérer la question créée
    const [newQuestion] = await pool.query(
      `SELECT sq.*, c.title as course_title
       FROM student_questions sq
       JOIN courses c ON sq.course_id = c.id
       WHERE sq.id = ?`,
      [result.insertId]
    );

    res.status(201).json(newQuestion[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer tous les quiz disponibles pour l'étudiant
exports.getStudentQuizzes = async (req, res) => {
  try {
    const [quizzes] = await pool.query(
      `SELECT 
        a.id, a.title, a.description, a.due_date, a.total_points,
        c.title as course_title, c.id as course_id,
        CASE 
          WHEN asub.id IS NOT NULL THEN 'completed'
          ELSE 'available'
        END as status,
        asub.score,
        asub.submitted_at
       FROM assignments a
       JOIN courses c ON a.course_id = c.id
       JOIN course_enrollments ce ON c.id = ce.course_id
       LEFT JOIN assignment_submissions asub ON a.id = asub.assignment_id AND asub.student_id = ?
       WHERE ce.student_id = ? AND a.type = 'quiz' AND a.status = 'published'
       ORDER BY a.due_date ASC, a.created_at DESC`,
      [req.user.id, req.user.id]
    );
    res.json(quizzes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer un quiz avec ses questions
exports.getQuizById = async (req, res) => {
  try {
    const [quizzes] = await pool.query(
      `SELECT 
        a.*, c.title as course_title,
        asub.id as submission_id, asub.score, asub.submitted_at
       FROM assignments a
       JOIN courses c ON a.course_id = c.id
       JOIN course_enrollments ce ON c.id = ce.course_id
       LEFT JOIN assignment_submissions asub ON a.id = asub.assignment_id AND asub.student_id = ?
       WHERE a.id = ? AND ce.student_id = ? AND a.type = 'quiz'`,
      [req.user.id, req.params.id, req.user.id]
    );

    if (quizzes.length === 0) {
      return res.status(404).json({ message: "Quiz non trouvé" });
    }

    const quiz = quizzes[0];

    // Si déjà soumis, récupérer les réponses
    if (quiz.submission_id) {
      const [questions] = await pool.query(
        `SELECT 
          qq.id, qq.question_text, qq.question_type, qq.points, qq.options,
          qa.answer_text, qa.is_correct, qa.points_earned, qq.correct_answer
         FROM quiz_questions qq
         LEFT JOIN quiz_answers qa ON qq.id = qa.question_id AND qa.submission_id = ?
         WHERE qq.assignment_id = ?
         ORDER BY qq.order_index`,
        [quiz.submission_id, req.params.id]
      );
      quiz.questions = questions;
    } else {
      // Sinon, récupérer seulement les questions sans les réponses correctes
      const [questions] = await pool.query(
        `SELECT id, question_text, question_type, points, options, order_index
         FROM quiz_questions
         WHERE assignment_id = ?
         ORDER BY order_index`,
        [req.params.id]
      );
      quiz.questions = questions;
    }

    res.json(quiz);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Soumettre un quiz avec notation automatique
exports.submitQuiz = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { answers } = req.body; // { questionId: answerText }
    const quizId = req.params.id;
    const studentId = req.user.id;

    // Vérifier si déjà soumis
    const [existing] = await connection.query(
      "SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?",
      [quizId, studentId]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: "Quiz déjà soumis" });
    }

    // Récupérer les questions avec réponses correctes
    const [questions] = await connection.query(
      "SELECT * FROM quiz_questions WHERE assignment_id = ? ORDER BY order_index",
      [quizId]
    );

    // Créer la soumission
    const [submission] = await connection.query(
      `INSERT INTO assignment_submissions (assignment_id, student_id, status, submitted_at)
       VALUES (?, ?, 'graded', NOW())`,
      [quizId, studentId]
    );

    const submissionId = submission.insertId;
    let totalScore = 0;
    let totalPoints = 0;

    // Corriger chaque réponse automatiquement
    for (const question of questions) {
      const studentAnswer = answers[question.id] || "";
      let isCorrect = false;
      let pointsEarned = 0;

      totalPoints += parseFloat(question.points);

      // Vérifier la réponse selon le type de question
      if (
        question.question_type === "multiple_choice" ||
        question.question_type === "true_false"
      ) {
        isCorrect =
          studentAnswer.trim().toLowerCase() ===
          question.correct_answer.trim().toLowerCase();
        pointsEarned = isCorrect ? parseFloat(question.points) : 0;
      } else if (question.question_type === "short_answer") {
        // Pour les réponses courtes, vérification exacte (peut être amélioré)
        isCorrect =
          studentAnswer.trim().toLowerCase() ===
          question.correct_answer.trim().toLowerCase();
        pointsEarned = isCorrect ? parseFloat(question.points) : 0;
      }

      totalScore += pointsEarned;

      // Enregistrer la réponse
      await connection.query(
        `INSERT INTO quiz_answers (submission_id, question_id, answer_text, is_correct, points_earned)
         VALUES (?, ?, ?, ?, ?)`,
        [submissionId, question.id, studentAnswer, isCorrect, pointsEarned]
      );
    }

    // Calculer le score en pourcentage
    const scorePercentage =
      totalPoints > 0 ? (totalScore / totalPoints) * 100 : 0;

    // Mettre à jour la soumission avec le score
    await connection.query(
      `UPDATE assignment_submissions 
       SET score = ?, graded_at = NOW()
       WHERE id = ?`,
      [scorePercentage.toFixed(2), submissionId]
    );

    // Attribution des badges
    await awardBadges(connection, studentId, quizId, scorePercentage);

    await connection.commit();

    // Récupérer les badges gagnés
    const [newBadges] = await connection.query(
      `SELECT b.* FROM student_badges sb
       JOIN badges b ON sb.badge_id = b.id
       WHERE sb.student_id = ? AND sb.quiz_id = ?`,
      [studentId, quizId]
    );

    // Récupérer les infos du quiz et notifier l'enseignant
    const [quizInfo] = await pool.query(
      `SELECT a.title, a.teacher_id, u.first_name, u.last_name 
       FROM assignments a 
       JOIN users u ON u.id = ?
       WHERE a.id = ?`,
      [studentId, quizId]
    );

    if (quizInfo.length > 0) {
      const quiz = quizInfo[0];
      // Notifier l'étudiant de son résultat
      await notifyQuizResult(studentId, quiz.title, totalScore, totalPoints);

      // Notifier l'enseignant
      await createNotification(
        quiz.teacher_id,
        "success",
        "Quiz complété",
        `${quiz.first_name} ${quiz.last_name} a terminé le quiz "${
          quiz.title
        }" avec ${scorePercentage.toFixed(0)}%`,
        "quiz"
      );
    }

    res.json({
      submissionId,
      score: scorePercentage.toFixed(2),
      totalScore,
      totalPoints,
      badges: newBadges,
      message: "Quiz soumis et corrigé automatiquement",
    });
  } catch (err) {
    await connection.rollback();
    console.error(err);
    res.status(500).json({ message: "Erreur lors de la soumission" });
  } finally {
    connection.release();
  }
};

// Fonction pour attribuer les badges
async function awardBadges(connection, studentId, quizId, scorePercentage) {
  // Compter le nombre de quiz complétés
  const [quizCount] = await connection.query(
    `SELECT COUNT(*) as count FROM assignment_submissions 
     WHERE student_id = ? AND status = 'graded'`,
    [studentId]
  );

  const completedQuizzes = quizCount[0].count;

  // Récupérer tous les badges
  const [badges] = await connection.query("SELECT * FROM badges");

  for (const badge of badges) {
    let shouldAward = false;

    if (
      badge.criteria_type === "quiz_completion" &&
      completedQuizzes >= badge.criteria_value
    ) {
      // Vérifier si le badge n'a pas déjà été attribué
      const [existing] = await connection.query(
        "SELECT id FROM student_badges WHERE student_id = ? AND badge_id = ?",
        [studentId, badge.id]
      );

      if (existing.length === 0) {
        shouldAward = true;
      }
    } else if (
      badge.criteria_type === "quiz_score" &&
      scorePercentage >= badge.criteria_value
    ) {
      shouldAward = true;
    }

    if (shouldAward) {
      await connection.query(
        `INSERT INTO student_badges (student_id, badge_id, quiz_id, earned_at)
         VALUES (?, ?, ?, NOW())`,
        [studentId, badge.id, quizId]
      );
    }
  }
}

// Récupérer les badges de l'étudiant
exports.getStudentBadges = async (req, res) => {
  try {
    const [badges] = await pool.query(
      `SELECT b.*, sb.earned_at, a.title as quiz_title
       FROM student_badges sb
       JOIN badges b ON sb.badge_id = b.id
       LEFT JOIN assignments a ON sb.quiz_id = a.id
       WHERE sb.student_id = ?
       ORDER BY sb.earned_at DESC`,
      [req.user.id]
    );
    res.json(badges);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// Récupérer tous les cours disponibles (pour inscription)
exports.getAvailableCourses = async (req, res) => {
  try {
    const studentId = req.user.id;

    const [courses] = await pool.query(
      `SELECT 
        c.id, 
        c.title, 
        c.description, 
        c.createdAt,
        u.id as teacher_id,
        u.first_name as teacher_first_name, 
        u.last_name as teacher_last_name,
        (SELECT COUNT(DISTINCT student_id) FROM course_enrollments WHERE course_id = c.id AND status = 'active') as students_count,
        (SELECT COUNT(*) FROM course_contents WHERE course_id = c.id) as modules_count,
        (SELECT id FROM course_enrollments WHERE course_id = c.id AND student_id = ? AND status = 'active') as enrollment_id
       FROM courses c
       JOIN users u ON c.teacherId = u.id
       ORDER BY c.createdAt DESC`,
      [studentId]
    );

    // Marquer si l'étudiant est déjà inscrit
    const coursesWithStatus = courses.map((course) => ({
      ...course,
      instructor: `${course.teacher_first_name} ${course.teacher_last_name}`,
      is_enrolled: !!course.enrollment_id,
    }));

    res.json(coursesWithStatus);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur serveur" });
  }
};

// S'inscrire à un cours
exports.enrollInCourse = async (req, res) => {
  try {
    const studentId = req.user.id;
    const courseId = req.params.courseId;

    // Vérifier que le cours existe
    const [courses] = await pool.query(
      `SELECT c.*, u.first_name, u.last_name 
       FROM courses c 
       JOIN users u ON c.teacherId = u.id 
       WHERE c.id = ?`,
      [courseId]
    );

    if (courses.length === 0) {
      return res.status(404).json({ message: "Cours non trouvé" });
    }

    // Vérifier si déjà inscrit
    const [existingEnrollment] = await pool.query(
      `SELECT id, status FROM course_enrollments 
       WHERE student_id = ? AND course_id = ?`,
      [studentId, courseId]
    );

    if (existingEnrollment.length > 0) {
      if (existingEnrollment[0].status === "active") {
        return res
          .status(400)
          .json({ message: "Vous êtes déjà inscrit à ce cours" });
      } else {
        // Réactiver l'inscription
        await pool.query(
          `UPDATE course_enrollments SET status = 'active', enrolled_at = NOW() 
           WHERE id = ?`,
          [existingEnrollment[0].id]
        );
        return res.json({
          message: "Inscription réactivée avec succès",
          course: courses[0],
        });
      }
    }

    // Créer l'inscription
    const [result] = await pool.query(
      `INSERT INTO course_enrollments (student_id, course_id, status, enrolled_at)
       VALUES (?, ?, 'active', NOW())`,
      [studentId, courseId]
    );

    res.status(201).json({
      message: "Inscription réussie",
      enrollment_id: result.insertId,
      course: {
        ...courses[0],
        instructor: `${courses[0].first_name} ${courses[0].last_name}`,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur lors de l'inscription" });
  }
};

// Se désinscrire d'un cours
exports.unenrollFromCourse = async (req, res) => {
  try {
    const studentId = req.user.id;
    const courseId = req.params.courseId;

    const [result] = await pool.query(
      `UPDATE course_enrollments SET status = 'inactive' 
       WHERE student_id = ? AND course_id = ? AND status = 'active'`,
      [studentId, courseId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Inscription non trouvée" });
    }

    res.json({ message: "Désinscription réussie" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Erreur lors de la désinscription" });
  }
};
