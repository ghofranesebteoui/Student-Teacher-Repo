# Composant UserAvatar avec Détection du Genre

## 🎯 Fonctionnalités principales

- ✅ **Détection automatique du genre** basée sur le prénom
- ✅ **Avatars masculins** pour les garçons (style avataaars)
- ✅ **Avatars féminins** pour les filles (style lorelei)
- ✅ Avatars cohérents : même nom = même avatar
- ✅ Support des images de profil personnalisées
- ✅ Fallback sur initiales en cas d'erreur

## 💻 Utilisation

```jsx
// Détection automatique
<UserAvatar firstName="Fatma" lastName="Trabelsi" size={40} />
// → Avatar féminin

<UserAvatar firstName="Ahmed" lastName="Ben Ali" size={40} />
// → Avatar masculin

// Forcer un genre
<UserAvatar firstName="Alex" lastName="Smith" gender="female" size={40} />
```

## 📖 Documentation complète

- **Détection du genre** : `Frontend/src/utils/GENDER_DETECTION.md`
- **Liste des prénoms** : ~120 prénoms tunisiens/arabes reconnus
- **Styles** : lorelei (féminin), avataaars (masculin), notionists (neutre)
