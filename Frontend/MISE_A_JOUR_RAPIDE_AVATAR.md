# 🚀 Mise à jour rapide : Avatar dans toutes les pages

## 📋 Pages à mettre à jour (23 pages)

### Étudiant (11 pages)

- StudentCourses
- StudentQuizzes
- StudentTodos
- StudentMessaging
- StudentAskQuestion
- StudentDownloads
- StudentCourseDetail
- TakeQuiz
- CourseDetail (shared)
- CoursesList (shared)

### Enseignant (11 pages)

- TeacherAssignments
- TeacherMessaging
- TeacherStatistics
- TeacherResources
- TeacherTodos
- TeacherStudents
- TeacherNotifications
- TeacherPlanning
- CreateQuiz
- QuizResults

### Admin (1 page)

- AdminDashboard

## ✅ Changements à faire dans CHAQUE page

### 1. Ajouter l'import du hook et du composant

**Ajouter en haut du fichier** :

```jsx
import useUserProfile from "../../hooks/useUserProfile";
import UserAvatar from "../../components/UserAvatar";
```

### 2. Remplacer le chargement utilisateur

**Supprimer** :

```jsx
const [user, setUser] = useState(null);

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    try {
      setUser(JSON.parse(storedUser));
    } catch (error) {
      console.error("Erreur parsing utilisateur:", error);
    }
  }
}, []);
```

**Remplacer par** :

```jsx
const { user, loading: userLoading } = useUserProfile();
```

### 3. Remplacer l'avatar dans le header

**Supprimer** :

```jsx
<div className="header-user-avatar" onClick={toggleProfileMenu}>
  <HiUser className="avatar-icon" />
  <span className="avatar-initials">{getInitials()}</span>
</div>
```

**Remplacer par** :

```jsx
<UserAvatar
  firstName={user?.first_name}
  lastName={user?.last_name}
  profileImage={user?.profile_image}
  size={40}
  className="header-user-avatar"
  onClick={toggleProfileMenu}
/>
```

### 4. Remplacer l'avatar dans le dropdown

**Supprimer** :

```jsx
<div className="profile-dropdown-avatar">{getInitials()}</div>
```

**Remplacer par** :

```jsx
<UserAvatar
  firstName={user?.first_name}
  lastName={user?.last_name}
  profileImage={user?.profile_image}
  size={48}
  className="profile-dropdown-avatar"
/>
```

### 5. Supprimer la fonction getInitials (si elle n'est plus utilisée)

**Supprimer** :

```jsx
const getInitials = () => {
  if (!user) return "ET";
  return `${(user.first_name || "").charAt(0)}${(user.last_name || "").charAt(
    0
  )}`.toUpperCase();
};
```

## ⚡ Résumé des changements

| Étape | Action                                            |
| ----- | ------------------------------------------------- |
| 1     | Ajouter imports (useUserProfile + UserAvatar)     |
| 2     | Remplacer useState + useEffect par useUserProfile |
| 3     | Remplacer avatar header par UserAvatar            |
| 4     | Remplacer avatar dropdown par UserAvatar          |
| 5     | Supprimer getInitials si inutilisée               |

## 🎯 Résultat

Après ces changements :

- ✅ Photo de profil s'affiche si elle existe
- ✅ Initiales colorées s'affichent sinon
- ✅ Cohérent avec le dashboard
- ✅ Code plus propre et réutilisable

## 💡 Astuce

Vous pouvez faire un "Rechercher et Remplacer" dans VS Code :

1. Ouvrir "Rechercher dans les fichiers" (Ctrl+Shift+F)
2. Chercher : `<div className="header-user-avatar"`
3. Voir toutes les occurrences
4. Remplacer une par une en suivant le pattern ci-dessus

## ⏱️ Temps estimé

- Par page : 2-3 minutes
- Total : 45-60 minutes pour les 23 pages

Voulez-vous que je mette à jour automatiquement toutes ces pages ?
