import { useState, useEffect, useRef } from "react";
import { HiPaperAirplane, HiX, HiUser, HiClock, HiPlus, HiAcademicCap } from "react-icons/hi";
import { messagingService } from "../services/messagingService";
import UserAvatar from "./UserAvatar";
import "./InstantMessaging.css";

export default function InstantMessaging({ user }) {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [teachers, setTeachers] = useState([]);
  const [loadingTeachers, setLoadingTeachers] = useState(false);
  const messagesEndRef = useRef(null);
  const messageInputRef = useRef(null);
  const messagesContainerRef = useRef(null);

  const isStudent = user?.role === 'etudiant' || user?.role === 'étudiant' || user?.role === 'student';

  // Charger les conversations
  useEffect(() => {
    loadConversations();
    // Rafraîchir toutes les 10 secondes
    const interval = setInterval(loadConversations, 10000);
    return () => clearInterval(interval);
  }, []);

  // Charger les messages quand une conversation est sélectionnée
  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
      // Rafraîchir les messages toutes les 3 secondes
      const interval = setInterval(() => loadMessages(selectedConversation.id), 3000);
      return () => clearInterval(interval);
    }
  }, [selectedConversation]);

  // Désactivé: Pas de scroll automatique
  useEffect(() => {
    // Ne rien faire - scroll désactivé
  }, [messages]);

  const scrollToBottom = () => {
    // Fonction désactivée
  };

  const isUserNearBottom = () => {
    if (!messagesContainerRef.current) return true;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    const threshold = 150; // pixels from bottom
    return scrollHeight - scrollTop - clientHeight < threshold;
  };

  const handleScroll = () => {
    // Ne rien faire - laisser l'utilisateur contrôler le scroll
    // Le scroll automatique ne se fera que lors de l'envoi d'un nouveau message
  };

  const loadConversations = async () => {
    try {
      const data = await messagingService.getConversations();
      setConversations(data);
    } catch (err) {
      console.error("Erreur chargement conversations:", err);
    } finally {
      setLoading(false);
    }
  };

  // Charger les enseignants pour les étudiants
  const loadTeachers = async () => {
    if (!isStudent) return;
    setLoadingTeachers(true);
    try {
      const data = await messagingService.getMyTeachers();
      // Les enseignants sont déjà uniques grâce au GROUP BY côté backend
      // course_titles contient la liste des cours séparés par ', '
      setTeachers(data);
    } catch (err) {
      console.error("Erreur chargement enseignants:", err);
    } finally {
      setLoadingTeachers(false);
    }
  };

  const handleNewConversation = () => {
    setShowNewConversation(true);
    if (isStudent) {
      loadTeachers();
    }
  };

  const startConversationWithTeacher = async (teacher) => {
    try {
      // Si une conversation existe déjà, la sélectionner
      if (teacher.conversation_id) {
        const existingConv = conversations.find(c => c.id === teacher.conversation_id);
        if (existingConv) {
          setSelectedConversation(existingConv);
          setShowNewConversation(false);
          return;
        }
      }
      
      // Créer une nouvelle conversation - prendre le premier course_id
      const courseId = teacher.course_ids ? teacher.course_ids.split(',')[0] : null;
      const newConv = await messagingService.createConversation(teacher.id, null, courseId);
      await loadConversations();
      setSelectedConversation({
        ...newConv,
        first_name: teacher.first_name,
        last_name: teacher.last_name,
        email: teacher.email,
        teacher_id: teacher.id
      });
      setShowNewConversation(false);
    } catch (err) {
      console.error("Erreur création conversation:", err);
      alert("Erreur lors de la création de la conversation");
    }
  };

  const loadMessages = async (conversationId) => {
    try {
      const data = await messagingService.getMessages(conversationId);
      setMessages(data);
      
      // Marquer comme lu
      await messagingService.markAsRead(conversationId);
      // Mettre à jour le compteur de non-lus
      setConversations(prev =>
        prev.map(c =>
          c.id === conversationId ? { ...c, unread_count: 0 } : c
        )
      );
    } catch (err) {
      console.error("Erreur chargement messages:", err);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedConversation || sending) return;

    setSending(true);
    
    try {
      // Déterminer le receiver_id selon le rôle
      let receiverId;
      if (isStudent) {
        receiverId = selectedConversation.teacher_id;
      } else {
        receiverId = selectedConversation.student_id;
      }
      
      const message = await messagingService.sendMessage(
        selectedConversation.id,
        receiverId,
        newMessage.trim()
      );
      
      setMessages(prev => [...prev, message]);
      setNewMessage("");
      messageInputRef.current?.focus();
      
      // Mettre à jour la conversation dans la liste
      setConversations(prev =>
        prev.map(c =>
          c.id === selectedConversation.id
            ? { ...c, last_message: newMessage.trim(), last_message_at: new Date() }
            : c
        )
      );
    } catch (err) {
      console.error("Erreur envoi message:", err);
      alert("Erreur lors de l'envoi du message");
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    if (diffDays === 1) return "Hier";
    if (diffDays < 7) return `Il y a ${diffDays} jours`;
    
    return date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "short",
    });
  };

  const formatMessageTime = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="messaging-container">
        <p className="text-center py-8 text-gray-500">Chargement...</p>
      </div>
    );
  }

  return (
    <div className="messaging-container">
      <div className="messaging-layout">
        {/* Liste des conversations */}
        <div className="conversations-list">
          <div className="conversations-header">
            <h3>Messages</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="conversations-count">{conversations.length}</span>
              {isStudent && (
                <button 
                  className="new-conversation-btn"
                  onClick={handleNewConversation}
                  title="Nouvelle conversation"
                  style={{
                    background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.4rem 0.6rem',
                    color: 'white',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    fontSize: '0.8rem'
                  }}
                >
                  <HiPlus />
                </button>
              )}
            </div>
          </div>
          
          {/* Panel nouvelle conversation pour étudiants */}
          {showNewConversation && isStudent && (
            <div className="new-conversation-panel" style={{
              padding: '1rem',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: '600', color: '#1e293b' }}>
                  Contacter un enseignant
                </h4>
                <button 
                  onClick={() => setShowNewConversation(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
                >
                  <HiX />
                </button>
              </div>
              
              {loadingTeachers ? (
                <p style={{ fontSize: '0.85rem', color: '#64748b', textAlign: 'center' }}>Chargement...</p>
              ) : teachers.length === 0 ? (
                <p style={{ fontSize: '0.85rem', color: '#64748b', textAlign: 'center' }}>
                  Inscrivez-vous à des cours pour contacter des enseignants
                </p>
              ) : (
                <div style={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '0.5rem',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  paddingRight: '0.5rem'
                }}>
                  {teachers.map((teacher) => (
                    <div
                      key={teacher.id}
                      onClick={() => startConversationWithTeacher(teacher)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.75rem',
                        background: 'white',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        border: '1px solid #e2e8f0',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => e.currentTarget.style.borderColor = '#7c3aed'}
                      onMouseOut={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                    >
                      <UserAvatar
                        firstName={teacher.first_name}
                        lastName={teacher.last_name}
                        profileImage={teacher.profile_image}
                        size={40}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontWeight: '500', fontSize: '0.9rem', color: '#1e293b' }}>
                          {teacher.first_name} {teacher.last_name}
                        </p>
                        <p style={{ 
                          fontSize: '0.75rem', 
                          color: '#64748b', 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '0.25rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}>
                          <HiAcademicCap style={{ flexShrink: 0 }} /> 
                          {teacher.course_titles || 'Aucun cours'}
                        </p>
                      </div>
                      {teacher.conversation_id && (
                        <span style={{
                          fontSize: '0.7rem',
                          background: '#ddd6fe',
                          color: '#7c3aed',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '4px',
                          flexShrink: 0
                        }}>
                          Existante
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {conversations.length === 0 ? (
            <div className="empty-conversations">
              <HiUser className="empty-icon" />
              <p>Aucune conversation</p>
              {isStudent && (
                <button 
                  onClick={handleNewConversation}
                  style={{
                    marginTop: '0.75rem',
                    background: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.5rem 1rem',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  Contacter un enseignant
                </button>
              )}
            </div>
          ) : (
            <div className="conversations-items">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  className={`conversation-item ${
                    selectedConversation?.id === conv.id ? "active" : ""
                  }`}
                  onClick={() => setSelectedConversation(conv)}
                >
                  <UserAvatar
                    firstName={conv.first_name}
                    lastName={conv.last_name}
                    profileImage={conv.profile_image}
                    size={48}
                    className="conversation-avatar"
                  />
                  <div className="conversation-info">
                    <div className="conversation-header-row">
                      <span className="conversation-name">
                        {conv.first_name} {conv.last_name}
                      </span>
                      <span className="conversation-time">
                        {formatTime(conv.last_message_at)}
                      </span>
                    </div>
                    <div className="conversation-preview">
                      <span className={conv.unread_count > 0 ? "unread" : ""}>
                        {conv.last_message || "Aucun message"}
                      </span>
                      {conv.unread_count > 0 && (
                        <span className="unread-badge">{conv.unread_count}</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Zone de messages */}
        <div className="messages-area">
          {!selectedConversation ? (
            <div className="no-conversation-selected">
              <HiUser className="empty-icon-large" />
              <p>Sélectionnez une conversation</p>
              <span>{isStudent ? "Choisissez un enseignant pour commencer à discuter" : "Choisissez un étudiant pour commencer à discuter"}</span>
            </div>
          ) : (
            <>
              {/* Header de la conversation */}
              <div className="messages-header">
                <div className="messages-header-info">
                  <UserAvatar
                    firstName={selectedConversation.first_name}
                    lastName={selectedConversation.last_name}
                    profileImage={selectedConversation.profile_image}
                    size={48}
                    className="messages-avatar"
                  />
                  <div>
                    <h4>
                      {selectedConversation.first_name}{" "}
                      {selectedConversation.last_name}
                    </h4>
                    <span className="messages-email">
                      {selectedConversation.email}
                    </span>
                  </div>
                </div>
                <button
                  className="close-conversation-btn"
                  onClick={() => setSelectedConversation(null)}
                >
                  <HiX />
                </button>
              </div>

              {/* Liste des messages */}
              <div className="messages-list" ref={messagesContainerRef}>
                {messages.length === 0 ? (
                  <div className="no-messages">
                    <p>Aucun message dans cette conversation</p>
                    <span>Envoyez le premier message !</span>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`message-item ${
                        msg.sender_id === user?.id ? "sent" : "received"
                      }`}
                    >
                      <div className="message-bubble">
                        <p className="message-text">{msg.message}</p>
                        <span className="message-time">
                          <HiClock className="time-icon" />
                          {formatMessageTime(msg.created_at)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Formulaire d'envoi */}
              <form className="message-input-form" onSubmit={handleSendMessage}>
                <input
                  ref={messageInputRef}
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Écrivez votre message..."
                  className="message-input"
                  disabled={sending}
                />
                <button
                  type="submit"
                  className="send-message-btn"
                  disabled={!newMessage.trim() || sending}
                >
                  <HiPaperAirplane />
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
