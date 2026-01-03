import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  HiSparkles,
  HiX,
  HiPaperAirplane,
  HiLightBulb,
  HiExternalLink,
} from "react-icons/hi";
import "./AIAssistantBubble.css";

export default function AIAssistantBubble() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  const bubbleWindowRef = useRef(null);
  const bubbleBtnRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Fermer la bulle si on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isOpen &&
        bubbleWindowRef.current &&
        !bubbleWindowRef.current.contains(event.target) &&
        bubbleBtnRef.current &&
        !bubbleBtnRef.current.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Ne pas afficher sur la page de l'assistant IA
  if (location.pathname === "/etudiant/ask") {
    return null;
  }

  const suggestedQuestions = [
    "Comment améliorer mes notes ?",
    "Aide-moi à réviser",
    "Explique-moi un concept",
  ];

  const generateAIResponse = (userQuestion) => {
    const responses = {
      default: `Je comprends votre question. Voici quelques conseils :

• Consultez vos cours sur la plateforme
• Utilisez la messagerie pour contacter vos enseignants
• Pratiquez régulièrement avec les quiz

Pour une aide plus détaillée, visitez la page Assistant IA complète.`,
      notes: `Pour améliorer vos notes :
• Créez un planning de révision
• Faites des fiches de révision
• Pratiquez avec les quiz disponibles
• Posez des questions à vos enseignants`,
      revision: `Conseils de révision :
• Technique Pomodoro : 25 min travail, 5 min pause
• Relisez vos cours régulièrement
• Faites des exercices pratiques
• Testez-vous avec les quiz`,
    };

    const lowerQuestion = userQuestion.toLowerCase();
    if (lowerQuestion.includes("note") || lowerQuestion.includes("améliorer")) {
      return responses.notes;
    } else if (lowerQuestion.includes("révis") || lowerQuestion.includes("revis")) {
      return responses.revision;
    }
    return responses.default;
  };

  const handleSend = () => {
    if (!question.trim()) return;

    const userMsg = {
      id: Date.now(),
      type: "user",
      content: question
    };
    setMessages(prev => [...prev, userMsg]);
    setQuestion("");
    setIsLoading(true);

    setTimeout(() => {
      const aiMsg = {
        id: Date.now() + 1,
        type: "ai",
        content: generateAIResponse(userMsg.content)
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsLoading(false);
    }, 1000);
  };

  const handleOpenFull = () => {
    navigate("/etudiant/ask");
    setIsOpen(false);
  };

  return (
    <>
      {/* Floating Button */}
      <button
        ref={bubbleBtnRef}
        className={`ai-bubble-btn ${isOpen ? "hidden" : ""}`}
        onClick={() => setIsOpen(true)}
        title="Assistant IA"
      >
        <HiSparkles />
      </button>

      {/* Chat Window */}
      <div ref={bubbleWindowRef} className={`ai-bubble-window ${isOpen ? "open" : ""}`}>
        {/* Header */}
        <div className="ai-bubble-header">
          <div className="ai-bubble-title">
            <HiSparkles />
            <span>Assistant IA</span>
          </div>
          <div className="ai-bubble-header-actions">
            <button onClick={handleOpenFull} title="Ouvrir en plein écran">
              <HiExternalLink />
            </button>
            <button onClick={() => setIsOpen(false)} title="Fermer">
              <HiX />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="ai-bubble-messages">
          {messages.length === 0 ? (
            <div className="ai-bubble-welcome">
              <div className="ai-bubble-welcome-icon">
                <HiLightBulb />
              </div>
              <p>Comment puis-je vous aider ?</p>
              <div className="ai-bubble-suggestions">
                {suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => setQuestion(q)}
                    className="ai-bubble-suggestion"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`ai-bubble-message ${msg.type}`}
                >
                  {msg.type === "ai" && (
                    <div className="ai-bubble-message-avatar">
                      <HiSparkles />
                    </div>
                  )}
                  <div className="ai-bubble-message-content">
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="ai-bubble-message ai">
                  <div className="ai-bubble-message-avatar">
                    <HiSparkles />
                  </div>
                  <div className="ai-bubble-message-content typing">
                    <span>●</span><span>●</span><span>●</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="ai-bubble-input">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            placeholder="Posez votre question..."
          />
          <button
            onClick={handleSend}
            disabled={!question.trim() || isLoading}
            className="ai-bubble-send"
          >
            <HiPaperAirplane />
          </button>
        </div>
      </div>
    </>
  );
}
