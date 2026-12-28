# MINI EMPEREUR — Plan de validation Android et réseau

Ce document distingue les vérifications automatisées des essais qui nécessitent de vrais téléphones.

## État technique actuel

- Le projet Godot est dans `mini-empereur/`; le site à la racine du dépôt reste séparé.
- Le mode solo et le parcours de collecte d'énergie fonctionnent sans serveur réseau.
- Le mode local utilise ENet en UDP (port de jeu 7777) et une découverte LAN par broadcast UDP (port 7778).
- L'hôte calcule les déplacements des appareils distants et diffuse leur position.
- Les entrées horizontales reçues par l'hôte sont limitées à [-1, 1].
- Le bouton de multijoueur mondial reste volontairement désactivé : aucun service public de matchmaking/serveurs régionaux n'est déployé.

## Essais à effectuer sur appareils réels

### A. Solo hors ligne
1. Installer l'APK de test.
2. Activer le mode avion.
3. Ouvrir le jeu et choisir « Solo hors ligne ».
4. Vérifier déplacement, saut, jetpack, changement de personnage et capacités.
5. Collecter les cinq orbes, vérifier le score et le message de fin.
6. Appuyer sur « Recommencer » et vérifier le retour à l'état initial.
7. Refaire le test après fermeture complète et redémarrage de l'application.

Résultat attendu : aucun accès Internet requis et aucune erreur réseau bloquante.

### B. Multijoueur local sans Internet
1. Utiliser deux téléphones Android proches.
2. Sur le téléphone A, activer un point d'accès Wi-Fi.
3. Connecter le téléphone B au point d'accès A. Ne pas activer les données mobiles.
4. Sur A, choisir « Créer une partie locale ».
5. Sur B, choisir « Rechercher des joueurs à proximité ».
6. Si la découverte par broadcast est bloquée par Android ou le point d'accès, saisir l'adresse IP locale de A manuellement.
7. Déplacer les deux joueurs et vérifier que chaque appareil voit l'autre.
8. Quitter puis reconnecter pour vérifier le nettoyage des connexions.
9. Refaire avec trois appareils, puis augmenter progressivement le nombre de participants.

Résultat attendu : les appareils communiquent sur le réseau local sans Internet. La découverte automatique peut dépendre du modèle Android et du point d'accès ; l'adresse IP manuelle est le repli prévu.

### C. Progression de charge
Tester dans cet ordre : 2, 4, 8, 12, 16 puis 20 joueurs. Noter pour chaque palier :
- réussite de connexion ;
- fluidité visuelle ;
- délai entre déplacement et affichage distant ;
- déconnexions ;
- consommation mémoire et température.

Ne pas annoncer la prise en charge stable de 20 joueurs avant ces essais.

## Limites connues à corriger avant une bêta

- Les joueurs distants utilisent encore une simulation simplifiée : les collisions avec toutes les plateformes et la synchronisation complète du jetpack ne sont pas encore implémentées.
- La découverte UDP peut être filtrée par certains hotspots Android.
- La reconnexion automatique et la reprise de session ne sont pas encore disponibles.
- Le multijoueur mondial nécessite des serveurs dédiés publics, une API de matchmaking, une sélection de région selon la latence et des tests depuis plusieurs pays.
- Une compilation Android réussie confirme l'export de l'APK, pas le fonctionnement réel sur les téléphones.

## Protection des joueurs

- Préférer les salons privés et les invitations entre personnes connues.
- Ne pas intégrer de chat vocal ouvert ni demander d'adresse personnelle ou de coordonnées précises.
- Prévoir blocage, signalement et paramètres de confidentialité avant toute ouverture publique.
