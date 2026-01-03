# 🔍 Débogage des statistiques de quiz

## Problème

Le quiz complété ne s'affiche pas dans le dashboard (affiche 0 au lieu de 1).

## Solution appliquée

J'ai ajouté des logs de débogage et élargi les critères pour détecter un quiz complété.

### Critères de détection d'un quiz complété

Le code vérifie maintenant plusieurs champs possibles :

- `q.submission_id` - ID de soumission
- `q.completed` - Booléen completed
- `q.status === 'completed'` - Statut completed
- `q.is_completed` - Variante du booléen
- `q.submitted` - Booléen submitted

## 🧪 Instructions de test

1. **Ouvrez la console du navigateur** (F12)
2. **Allez sur le dashboard étudiant** (`/etudiant`)
3. **Regardez les logs dans la console** :
   - `Quiz chargés:` - Affiche tous les quiz retournés par l'API
   - `Stats calculées:` - Affiche les stats calculées

## 📊 Que vérifier dans les logs

### Log "Quiz chargés:"

Vérifiez la structure des quiz retournés :

```javascript
[
  {
    id: 1,
    title: "Quiz JavaScript",
    submission_id: 123, // ← Ce champ indique que le quiz est complété
    score: 85,
    // ... autres champs
  },
];
```

### Questions à se poser :

1. **Le quiz apparaît-il dans la liste ?**

   - Si NON → L'API ne retourne pas le quiz
   - Si OUI → Passez à la question 2

2. **Quel champ indique que le quiz est complété ?**

   - Cherchez : `submission_id`, `completed`, `status`, `is_completed`, `submitted`
   - Notez le nom exact du champ

3. **Le champ a-t-il une valeur ?**
   - `submission_id: 123` ✅
   - `completed: true` ✅
   - `submission_id: null` ❌
   - `completed: false` ❌

## 🔧 Si le problème persiste

### Cas 1 : Le quiz n'apparaît pas dans les logs

→ L'API `/api/student/quizzes` ne retourne pas le quiz
→ Vérifiez le backend

### Cas 2 : Le quiz apparaît mais avec un autre champ

→ Notez le nom du champ (ex: `quiz_completed`, `has_submission`, etc.)
→ Ajoutez ce champ dans le filtre :

```javascript
const completed = quizzes.filter(
  (q) => q.submission_id || q.completed || q.VOTRE_CHAMP_ICI // ← Ajoutez ici
).length;
```

### Cas 3 : Le quiz apparaît mais le champ est null/false

→ Le quiz n'est pas marqué comme complété dans la base de données
→ Vérifiez que la soumission du quiz met à jour le bon champ

## 📝 Informations à fournir

Si le problème persiste, fournissez :

1. Le contenu du log "Quiz chargés:"
2. Le contenu du log "Stats calculées:"
3. La structure exacte d'un quiz complété

## ✅ Prochaines étapes

1. Ouvrez la console (F12)
2. Rafraîchissez le dashboard
3. Regardez les logs
4. Partagez les informations si nécessaire
