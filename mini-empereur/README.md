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

Le workflow GitHub Actions télécharge Godot et les outils Android, puis tente de produire un APK debug dans l'artefact `MINI-EMPEREUR-Android-APK`. Un APK n'est disponible qu'après une exécution réussie du workflow. **Attention :** le workflow actuel génère encore une clé debug temporaire à chaque compilation. Les APK obtenus ne garantissent donc pas une mise à jour par-dessus une installation précédente. Avant toute distribution, il faut configurer une clé de signature permanente dans les secrets GitHub et la sauvegarder en lieu sûr. Le package Android reste `com.min_empereur.game` ; le `versionCode` devra augmenter à chaque publication.
