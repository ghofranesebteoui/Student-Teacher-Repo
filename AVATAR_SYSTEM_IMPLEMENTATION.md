# Système d'Avatar Automatique avec Images de Personnes - Documentation

## 📋 Résumé

Le système génère automatiquement des **avatars de personnes illustrées** pour chaque utilisateur basé sur leur nom. Chaque utilisateur obtient un avatar unique et cohérent (même nom = même avatar).

### ✅ Fonctionnalités

- 🎨 Avatars de personnes illustrées (4 styles disponibles)
- 🔄 Génération automatique et cohérente
- 📸 Support des images de profil personnalisées
- 🎯 Fallback sur initiales en cas d'erreur
- 📱 Responsive et accessible
- ⚡ Format SVG léger et rapide

## 🎨 Styles d'avatars

Le système utilise **DiceBear API** (gratuite) :

| Style          | Description               |
| -------------- | ------------------------- |
| **avataaars**  | Style cartoon coloré      |
| **personas**   | Style moderne minimaliste |
| **lorelei**    | Style élégant             |
| **notionists** | Style professionnel       |

Le style est choisi automatiquement selon le nom de l'utilisateur.

## 🔧 Utilisation

```jsx
import UserAvatar from '../components/UserAvatar';

// Avatar généré automatiquement
<UserAvatar firstName="Ahmed" lastName="Ben Ali" size={40} />

// Avec image personnalisée
<UserAvatar
  firstName="Fatma"
  lastName="Trabelsi"
  profileImage="https://example.com/photo.jpg"
  size={48}
/>

// Forcer les initiales
<UserAvatar
  firstName="Mohamed"
  lastName="Salah"
  useGeneratedAvatar={false}
  size={40}
/>
```

## 📁 Fichiers créés

- `Frontend/src/components/UserAvatar.jsx` - Composant principal
- `Frontend/src/components/UserAvatar.css` - Styles
- `Frontend/src/components/UserAvatar.README.md` - Documentation
- `Frontend/src/components/AvatarDemo.jsx` - Page de démonstration
- `Frontend/src/utils/avatarUtils.js` - Utilitaires

## 📝 Fichiers modifiés

- `Frontend/src/pages/student/StudentDashboard.jsx` - Intégration avatar
- `Frontend/src/pages/student/StudentProfile.jsx` - Intégration avatar
- `Frontend/src/pages/student/StudentProfile.css` - Styles adaptés
- `Frontend/src/pages/dashboard-base.css` - Styles header

## 🎯 Comportement

1. **Avec image personnalisée** → Affiche l'image
2. **Sans image** → Génère un avatar de personne
3. **En cas d'erreur** → Affiche les initiales

Le dropdown se ferme en cliquant ailleurs ou avec Échap.

## 🚀 Prochaines étapes

- Étendre aux enseignants et admins
- Permettre le choix du style d'avatar
- Cache local des avatars
- Upload d'image avec crop

## 📞 Documentation

- `Frontend/src/components/UserAvatar.README.md` - Guide complet
- `Frontend/src/components/AvatarDemo.jsx` - Exemples visuels
- API DiceBear : https://dicebear.com/
