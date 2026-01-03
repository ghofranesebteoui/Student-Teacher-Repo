# Correction : Photo de profil dans toutes les pages

## 🎯 Problème

La photo de profil s'affiche uniquement dans les dashboards mais pas dans les autres pages (cours, quiz, messagerie, etc.).

## 🔍 Cause

Les autres pages chargent uniquement les données du `localStorage` qui ne contient pas le champ `profile_image`. Seuls les dashboards font un appel API pour récupérer le profil complet.

## ✅ Solution

Création d'un **hook personnalisé** `useUserProfile` qui :

1. Charge les données depuis `localStorage` (rapide)
2. Fait un appel API pour récupérer `profile_image`
3. Peut être réutilisé dans toutes les pages

## 📁 Fichier créé

`Frontend/src/hooks/useUserProfile.js`

## 💻 Comment l'utiliser

### Dans n'importe quelle page

```jsx
import useUserProfile from "../../hooks/useUserProfile";

export default function MaPage() {
  const { user, loading } = useUserProfile();

  // Utiliser user.profile_image dans le composant
  return (
    <UserAvatar
      firstName={user?.first_name}
      lastName={user?.last_name}
      profileImage={user?.profile_image}
      size={40}
    />
  );
}
```

## 📋 Pages à mettre à jour

### Étudiant

- ✅ StudentDashboard (déjà fait)
- ✅ StudentProfile (déjà fait)
- ⚠️ StudentCourses
- ⚠️ StudentQuiz
- ⚠️ StudentTodos
- ⚠️ StudentMessaging
- ⚠️ StudentAskQuestion
- ⚠️ CourseDetail

### Enseignant

- ✅ TeacherDashboard (déjà fait)
- ✅ TeacherProfile (déjà fait)
- ⚠️ TeacherCourses
- ⚠️ TeacherAssignments
- ⚠️ TeacherMessaging
- ⚠️ TeacherStatistics
- ⚠️ TeacherResources
- ⚠️ CreateQuiz
- ⚠️ QuizResults

## 🔧 Exemple de migration

### Avant

```jsx
const [user, setUser] = useState(null);

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  if (storedUser) {
    setUser(JSON.parse(storedUser));
  }
}, []);
```

### Après

```jsx
import useUserProfile from "../../hooks/useUserProfile";

const { user, loading } = useUserProfile();
```

## ⚡ Avantages

1. **Code réutilisable** : Un seul hook pour toutes les pages
2. **Cohérence** : Même logique de chargement partout
3. **Performance** : Charge localStorage d'abord, puis API
4. **Maintenance** : Un seul endroit à modifier si besoin

## 🎯 Résultat

Après migration, la photo de profil s'affichera dans :

- ✅ Tous les headers
- ✅ Tous les dropdowns
- ✅ Toutes les pages de l'application

## 📝 Note

Le hook charge automatiquement :

- `first_name`
- `last_name`
- `email`
- `profile_image`
- Tous les autres champs du profil

## 🚀 Prochaines étapes

1. Remplacer le code de chargement utilisateur dans chaque page
2. Importer et utiliser `useUserProfile`
3. Tester que la photo s'affiche partout
4. Supprimer le code dupliqué
