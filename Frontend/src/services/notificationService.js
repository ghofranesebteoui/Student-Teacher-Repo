// Service centralisé pour les notifications
const API_BASE = "http://localhost:5000/api";

class NotificationService {
  constructor() {
    this.listeners = new Set();
    this.notifications = [];
    this.unreadCount = 0;
    this.isPolling = false;
    this.pollInterval = null;
  }

  // Ajouter un écouteur pour les mises à jour
  subscribe(callback) {
    this.listeners.add(callback);
    // Retourner l'état actuel immédiatement
    callback({
      notifications: this.notifications,
      unreadCount: this.unreadCount,
    });

    // Démarrer le polling si ce n'est pas déjà fait
    if (!this.isPolling) {
      this.startPolling();
    }

    return () => {
      this.listeners.delete(callback);
      // Arrêter le polling si plus d'écouteurs
      if (this.listeners.size === 0) {
        this.stopPolling();
      }
    };
  }

  // Notifier tous les écouteurs
  notifyListeners() {
    this.listeners.forEach((callback) => {
      callback({
        notifications: this.notifications,
        unreadCount: this.unreadCount,
      });
    });
  }

  // Récupérer les notifications depuis l'API
  async fetchNotifications() {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        this.notifications = this.getDemoNotifications();
        this.unreadCount = this.notifications.filter((n) => !n.read).length;
        this.notifyListeners();
        return;
      }

      const res = await fetch(`${API_BASE}/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (res.ok) {
        const data = await res.json();
        this.notifications = data.notifications || [];
        this.unreadCount = data.unreadCount || 0;
      } else {
        // Fallback aux données de démonstration
        this.notifications = this.getDemoNotifications();
        this.unreadCount = this.notifications.filter((n) => !n.read).length;
      }
    } catch (err) {
      console.error("Erreur chargement notifications:", err);
      this.notifications = this.getDemoNotifications();
      this.unreadCount = this.notifications.filter((n) => !n.read).length;
    }

    this.notifyListeners();
  }

  // Démarrer le polling
  startPolling(intervalMs = 15000) {
    if (this.isPolling) return;

    this.isPolling = true;
    this.fetchNotifications(); // Fetch immédiat

    // Rafraîchir toutes les 15 secondes pour les notifications en temps réel
    this.pollInterval = setInterval(() => {
      this.fetchNotifications();
    }, intervalMs);
  }

  // Arrêter le polling
  stopPolling() {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
      this.pollInterval = null;
    }
    this.isPolling = false;
  }

  // Marquer une notification comme lue
  async markAsRead(notificationId) {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await fetch(`${API_BASE}/notifications/${notificationId}/read`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }

      this.notifications = this.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.notifyListeners();
    } catch (err) {
      console.error("Erreur marquage notification:", err);
      // Mettre à jour localement quand même
      this.notifications = this.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      );
      this.unreadCount = Math.max(0, this.unreadCount - 1);
      this.notifyListeners();
    }
  }

  // Marquer toutes les notifications comme lues
  async markAllAsRead() {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await fetch(`${API_BASE}/notifications/read-all`, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }

      this.notifications = this.notifications.map((n) => ({
        ...n,
        read: true,
      }));
      this.unreadCount = 0;
      this.notifyListeners();
    } catch (err) {
      console.error("Erreur marquage toutes notifications:", err);
      this.notifications = this.notifications.map((n) => ({
        ...n,
        read: true,
      }));
      this.unreadCount = 0;
      this.notifyListeners();
    }
  }

  // Supprimer une notification
  async deleteNotification(notificationId) {
    try {
      const token = localStorage.getItem("token");
      if (token) {
        await fetch(`${API_BASE}/notifications/${notificationId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
      }

      const notif = this.notifications.find((n) => n.id === notificationId);
      if (notif && !notif.read) {
        this.unreadCount = Math.max(0, this.unreadCount - 1);
      }
      this.notifications = this.notifications.filter(
        (n) => n.id !== notificationId
      );
      this.notifyListeners();
    } catch (err) {
      console.error("Erreur suppression notification:", err);
      const notif = this.notifications.find((n) => n.id === notificationId);
      if (notif && !notif.read) {
        this.unreadCount = Math.max(0, this.unreadCount - 1);
      }
      this.notifications = this.notifications.filter(
        (n) => n.id !== notificationId
      );
      this.notifyListeners();
    }
  }

  // Forcer un rafraîchissement
  refresh() {
    return this.fetchNotifications();
  }

  // Données de démonstration
  getDemoNotifications() {
    const role = this.getUserRole();

    if (role === "enseignant" || role === "teacher") {
      return [
        {
          id: 1,
          type: "success",
          category: "quiz",
          title: "Quiz complété",
          message:
            "L'étudiant Ahmed Ben Ali a terminé le quiz 'Introduction à React' avec 85%",
          time: "Il y a 5 minutes",
          read: false,
        },
        {
          id: 2,
          type: "info",
          category: "message",
          title: "Nouveau message",
          message: "Vous avez reçu un nouveau message de Sarah Trabelsi",
          time: "Il y a 1 heure",
          read: false,
        },
        {
          id: 3,
          type: "warning",
          category: "course",
          title: "Rappel de cours",
          message: "Rappel: Cours de JavaScript prévu demain à 10h00",
          time: "Il y a 2 heures",
          read: false,
        },
        {
          id: 4,
          type: "info",
          category: "course",
          title: "Cours publié",
          message: "Le cours 'Node.js Avancé' a été publié avec succès",
          time: "Il y a 1 jour",
          read: true,
        },
      ];
    } else {
      return [
        {
          id: 1,
          type: "info",
          category: "course",
          title: "Nouveau contenu disponible",
          message: "Un nouveau module a été ajouté au cours 'React Avancé'",
          time: "Il y a 10 minutes",
          read: false,
        },
        {
          id: 2,
          type: "warning",
          category: "assignment",
          title: "Devoir à rendre",
          message: "Le devoir 'Projet JavaScript' doit être rendu dans 2 jours",
          time: "Il y a 30 minutes",
          read: false,
        },
        {
          id: 3,
          type: "success",
          category: "quiz",
          title: "Résultat de quiz",
          message: "Vous avez obtenu 90% au quiz 'HTML & CSS Basics'",
          time: "Il y a 2 heures",
          read: false,
        },
        {
          id: 4,
          type: "info",
          category: "message",
          title: "Message de l'enseignant",
          message: "Prof. Mohamed vous a envoyé un message",
          time: "Il y a 5 heures",
          read: true,
        },
        {
          id: 5,
          type: "info",
          category: "calendar",
          title: "Examen programmé",
          message: "Examen final de JavaScript le 15 janvier à 09h00",
          time: "Il y a 1 jour",
          read: true,
        },
      ];
    }
  }

  getUserRole() {
    try {
      const user = JSON.parse(localStorage.getItem("user") || "{}");
      return user.role || "etudiant";
    } catch {
      return "etudiant";
    }
  }
}

// Instance singleton
export const notificationService = new NotificationService();
export default notificationService;
