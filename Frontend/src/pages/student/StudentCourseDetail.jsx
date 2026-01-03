import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  HiMenu,
  HiHome,
  HiBookOpen,
  HiClipboardList,
  HiCheckCircle,
  HiChatAlt2,
  HiUser,
  HiLogout,
  HiX,
  HiDocumentText,
  HiAcademicCap,
  HiArrowLeft,
  HiDownload,
  HiPlay,
  HiClock,
  HiQuestionMarkCircle,
  HiPaperAirplane,
  HiEye,
  HiSparkles,
  HiFolder,
  HiUserCircle,
  HiChat,
} from "react-icons/hi";
import Footer from "../../components/Footer";
import AIAssistantBubble from "../../components/AIAssistantBubble";
import NotificationDropdown from "../../components/NotificationDropdown";
import UserAvatar from "../../components/UserAvatar";
import "./StudentDashboard.css";

export default function StudentCourseDetail({ handleLogout }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState("courses");
  const [activeTab, setActiveTab] = useState("resources");
  const [user, setUser] = useState(null);
  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newQuestion, setNewQuestion] = useState("");

  const logoutAndRedirect = () => {
    handleLogout();
    navigate("/login");
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const toggleProfileMenu = () => setProfileMenuOpen(!profileMenuOpen);

  useEffect(() => {
    const loadUserProfile = async () => {
      const storedUser = localStorage.getItem("user");
      if (storedUser) {
        try {
          setUser(JSON.parse(storedUser));
        } catch (err) {
          console.error("Erreur parsing user", err);
        }
      }

      try {
        const token = localStorage.getItem("token");
        if (token) {
          const response = await fetch("http://localhost:5000/api/profile/me", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });

          if (response.ok) {
            const profileData = await response.json();
            setUser(prevUser => ({
              ...prevUser,
              ...profileData,
              profile_image: profileData.profile_image
            }));
          }
        }
      } catch (error) {
        console.error("Erreur chargement profil:", error);
      }
    };

    loadUserProfile();
  }, []);

  useEffect(() => {
    const fetchCourseDetail = async () => {
      try {
        const token = localStorage.getItem("token");
        
        // Récupérer les détails du cours
        const courseResponse = await fetch(`http://localhost:5000/api/student/courses/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (courseResponse.ok) {
          const courseData = await courseResponse.json();
          setCourse(courseData);
        }

        // Récupérer les quiz du cours
        const quizzesResponse = await fetch(`http://localhost:5000/api/student/quizzes?courseId=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (quizzesResponse.ok) {
          const quizzesData = await quizzesResponse.json();
          setQuizzes(quizzesData.filter(q => q.course_id === parseInt(id)));
        }

        // Récupérer les questions du cours
        const questionsResponse = await fetch(`http://localhost:5000/api/student/questions?courseId=${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (questionsResponse.ok) {
          const questionsData = await questionsResponse.json();
          setQuestions(questionsData);
        }

      } catch (error) {
        console.error("Erreur:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseDetail();
  }, [id]);

  const getInitials = () => {
    if (!user) return "DM";
    const firstName = user.first_name || "";
    const lastName = user.last_name || "";
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getFullName = () => {
    if (!user) return "Étudiant";
    return `${user.first_name || ""} ${user.last_name || ""}`.trim();
  };

  const getEmail = () => {
    if (!user) return "etudiant@edunova.tn";
    return user.email || "";
  };

  const menuItems = [
    { id: "home", label: "Accueil", icon: HiHome, path: "/etudiant" },
    { id: "courses", label: "Mes Cours", icon: HiBookOpen, path: "/etudiant/courses" },
    { id: "quiz", label: "Quiz", icon: HiClipboardList, path: "/etudiant/quiz" },
    { id: "todos", label: "To-Do Liste", icon: HiCheckCircle, path: "/etudiant/todos" },
    { id: "messages", label: "Messagerie", icon: HiChatAlt2, path: "/etudiant/messages" },
  ];

  const handleMenuClick = (item) => {
    setActiveMenu(item.id);
    setSidebarOpen(false);
    if (item.path) {
      navigate(item.path);
    }
  };

  const getContentIcon = (contentType) => {
    switch (contentType) {
      case "pdf":
        return <HiDocumentText />;
      case "video":
        return <HiPlay />;
      default:
        return <HiDocumentText />;
    }
  };

  const handleDownload = (content) => {
    if (content.file_path) {
      // Utiliser la route de téléchargement qui force le download
      window.location.href = `http://localhost:5000/download/${content.file_path}`;
    } else if (content.url) {
      window.open(content.url, "_blank");
    }
  };

  const handleViewPdfInNewTab = (content) => {
    if (content.file_path) {
      window.open(`http://localhost:5000/uploads/${content.file_path}`, "_blank");
    }
  };

  const handleSubmitQuestion = async () => {
    if (!newQuestion.trim()) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/student/questions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          course_id: id,
          question_text: newQuestion,
        }),
      });

      if (response.ok) {
        const newQ = await response.json();
        setQuestions([newQ, ...questions]);
        setNewQuestion("");
      }
    } catch (error) {
      console.error("Erreur:", error);
    }
  };

  const renderResourcesTab = () => (
    <div className="student-content-card">
      <h2 className="content-card-title">
        Ressources du cours ({course.contents?.length || 0})
      </h2>

      {!course.contents || course.contents.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <HiDocumentText style={{ fontSize: "3rem", color: "#cbd5e1", margin: "0 auto 1rem" }} />
          <p style={{ color: "#64748b" }}>Aucune ressource disponible pour le moment</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {course.contents.map((content) => (
            <div
              key={content.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1rem",
                padding: "1rem",
                border: "1px solid #e2e8f0",
                borderRadius: "0.5rem",
                transition: "all 0.2s",
              }}
            >
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "0.5rem",
                  background: "#f1f5f9",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.25rem",
                  color: "#7c3aed",
                }}
              >
                {getContentIcon(content.content_type)}
              </div>

              <div style={{ flex: 1 }}>
                <h3 style={{ fontSize: "1rem", fontWeight: "600", marginBottom: "0.25rem" }}>
                  {content.title}
                </h3>
                <p style={{ fontSize: "0.875rem", color: "#94a3b8" }}>
                  {content.content_type === "pdf" && "Document PDF"}
                  {content.content_type === "video" && "Vidéo"}
                  {content.content_type === "link" && "Lien externe"}
                  {content.content_type === "file" && "Fichier"}
                </p>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                {(content.content_type === "pdf" || content.content_type === "file") && (
                  <button
                    onClick={() => handleViewPdfInNewTab(content)}
                    style={{
                      padding: "0.5rem 1rem",
                      background: "#3b82f6",
                      color: "white",
                      border: "none",
                      borderRadius: "0.375rem",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      fontSize: "0.875rem",
                    }}
                  >
                    <HiEye /> Ouvrir
                  </button>
                )}
                <button
                  onClick={() => handleDownload(content)}
                  style={{
                    padding: "0.5rem 1rem",
                    background: content.content_type === "video" || content.content_type === "link" ? "#3b82f6" : "#7c3aed",
                    color: "white",
                    border: "none",
                    borderRadius: "0.375rem",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    fontSize: "0.875rem",
                  }}
                >
                  {content.content_type === "video" || content.content_type === "link" ? (
                    <>
                      <HiPlay /> Ouvrir
                    </>
                  ) : (
                    <>
                      <HiDownload /> Télécharger
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderQuizzesTab = () => (
    <div className="student-content-card">
      <h2 className="content-card-title">
        Quiz disponibles ({quizzes.length})
      </h2>

      {quizzes.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <HiClipboardList style={{ fontSize: "3rem", color: "#cbd5e1", margin: "0 auto 1rem" }} />
          <p style={{ color: "#64748b" }}>Aucun quiz disponible pour ce cours</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              style={{
                padding: "1.5rem",
                border: "1px solid #e2e8f0",
                borderRadius: "0.5rem",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
              onClick={() => navigate(`/etudiant/quiz/${quiz.id}`)}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#7c3aed";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(124, 58, 237, 0.1)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#e2e8f0";
                e.currentTarget.style.boxShadow = "none";
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: "1.1rem", fontWeight: "600", marginBottom: "0.5rem" }}>
                    {quiz.title}
                  </h3>
                  {quiz.description && (
                    <p style={{ color: "#64748b", fontSize: "0.9rem", marginBottom: "0.75rem" }}>
                      {quiz.description}
                    </p>
                  )}
                  <div style={{ display: "flex", gap: "1rem", fontSize: "0.875rem", color: "#94a3b8" }}>
                    {quiz.due_date && (
                      <span style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                        <HiClock /> Date limite: {new Date(quiz.due_date).toLocaleDateString()}
                      </span>
                    )}
                    {quiz.total_points && (
                      <span>{quiz.total_points} points</span>
                    )}
                  </div>
                </div>
                <div>
                  {quiz.status === "completed" ? (
                    <span
                      style={{
                        padding: "0.5rem 1rem",
                        background: "#10b981",
                        color: "white",
                        borderRadius: "0.375rem",
                        fontSize: "0.875rem",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                      }}
                    >
                      <HiCheckCircle /> Complété {quiz.score && `(${quiz.score}%)`}
                    </span>
                  ) : (
                    <span
                      style={{
                        padding: "0.5rem 1rem",
                        background: "#f59e0b",
                        color: "white",
                        borderRadius: "0.375rem",
                        fontSize: "0.875rem",
                      }}
                    >
                      À faire
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderQuestionsTab = () => (
    <div className="student-content-card">
      <h2 className="content-card-title">
        Questions & Réponses
      </h2>

      {/* Formulaire pour poser une question */}
      <div style={{ marginBottom: "2rem", padding: "1rem", background: "#f8fafc", borderRadius: "0.5rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: "600", marginBottom: "0.75rem" }}>
          Poser une question à l'enseignant
        </h3>
        <textarea
          value={newQuestion}
          onChange={(e) => setNewQuestion(e.target.value)}
          placeholder="Écrivez votre question ici..."
          style={{
            width: "100%",
            minHeight: "100px",
            padding: "0.75rem",
            border: "1px solid #e2e8f0",
            borderRadius: "0.375rem",
            fontSize: "0.95rem",
            resize: "vertical",
            marginBottom: "0.75rem",
          }}
        />
        <button
          onClick={handleSubmitQuestion}
          disabled={!newQuestion.trim()}
          style={{
            padding: "0.5rem 1.5rem",
            background: newQuestion.trim() ? "#7c3aed" : "#cbd5e1",
            color: "white",
            border: "none",
            borderRadius: "0.375rem",
            cursor: newQuestion.trim() ? "pointer" : "not-allowed",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            fontSize: "0.95rem",
          }}
        >
          <HiPaperAirplane /> Envoyer la question
        </button>
      </div>

      {/* Liste des questions */}
      {questions.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <HiQuestionMarkCircle style={{ fontSize: "3rem", color: "#cbd5e1", margin: "0 auto 1rem" }} />
          <p style={{ color: "#64748b" }}>Aucune question posée pour le moment</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {questions.map((question) => (
            <div
              key={question.id}
              style={{
                padding: "1.5rem",
                border: "1px solid #e2e8f0",
                borderRadius: "0.5rem",
                background: question.answer ? "#f0fdf4" : "white",
              }}
            >
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                  <HiQuestionMarkCircle style={{ color: "#7c3aed", fontSize: "1.25rem" }} />
                  <span style={{ fontWeight: "600", color: "#1e293b" }}>Votre question</span>
                  <span style={{ fontSize: "0.875rem", color: "#94a3b8" }}>
                    {new Date(question.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p style={{ color: "#475569", lineHeight: "1.6", marginLeft: "2rem" }}>
                  {question.question_text}
                </p>
              </div>

              {question.answer ? (
                <div
                  style={{
                    marginLeft: "2rem",
                    paddingLeft: "1rem",
                    borderLeft: "3px solid #10b981",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                    <span style={{ fontWeight: "600", color: "#059669" }}>
                      Réponse de l'enseignant
                    </span>
                    <span style={{ fontSize: "0.875rem", color: "#94a3b8" }}>
                      {new Date(question.answered_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ color: "#475569", lineHeight: "1.6" }}>
                    {question.answer}
                  </p>
                </div>
              ) : (
                <div style={{ marginLeft: "2rem", padding: "0.75rem", background: "#fef3c7", borderRadius: "0.375rem" }}>
                  <p style={{ fontSize: "0.875rem", color: "#92400e" }}>
                    ⏳ En attente de réponse de l'enseignant
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className={`student-dashboard-wrapper ${sidebarOpen ? "sidebar-active" : ""}`}>
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)}></div>}

      <aside className={`sidebar-drawer ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <div className="logo">
            <div className="edunova-icon">
              <HiAcademicCap />
            </div>
            <span className="edunova-text">eduNova</span>
          </div>
          <button className="sidebar-close-btn" onClick={toggleSidebar}>
            <HiX />
          </button>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`sidebar-nav-item ${activeMenu === item.id ? "active" : ""}`}
                onClick={() => handleMenuClick(item)}
              >
                <Icon className="sidebar-nav-icon" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quick Actions */}
        <div className="sidebar-quick-actions">
          <div className="sidebar-section-title">Actions rapides</div>
          <button className="sidebar-nav-item" onClick={() => { setSidebarOpen(false); navigate("/etudiant/ask"); }}>
            <HiSparkles className="sidebar-nav-icon" />
            <span>Assistant IA</span>
          </button>
          <button className="sidebar-nav-item" onClick={() => { setSidebarOpen(false); navigate("/etudiant/downloads"); }}>
            <HiDownload className="sidebar-nav-icon" />
            <span>Mes téléchargements</span>
          </button>
        </div>

        <div className="sidebar-footer">
          <button className="sidebar-nav-item logout-item" onClick={logoutAndRedirect}>
            <HiLogout className="sidebar-nav-icon" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <div className="main-content-wrapper">
        <header className="student-header">
          <div className="header-content">
            <div className="header-left">
              <button className="menu-toggle-btn" onClick={toggleSidebar}>
                <HiMenu />
              </button>
              <div className="logo">
                <div className="edunova-icon">
                  <HiAcademicCap />
                </div>
                <span className="edunova-text">eduNova</span>
              </div>
            </div>

            <div className="header-actions">
              <NotificationDropdown />

              <div className="header-user-menu">
                <UserAvatar
                  firstName={user?.first_name}
                  lastName={user?.last_name}
                  profileImage={user?.profile_image}
                  size={40}
                  className="header-user-avatar"
                  onClick={toggleProfileMenu}
                />

                {profileMenuOpen && (
                  <div className="header-profile-dropdown">
                    <div className="profile-dropdown-header">
                      <UserAvatar
                        firstName={user?.first_name}
                        lastName={user?.last_name}
                        profileImage={user?.profile_image}
                        size={48}
                        className="profile-dropdown-avatar"
                      />
                      <div>
                        <p className="profile-dropdown-name">{getFullName()}</p>
                        <p className="profile-dropdown-email">{getEmail()}</p>
                      </div>
                    </div>
                    <div className="profile-dropdown-divider"></div>
                    <button className="profile-dropdown-item" onClick={() => navigate("/profile/student")}>
                      <HiUser /> Mon Profil
                    </button>
                    <div className="profile-dropdown-divider"></div>
                    <button className="profile-dropdown-item logout-item" onClick={logoutAndRedirect}>
                      <HiLogout /> Déconnexion
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="student-main-content">
          <div className="student-container">
            {/* Bouton retour stylé */}
            <button
              onClick={() => navigate("/etudiant/courses")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.6rem 1.25rem",
                background: "white",
                border: "2px solid #e2e8f0",
                borderRadius: "10px",
                cursor: "pointer",
                marginBottom: "1.5rem",
                fontSize: "0.95rem",
                color: "#64748b",
                fontWeight: "500",
                transition: "all 0.2s",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#7c3aed";
                e.currentTarget.style.color = "#7c3aed";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "#e2e8f0";
                e.currentTarget.style.color = "#64748b";
              }}
            >
              <HiArrowLeft /> Retour aux cours
            </button>

            {loading ? (
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <div style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  border: "4px solid #e2e8f0",
                  borderTopColor: "#7c3aed",
                  animation: "spin 1s linear infinite",
                  margin: "0 auto 1rem"
                }} />
                <p style={{ color: "#64748b" }}>Chargement du cours...</p>
              </div>
            ) : !course ? (
              <div style={{ textAlign: "center", padding: "3rem" }}>
                <HiBookOpen style={{ fontSize: "4rem", color: "#cbd5e1", marginBottom: "1rem" }} />
                <p style={{ color: "#64748b", fontSize: "1.1rem" }}>Cours non trouvé</p>
              </div>
            ) : (
              <>
                {/* Page Header amélioré */}
                <div className="page-header" style={{ marginBottom: "1.5rem" }}>
                  <div className="page-header-left">
                    <h1 className="page-main-title" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                      <HiBookOpen style={{ color: "#7c3aed" }} />
                      {course.title}
                    </h1>
                    <p className="page-main-subtitle" style={{ color: "#64748b", marginTop: "0.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <HiUserCircle style={{ color: "#94a3b8" }} />
                      Par <strong style={{ color: "#1e293b" }}>{course.first_name} {course.last_name}</strong>
                    </p>
                  </div>
                  <div className="page-header-actions">
                   
                  </div>
                </div>

                {/* Statistiques du cours */}
                <div style={{ 
                  display: "grid", 
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", 
                  gap: "1rem", 
                  marginBottom: "1.5rem" 
                }}>
                  <div className="student-content-card" style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "1rem", 
                    padding: "1rem 1.5rem" 
                  }}>
                    <div style={{ 
                      background: "linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)", 
                      borderRadius: "12px", 
                      padding: "0.75rem",
                      color: "white"
                    }}>
                      <HiFolder size={24} />
                    </div>
                    <div>
                      <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Ressources</span>
                      <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>{course.contents?.length || 0}</p>
                    </div>
                  </div>
                  <div className="student-content-card" style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "1rem", 
                    padding: "1rem 1.5rem" 
                  }}>
                    <div style={{ 
                      background: "linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)", 
                      borderRadius: "12px", 
                      padding: "0.75rem",
                      color: "white"
                    }}>
                      <HiClipboardList size={24} />
                    </div>
                    <div>
                      <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Quiz</span>
                      <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>{quizzes.length}</p>
                    </div>
                  </div>
                  <div className="student-content-card" style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "1rem", 
                    padding: "1rem 1.5rem" 
                  }}>
                    <div style={{ 
                      background: "linear-gradient(135deg, #10b981 0%, #34d399 100%)", 
                      borderRadius: "12px", 
                      padding: "0.75rem",
                      color: "white"
                    }}>
                      <HiChat size={24} />
                    </div>
                    <div>
                      <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Questions</span>
                      <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>{questions.length}</p>
                    </div>
                  </div>
                  <div className="student-content-card" style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "1rem", 
                    padding: "1rem 1.5rem" 
                  }}>
                    <div style={{ 
                      background: "linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)", 
                      borderRadius: "12px", 
                      padding: "0.75rem",
                      color: "white"
                    }}>
                      <HiCheckCircle size={24} />
                    </div>
                    <div>
                      <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Quiz réussis</span>
                      <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>{quizzes.filter(q => q.status === "completed").length}</p>
                    </div>
                  </div>
                </div>

                {/* Description du cours */}
                {course.description && (
                  <div className="student-content-card" style={{ marginBottom: "1.5rem" }}>
                    <h2 className="content-card-title" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      📝 Description du cours
                    </h2>
                    <p style={{ color: "#64748b", lineHeight: "1.7" }}>{course.description}</p>
                  </div>
                )}

                {/* Onglets de navigation modernes */}
                <div style={{ 
                  display: "flex", 
                  gap: "0.75rem", 
                  marginBottom: "1.5rem",
                  background: "#f1f5f9",
                  padding: "0.5rem",
                  borderRadius: "12px",
                  width: "fit-content"
                }}>
                  <button
                    onClick={() => setActiveTab("resources")}
                    style={{
                      padding: "0.75rem 1.5rem",
                      background: activeTab === "resources" ? "white" : "transparent",
                      color: activeTab === "resources" ? "#7c3aed" : "#64748b",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "0.95rem",
                      fontWeight: "600",
                      transition: "all 0.2s",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      boxShadow: activeTab === "resources" ? "0 2px 8px rgba(0,0,0,0.1)" : "none"
                    }}
                  >
                    <HiDocumentText />
                    Ressources ({course.contents?.length || 0})
                  </button>
                  <button
                    onClick={() => setActiveTab("quizzes")}
                    style={{
                      padding: "0.75rem 1.5rem",
                      background: activeTab === "quizzes" ? "white" : "transparent",
                      color: activeTab === "quizzes" ? "#7c3aed" : "#64748b",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "0.95rem",
                      fontWeight: "600",
                      transition: "all 0.2s",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      boxShadow: activeTab === "quizzes" ? "0 2px 8px rgba(0,0,0,0.1)" : "none"
                    }}
                  >
                    <HiClipboardList />
                    Quiz ({quizzes.length})
                  </button>
                  <button
                    onClick={() => setActiveTab("questions")}
                    style={{
                      padding: "0.75rem 1.5rem",
                      background: activeTab === "questions" ? "white" : "transparent",
                      color: activeTab === "questions" ? "#7c3aed" : "#64748b",
                      border: "none",
                      cursor: "pointer",
                      fontSize: "0.95rem",
                      fontWeight: "600",
                      transition: "all 0.2s",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.5rem",
                      boxShadow: activeTab === "questions" ? "0 2px 8px rgba(0,0,0,0.1)" : "none"
                    }}
                  >
                    <HiQuestionMarkCircle />
                    Questions ({questions.length})
                  </button>
                </div>

                {/* Contenu des onglets */}
                {activeTab === "resources" && renderResourcesTab()}
                {activeTab === "quizzes" && renderQuizzesTab()}
                {activeTab === "questions" && renderQuestionsTab()}
              </>
            )}
          </div>
        </main>

        <Footer />
      </div>
      
      {/* AI Assistant Bubble */}
      <AIAssistantBubble />
    </div>
  );
}
