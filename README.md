# SnapEat

Application mobile React Native (Expo) pour analyser et suivre ses repas grâce à l'IA.

## Fonctionnement

### 1. Connexion
L'utilisateur se connecte ou crée un compte via Firebase Authentication (email + mot de passe).
Pour les tests l'utilisateur est : test@example.com - password

### 2. Scanner un repas
- Prendre une photo ou en choisir une depuis la galerie
- L'image est envoyée à l'API **LogMeal** qui identifie les aliments
- Les noms sont automatiquement traduits en français
- Les valeurs nutritionnelles sont affichées : calories, protéines, glucides, lipides, fibres, sucres

### 3. Ajouter au calendrier
Après l'analyse, l'utilisateur peut enregistrer le repas avec :
- Un titre et une description
- La date et l'heure
- Les aliments détectés (modifiables) et des aliments ajoutés manuellement

Les repas sont sauvegardés localement via **AsyncStorage** et non Firestore

### 4. Calendrier
Consulte l'historique des repas en vue **Jour**, **Semaine**, **Mois** ou **Année**.  
Chaque repas est cliquable pour voir le détail nutritionnel complet. Il est possible de supprimer un repas depuis cette vue.

## Stack technique

| Technologie | Rôle |
|---|---|
| React Native + Expo | Application mobile iOS / Android |
| Firebase Auth | Authentification des utilisateurs |
| LogMeal API | Reconnaissance des aliments par IA |
| MyMemory API | Traduction des noms d'aliments (EN → FR) |
| AsyncStorage | Stockage local des repas |

## Lancer le projet

Créer un fichier `.env` à la racine avec :

```
EXPO_PUBLIC_LOGMEAL_API_KEY=ta_clé_logmeal
```

Pour créer les credentials :
- Se créer un compte sur https://logmeal.com/fr/
- Une fois créée, dans https://logmeal.com/api/users/ , créer un APIUser (utilisateur)
- Récupérer le Token dans la colonne correspondante et l'ajouter dans le fichier .env

```bash
npm install
npm install expo-image-manipulator
npx expo start
```

