import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  HiMenu,
  HiHome,
  HiBookOpen,
  HiClipboardList,
  HiCheckCircle,
  HiChatAlt2,
  HiUser,
  HiFolder,
  HiLogout,
  HiX,
  HiAcademicCap,
  HiSearch,
  HiFilter,
  HiPlus,
  HiUsers,
  HiDownload,
  HiSparkles,
  HiTrendingUp,
  HiPlay,
} from "react-icons/hi";
import Footer from "../../components/Footer";
import AIAssistantBubble from "../../components/AIAssistantBubble";
import NotificationDropdown from "../../components/NotificationDropdown";
import UserAvatar from "../../components/UserAvatar";
import useUserProfile from "../../hooks/useUserProfile";
import "./StudentDashboard.css";

export default function StudentCourses({ handleLogout }) {
  const navigate = useNavigate();
  const { user } = useUserProfile();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState("courses");
  const [courses, setCourses] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAvailable, setLoadingAvailable] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterProgress, setFilterProgress] = useState("all");
  const [activeTab, setActiveTab] = useState("enrolled"); // "enrolled" ou "available"
  const [enrollingCourseId, setEnrollingCourseId] = useState(null);

  const logoutAndRedirect = () => {
    handleLogout();
    navigate("/login");
  };

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const toggleProfileMenu = () => setProfileMenuOpen(!profileMenuOpen);

  useEffect(() => {
    const handleClickOutside = (event) => {
      const profileMenu = document.querySelector(".header-user-menu");
      if (profileMenu && !profileMenu.contains(event.target) && profileMenuOpen) {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [profileMenuOpen]);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await fetch("http://localhost:5000/api/student/courses", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setCourses(data);
        } else {
          console.error("Erreur lors du chargement des cours");
        }
      } catch (error) {
        console.error("Erreur:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  // Charger les cours disponibles quand on change d'onglet
  useEffect(() => {
    if (activeTab === "available") {
      fetchAvailableCourses();
    }
  }, [activeTab]);

  const fetchAvailableCourses = async () => {
    setLoadingAvailable(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/student/courses/available", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setAvailableCourses(data);
      } else {
        console.error("Erreur lors du chargement des cours disponibles");
      }
    } catch (error) {
      console.error("Erreur:", error);
    } finally {
      setLoadingAvailable(false);
    }
  };

  const handleEnroll = async (courseId) => {
    setEnrollingCourseId(courseId);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:5000/api/student/courses/${courseId}/enroll`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        alert("Inscription réussie ! Vous pouvez maintenant accéder au cours et contacter l'enseignant.");
        // Mettre à jour les listes
        setAvailableCourses(prev => prev.map(c => 
          c.id === courseId ? { ...c, is_enrolled: true } : c
        ));
        // Recharger les cours inscrits
        const coursesResponse = await fetch("http://localhost:5000/api/student/courses", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (coursesResponse.ok) {
          const coursesData = await coursesResponse.json();
          setCourses(coursesData);
        }
      } else {
        const error = await response.json();
        alert(error.message || "Erreur lors de l'inscription");
      }
    } catch (error) {
      console.error("Erreur:", error);
      alert("Erreur lors de l'inscription");
    } finally {
      setEnrollingCourseId(null);
    }
  };

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") {
        setSidebarOpen(false);
        setProfileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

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

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.instructor.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterProgress === "all") return matchesSearch;
    if (filterProgress === "in-progress") return matchesSearch && course.progress > 0 && course.progress < 100;
    if (filterProgress === "completed") return matchesSearch && course.progress === 100;
    if (filterProgress === "not-started") return matchesSearch && course.progress === 0;
    
    return matchesSearch;
  });

  const getProgressColor = (progress) => {
    if (progress === 0) return "#94a3b8";
    if (progress < 50) return "#ef4444";
    if (progress < 80) return "#f59e0b";
    return "#10b981";
  };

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
            {/* Page Header */}
            <div className="page-header" style={{ marginBottom: "1.5rem" }}>
              <div className="page-header-left">
                <h1 className="page-main-title" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <HiBookOpen style={{ color: "#7c3aed" }} />
                  Mes Cours
                </h1>
                <p className="page-main-subtitle" style={{ color: "#64748b", marginTop: "0.25rem" }}>
                  Explorez et suivez vos cours inscrits
                </p>
              </div>
              <div className="page-header-actions">
                
              </div>
            </div>

            {/* STATISTIQUES COURS */}
            {!loading && courses.length > 0 && (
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
                    <HiBookOpen size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Total Cours</span>
                    <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>{courses.length}</p>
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
                    <HiPlay size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: "0.875rem", color: "#64748b" }}>En cours</span>
                    <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>
                      {courses.filter(c => c.progress > 0 && c.progress < 100).length}
                    </p>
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
                    <HiCheckCircle size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Terminés</span>
                    <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>
                      {courses.filter(c => c.progress === 100).length}
                    </p>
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
                    <HiTrendingUp size={24} />
                  </div>
                  <div>
                    <span style={{ fontSize: "0.875rem", color: "#64748b" }}>Progression</span>
                    <p style={{ fontSize: "1.5rem", fontWeight: "700", color: "#1e293b" }}>
                      {Math.round(courses.reduce((sum, c) => sum + c.progress, 0) / courses.length)}%
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Onglets */}
            <div style={{ 
              display: 'flex', 
              gap: '0.75rem', 
              marginBottom: '1.5rem',
              background: '#f1f5f9',
              padding: '0.5rem',
              borderRadius: '12px',
              width: 'fit-content'
            }}>
              <button
                onClick={() => setActiveTab("enrolled")}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: 'none',
                  background: activeTab === "enrolled" ? 'white' : 'transparent',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: activeTab === "enrolled" ? '#7c3aed' : '#64748b',
                  borderRadius: '8px',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: activeTab === "enrolled" ? '0 2px 8px rgba(0,0,0,0.1)' : 'none'
                }}
              >
                <HiBookOpen />
                Mes cours ({courses.length})
              </button>
              <button
                onClick={() => setActiveTab("available")}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: 'none',
                  background: activeTab === "available" ? 'white' : 'transparent',
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  color: activeTab === "available" ? '#7c3aed' : '#64748b',
                  borderRadius: '8px',
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: activeTab === "available" ? '0 2px 8px rgba(0,0,0,0.1)' : 'none'
                }}
              >
                <HiPlus />
                Découvrir
              </button>
            </div>

            {/* Barre de recherche et filtres */}
            <div style={{ 
              display: 'flex', 
              gap: '1rem', 
              marginBottom: '1.5rem',
              flexWrap: 'wrap',
              alignItems: 'center'
            }}>
              <div style={{ 
                flex: '1', 
                minWidth: '250px',
                position: 'relative'
              }}>
                <HiSearch style={{
                  position: 'absolute',
                  left: '1rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                  fontSize: '1.25rem'
                }} />
                <input
                  type="text"
                  placeholder="Rechercher un cours..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.875rem 1rem 0.875rem 3rem',
                    border: '2px solid #e2e8f0',
                    borderRadius: '12px',
                    fontSize: '0.95rem',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#7c3aed'}
                  onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                />
              </div>

              <div style={{ 
                display: 'flex', 
                gap: '0.5rem', 
                alignItems: 'center',
                background: 'white',
                padding: '0.5rem 1rem',
                borderRadius: '12px',
                border: '2px solid #e2e8f0'
              }}>
                <HiFilter style={{ color: '#7c3aed', fontSize: '1.25rem' }} />
                <select
                  value={filterProgress}
                  onChange={(e) => setFilterProgress(e.target.value)}
                  style={{
                    padding: '0.5rem',
                    border: 'none',
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    outline: 'none',
                    background: 'transparent',
                    color: '#475569',
                    fontWeight: '500'
                  }}
                >
                  <option value="all">📚 Tous les cours</option>
                  <option value="in-progress">▶️ En cours</option>
                  <option value="completed">✅ Terminés</option>
                  <option value="not-started">⏸️ Non commencés</option>
                </select>
              </div>
            </div>

            {/* Liste des cours */}
            <div className="student-content-card">
              {activeTab === "enrolled" ? (
                // Onglet Cours inscrits
                <>
                  {loading ? (
                    <div style={{ textAlign: 'center', padding: '3rem' }}>
                      <p>Chargement des cours...</p>
                    </div>
                  ) : filteredCourses.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem' }}>
                      <HiBookOpen style={{ fontSize: '4rem', color: '#cbd5e1', margin: '0 auto 1rem' }} />
                      <p style={{ fontSize: '1.1rem', color: '#64748b' }}>
                        {searchTerm || filterProgress !== "all" 
                          ? "Aucun cours ne correspond à votre recherche"
                          : "Vous n'êtes inscrit à aucun cours pour le moment"}
                      </p>
                      {!searchTerm && filterProgress === "all" && (
                        <button
                          onClick={() => setActiveTab("available")}
                          style={{
                            marginTop: '1rem',
                            padding: '0.75rem 1.5rem',
                            background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontWeight: '500'
                          }}
                        >
                          <HiPlus style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                          Découvrir les cours disponibles
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                      gap: '1.25rem'
                    }}>
                      {filteredCourses.map((course, index) => {
                        const colors = [
                          { bg: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)', light: '#f3e8ff' },
                          { bg: 'linear-gradient(135deg, #3b82f6 0%, #60a5fa 100%)', light: '#dbeafe' },
                          { bg: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)', light: '#d1fae5' },
                          { bg: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)', light: '#fef3c7' },
                          { bg: 'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)', light: '#fce7f3' },
                          { bg: 'linear-gradient(135deg, #06b6d4 0%, #22d3ee 100%)', light: '#cffafe' },
                        ];
                        const colorSet = colors[index % colors.length];
                        
                        return (
                          <div 
                            key={course.id} 
                            className="course-card-enhanced"
                            onClick={() => navigate(`/etudiant/course/${course.id}`)}
                          >
                            {/* Header avec dégradé */}
                            <div className="course-card-header" style={{ background: colorSet.bg }}>
                              <div className="course-card-header-content">
                                <HiBookOpen className="course-header-icon" />
                                <span className="course-progress-badge-top">
                                  {course.progress}%
                                </span>
                              </div>
                            </div>
                            
                            {/* Corps de la carte */}
                            <div className="course-card-body">
                              <h3 className="course-card-title-enhanced">{course.title}</h3>
                              <p className="course-card-instructor">
                                <HiUser className="instructor-icon" />
                                {course.instructor}
                              </p>
                              
                              {/* Progression */}
                              <div className="course-progress-section">
                                <div className="progress-header">
                                  <span className="progress-label">Progression</span>
                                  <span className="progress-value">{course.completed_modules}/{course.total_modules} modules</span>
                                </div>
                                <div className="progress-bar-enhanced">
                                  <div 
                                    className="progress-fill-enhanced" 
                                    style={{ 
                                      width: `${course.progress}%`,
                                      background: colorSet.bg
                                    }}
                                  ></div>
                                </div>
                              </div>
                              
                              {/* Footer */}
                              <div className="course-card-footer-enhanced">
                                <span className={`course-status-badge ${course.progress === 0 ? 'not-started' : course.progress === 100 ? 'completed' : 'in-progress'}`}>
                                  {course.progress === 0 ? "Non commencé" : 
                                   course.progress === 100 ? "✓ Terminé" : 
                                   "En cours"}
                                </span>
                                <button className="course-continue-btn-enhanced" style={{ background: colorSet.bg }}>
                                  <HiPlay /> Continuer
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : (
                // Onglet Cours disponibles
                <>
                  {loadingAvailable ? (
                    <div style={{ textAlign: 'center', padding: '3rem' }}>
                      <p>Chargement des cours disponibles...</p>
                    </div>
                  ) : availableCourses.filter(c => !c.is_enrolled).length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem' }}>
                      <HiAcademicCap style={{ fontSize: '4rem', color: '#cbd5e1', margin: '0 auto 1rem' }} />
                      <p style={{ fontSize: '1.1rem', color: '#64748b' }}>
                        Vous êtes déjà inscrit à tous les cours disponibles !
                      </p>
                    </div>
                  ) : (
                    <div style={{ 
                      display: 'grid', 
                      gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                      gap: '1.5rem'
                    }}>
                      {availableCourses.filter(c => !c.is_enrolled).map((course) => (
                        <div 
                          key={course.id} 
                          style={{ 
                            background: 'white',
                            borderRadius: '12px',
                            padding: '1.5rem',
                            border: '1px solid #e2e8f0',
                            transition: 'transform 0.2s, box-shadow 0.2s'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.transform = 'translateY(-4px)';
                            e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.1)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.transform = 'translateY(0)';
                            e.currentTarget.style.boxShadow = '';
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                            <div style={{
                              width: '50px',
                              height: '50px',
                              borderRadius: '12px',
                              background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'white',
                              fontSize: '1.5rem',
                              flexShrink: 0
                            }}>
                              <HiBookOpen />
                            </div>
                            <div style={{ flex: 1 }}>
                              <h3 style={{ 
                                fontSize: '1.1rem', 
                                fontWeight: '600', 
                                color: '#1e293b',
                                marginBottom: '0.25rem'
                              }}>
                                {course.title}
                              </h3>
                              <p style={{ 
                                fontSize: '0.875rem', 
                                color: '#64748b',
                                marginBottom: '0.5rem'
                              }}>
                                Par {course.instructor}
                              </p>
                              {course.description && (
                                <p style={{ 
                                  fontSize: '0.85rem', 
                                  color: '#94a3b8',
                                  marginBottom: '0.75rem',
                                  lineHeight: '1.5',
                                  display: '-webkit-box',
                                  WebkitLineClamp: 2,
                                  WebkitBoxOrient: 'vertical',
                                  overflow: 'hidden'
                                }}>
                                  {course.description}
                                </p>
                              )}
                              <div style={{ 
                                display: 'flex', 
                                gap: '1rem', 
                                fontSize: '0.8rem', 
                                color: '#64748b',
                                marginBottom: '1rem'
                              }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <HiUsers /> {course.students_count || 0} étudiants
                                </span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <HiFolder /> {course.modules_count || 0} modules
                                </span>
                              </div>
                              <button
                                onClick={() => handleEnroll(course.id)}
                                disabled={enrollingCourseId === course.id}
                                style={{
                                  width: '100%',
                                  padding: '0.75rem',
                                  background: enrollingCourseId === course.id 
                                    ? '#94a3b8' 
                                    : 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '8px',
                                  cursor: enrollingCourseId === course.id ? 'not-allowed' : 'pointer',
                                  fontWeight: '500',
                                  fontSize: '0.9rem',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  gap: '0.5rem'
                                }}
                              >
                                {enrollingCourseId === course.id ? (
                                  "Inscription en cours..."
                                ) : (
                                  <>
                                    <HiPlus /> S'inscrire au cours
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Conseils */}
            <div className="student-content-card" style={{ marginTop: "1.5rem" }}>
              <h3 style={{ 
                fontSize: "1.1rem", 
                fontWeight: "600", 
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem"
              }}>
                💡 Conseils pour réussir vos cours
              </h3>
              <div style={{ 
                display: "grid", 
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", 
                gap: "1rem" 
              }}>
                <div style={{ 
                  display: "flex", 
                  alignItems: "flex-start", 
                  gap: "0.75rem",
                  padding: "0.75rem",
                  background: "#f8fafc",
                  borderRadius: "8px"
                }}>
                  <span style={{ fontSize: "1.25rem" }}>📅</span>
                  <p style={{ fontSize: "0.9rem", color: "#475569" }}>Établissez un planning de révision régulier</p>
                </div>
                <div style={{ 
                  display: "flex", 
                  alignItems: "flex-start", 
                  gap: "0.75rem",
                  padding: "0.75rem",
                  background: "#f8fafc",
                  borderRadius: "8px"
                }}>
                  <span style={{ fontSize: "1.25rem" }}>📝</span>
                  <p style={{ fontSize: "0.9rem", color: "#475569" }}>Prenez des notes pendant vos cours</p>
                </div>
                <div style={{ 
                  display: "flex", 
                  alignItems: "flex-start", 
                  gap: "0.75rem",
                  padding: "0.75rem",
                  background: "#f8fafc",
                  borderRadius: "8px"
                }}>
                  <span style={{ fontSize: "1.25rem" }}>💬</span>
                  <p style={{ fontSize: "0.9rem", color: "#475569" }}>N'hésitez pas à contacter vos enseignants</p>
                </div>
                <div style={{ 
                  display: "flex", 
                  alignItems: "flex-start", 
                  gap: "0.75rem",
                  padding: "0.75rem",
                  background: "#f8fafc",
                  borderRadius: "8px"
                }}>
                  <span style={{ fontSize: "1.25rem" }}>🎯</span>
                  <p style={{ fontSize: "0.9rem", color: "#475569" }}>Fixez-vous des objectifs hebdomadaires</p>
                </div>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
      
      {/* AI Assistant Bubble */}
      <AIAssistantBubble />
    </div>
  );
}
