# MINI EMPEREUR — prototype Android

Jeu original 2D en vue de côté, paysage, pensé pour Android.

## Les trois modes de jeu prévus

1. **Solo hors ligne** : jouer sans Wi-Fi ni données mobiles contre des bots. Cette partie doit fonctionner localement sur le téléphone, sans serveur.
2. **Multijoueur local hors ligne** : des téléphones proches se rejoignent sur le même réseau Wi-Fi ou sur le point d'accès mobile (hotspot) d'un téléphone. Internet n'est pas nécessaire. Un téléphone héberge la partie et les autres la découvrent sur le réseau local.
3. **Multijoueur Internet** : jouer avec des amis et des joueurs d'autres pays via des serveurs en ligne.

Le mode local utilise ENet pour la partie (UDP 7777) et une découverte LAN par diffusion UDP (port 7778). Les appareils doivent être sur le même réseau local : par exemple, un téléphone active son point d'accès et les autres s'y connectent. La découverte automatique dépend du routeur/du hotspot et devra être testée sur plusieurs modèles Android. Si la diffusion est bloquée, une saisie d'adresse IP locale sera proposée comme solution de secours.

## État réel du prototype

- Déplacement, saut, jetpack et capacités de mobilité/défense sont présents dans le prototype.
- La progression solo (score, orbes restantes, carburant et personnage choisi) est sauvegardée dans `user://mini_empereur_save.cfg`, avec version de schéma et copie de secours. La sauvegarde est restaurée au lancement et au retour au mode solo. La conservation après mise à jour dépend aussi de la signature Android et du même identifiant d’application.
- Le mode solo hors ligne propose maintenant un parcours de collecte de cinq orbes d'énergie, un compagnon visuel qui suit le joueur et un bouton pour recommencer le parcours. Ce n'est pas encore une IA de bots adverses.
- Le script réseau comprend maintenant des fonctions de création de partie LAN, de recherche de parties à proximité et de connexion à une partie découverte.
- **La découverte LAN vient d'être ajoutée au code, mais elle n'a pas encore été validée sur deux téléphones Android.** Elle ne doit pas être annoncée comme testée.
- Un menu de modes est maintenant intégré : solo hors ligne, création LAN, recherche LAN et connexion par IP locale.
- La recherche LAN affiche les parties découvertes ; la saisie d’IP sert de secours si la diffusion UDP est bloquée.
- Une première synchronisation LAN des déplacements est codée : les clients envoient leurs commandes de mouvement, l'hôte calcule les positions distantes et diffuse l'état des personnages. Les positions reçues sont maintenant lissées côté client pour réduire les saccades visuelles. Cette couche doit encore être validée sur plusieurs téléphones.
- Une course de collecte d'énergie partagée est ajoutée au LAN : l'hôte attribue chaque orbe à un seul joueur et diffuse les orbes restants ainsi que les scores. Le score affiché sur chaque appareil est celui du joueur local. Cette logique doit encore être validée sur deux téléphones.
- **Limite importante :** les interactions complètes de partie, les collisions réseau avancées, la reconnexion et les tests de stabilité restent à finaliser ; une connexion réussie ne signifie pas encore qu'une partie complète est prête.
- Le multijoueur Internet public n'est pas encore opérationnel : serveurs dédiés publics, matchmaking, invitations, choix de région et tests de charge sont encore nécessaires.

## Limite de joueurs

La cible est **20 joueurs au total par partie**, hôte compris. La capacité doit être vérifiée par des tests progressifs sur de vrais appareils et serveurs.

## Prochaines étapes techniques

- Ajouter des bots compagnons/obstacles non agressifs et plusieurs parcours hors ligne.
- Tester le mode hotspot/LAN sur deux à vingt appareils, puis corriger découverte, collisions, interpolation et reconnexion. Vérifier en priorité deux téléphones Android sur un hotspot sans données mobiles.
- Construire le backend Internet mondial : serveurs dédiés régionaux, matchmaking, invitations privées et mesure de latence. Aucun serveur public n'est encore déployé.
- Ajouter des réglages de confidentialité, blocage/signalement et salons privés par défaut avant toute ouverture sociale.

## Compilation Android

Le workflow GitHub Actions télécharge Godot et les outils Android, vérifie l'import et lance un test de démarrage de scène, puis exporte un APK dans l'artefact `MINI-EMPEREUR-Android-APK`. Si les quatre secrets de signature ne sont pas configurés, il produit un APK **debug de test** signé avec une clé temporaire : il ne doit pas servir de base à une installation qui devra recevoir des mises à jour. Pour des mises à jour installées par-dessus l'application, configure d'abord une clé de publication permanente dans les secrets GitHub et conserve une sauvegarde privée de cette clé. Le package Android reste `com.min_empereur.game` et le `versionCode` augmente automatiquement à chaque exécution. Le succès de la compilation ne prouve pas encore le fonctionnement sur de vrais téléphones.

## Signature permanente pour les mises à jour

Le workflow utilise maintenant une clé de publication persistante si les quatre secrets suivants sont configurés dans **Settings → Secrets and variables → Actions** du dépôt GitHub :

- `ANDROID_KEYSTORE_BASE64` : contenu Base64 du fichier keystore.
- `ANDROID_KEYSTORE_PASSWORD` : mot de passe du keystore.
- `ANDROID_KEY_ALIAS` : alias de la clé.
- `ANDROID_KEY_PASSWORD` : mot de passe de la clé.

Sur Android avec Termux et Java installé, une clé peut être créée une seule fois avec :

```sh
keytool -genkeypair -v -keystore mini-empereur-release.jks -alias miniempereur -keyalg RSA -keysize 2048 -validity 10000
base64 mini-empereur-release.jks | tr -d '\\n'
```

Copier la sortie Base64 dans le secret `ANDROID_KEYSTORE_BASE64`, puis saisir les trois autres valeurs dans leurs secrets respectifs. Garder une copie chiffrée du fichier `.jks` et ses mots de passe dans un endroit sûr. Ne jamais les publier dans le dépôt, un ticket ou une conversation. Si cette clé est perdue, les futures mises à jour ne pourront plus remplacer l'application signée avec cette clé.

Sans ces quatre secrets, le workflow produit volontairement un APK debug de test : il ne faut pas le considérer comme une mise à jour compatible avec une version release installée. Le workflow augmente automatiquement le `versionCode` à chaque exécution.

## Vérification de signature — 28 décembre 2026

Les secrets de signature ont été saisis dans GitHub par le propriétaire du dépôt. Une nouvelle compilation est déclenchée par cette mise à jour du dossier du jeu. Il faudra vérifier dans les journaux Actions que le workflow détecte bien les quatre secrets et produit un APK release avant de le distribuer.
