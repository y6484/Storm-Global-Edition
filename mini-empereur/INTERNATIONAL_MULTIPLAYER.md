# MINI EMPEREUR — spécification du multijoueur international

## Objectif produit
MINI EMPEREUR est un jeu Android multijoueur mondial. Un joueur au Mali doit pouvoir rejoindre la même partie qu'un joueur en France, au Sénégal, en Allemagne, au Canada ou dans tout autre pays pris en charge. La connexion doit fonctionner sur Wi-Fi et données mobiles (4G/5G), sans exiger que les téléphones soient sur le même réseau local.

## Expérience attendue
- Matchmaking mondial : trouver des joueurs d'autres pays, avec préférence pour les parties ayant une latence jouable.
- Choix de région : automatique par défaut, choix manuel disponible pour jouer avec des amis éloignés.
- Salons privés : code/lien d'invitation et possibilité de réunir des amis de différents pays.
- Modes : chacun pour soi, équipes et capture du drapeau.
- Parties jusqu'à 20 joueurs, validées progressivement par tests de charge.
- Bots IA : entraînement hors ligne et remplissage facultatif de places libres en ligne.
- Classement mondial et profils, avec statistiques de parties.
- Reconnexion après une coupure réseau brève lorsque l'état de la partie le permet.

## Architecture réseau requise
1. Des serveurs de jeu dédiés, accessibles publiquement sur Internet, hébergés dans plusieurs régions.
2. Un service de matchmaking mondial qui mesure/estime la latence et place ensemble les joueurs compatibles.
3. Un service de salons/invitations pour réunir des amis malgré la distance.
4. Simulation autoritaire côté serveur : le serveur valide les mouvements, tirs, dégâts et résultats afin de limiter la triche.
5. Synchronisation réseau optimisée : interpolation, prédiction contrôlée, envoi compact des états et gestion des pertes de paquets.
6. Sélection automatique du serveur le plus adapté. Pour les amis sur des continents différents, autoriser une région commune si le ping reste acceptable.

## Déploiement régional
Prévoir des régions en Afrique, Europe, Amériques et Asie-Pacifique, selon la disponibilité réelle des fournisseurs et la qualité des routes réseau. La proximité géographique ne garantit pas toujours le meilleur ping : le choix doit se baser sur les mesures de latence.

## Tests obligatoires avant lancement public
- Vérifier les connexions depuis plusieurs pays et opérateurs mobiles.
- Tester les pings, pertes de paquets, reconnexions et stabilité.
- Augmenter progressivement la charge : 2, 4, 8, 12, 16 puis 20 joueurs par partie.
- Vérifier qu'un joueur mobile peut rejoindre une partie hébergée dans une autre région.
- Tester les salons privés transfrontaliers et le matchmaking mondial.

## État actuel — honnêteté du prototype
Le projet contient un prototype Android local avec un bot d'entraînement et un script Godot ENet de base pour hôte/client. Cela ne constitue PAS encore un service multijoueur international prêt à jouer : il manque les serveurs dédiés publics, le matchmaking mondial, le service de salons, la simulation autoritaire complète, les tests multi-régions et les tests de charge à 20 joueurs. Ne pas annoncer le multijoueur mondial comme disponible avant ces étapes.
