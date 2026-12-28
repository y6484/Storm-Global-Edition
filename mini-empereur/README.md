# MINI EMPEREUR — prototype Android

Jeu original 2D en vue de côté, paysage, avec commandes tactiles.

## Déjà présent dans le prototype
- Déplacement gauche/droite, saut et jetpack avec carburant rechargeable.
- Tir tactile.
- Entraînement contre un bot mobile qui poursuit le joueur et riposte.
- Points, vie du joueur et barre de vie du bot.
- Export Android arm64 et permission Internet activée.

## Multijoueur : architecture préparée
Le script `scripts/network_manager.gd` ajoute une couche ENet pour héberger une partie, rejoindre un serveur par adresse IP, transmettre les entrées et diffuser un état de partie. La limite technique configurée est de 20 connexions.

**Important : le jeu en ligne public n'est pas encore opérationnel.** Il faut encore déployer un serveur dédié accessible sur Internet (UDP 7777), y brancher la simulation autoritaire, puis ajouter les salons privés, le matchmaking, la région/ping et le remplissage des places par des bots. Un serveur dédié est indispensable pour que deux joueurs éloignés se retrouvent facilement sans devoir ouvrir leurs ports domestiques.

## Compilation Android
Le workflow GitHub Actions télécharge Godot et les outils Android, puis génère un APK debug dans l'artefact `MINI-EMPEREUR-Android-APK`.
