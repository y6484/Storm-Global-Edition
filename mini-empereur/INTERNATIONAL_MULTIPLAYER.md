# MINI EMPEREUR — modes hors ligne et multijoueur mondial

## Les trois modes obligatoires

### 1. Solo hors ligne
- Fonctionne en mode avion, sans Wi-Fi ni données mobiles.
- Partie locale contre des bots.
- Aucun serveur distant requis pour lancer ou terminer une partie.

### 2. Multijoueur local hors ligne
- Plusieurs téléphones proches jouent ensemble sans accès Internet.
- Méthode principale : un téléphone active son point d'accès mobile (hotspot), les autres téléphones s'y connectent.
- Alternative : tous les téléphones rejoignent le même réseau Wi-Fi local.
- Le téléphone hôte crée la partie ; les autres recherchent les parties locales et rejoignent celle qu'ils choisissent.
- ENet transporte la partie en UDP (port 7777) ; la découverte locale utilise des annonces UDP en diffusion (port 7778).
- Une option de connexion par adresse IP locale est nécessaire si le hotspot ou le routeur bloque la diffusion.
- La découverte automatique doit être testée sur plusieurs versions Android et modèles de téléphones. Le code de découverte vient d'être ajouté ; il n'est pas encore validé sur appareils réels.

**Important :** le hotspot/Wi-Fi local crée un réseau entre les téléphones, mais n'implique pas que les données mobiles soient utilisées. L'accès Internet peut rester désactivé. Le mode local ne doit pas dépendre d'un serveur cloud.

### 3. Multijoueur Internet
- Joueurs du Mali, de France, du Sénégal, d'Allemagne, du Canada et d'autres pays.
- Connexion via Wi-Fi ou données mobiles 4G/5G.
- Serveurs dédiés publics, matchmaking mondial, salons privés et invitations entre pays.
- Sélection automatique de région selon la latence mesurée, avec choix manuel pour rejoindre un ami.
- Reconnexion après une coupure temporaire lorsque cela est possible.

## Modes de partie et capacité
- Chacun pour soi, équipes et capture du drapeau.
- Cible : 20 joueurs au total par partie, hôte compris.
- Bots pour l'entraînement hors ligne ; remplissage de places en ligne seulement si le mode le prévoit.
- Classement mondial et profils en ligne.

## Architecture technique
1. Le mode solo doit exécuter sa simulation entièrement sur l'appareil.
2. Le mode local utilise un hôte ENet sur le réseau local et une découverte UDP broadcast. Prévoir la connexion par IP locale comme secours.
3. Le mode Internet utilise des serveurs dédiés publics dans plusieurs régions.
4. Le matchmaking sélectionne une région sur la base de mesures de latence, pas uniquement de la distance géographique.
5. Les serveurs en ligne doivent être autoritaires et valider les états de partie.
6. Synchronisation optimisée, interpolation, gestion des pertes de paquets et reconnexion.
7. Les salons privés et invitations doivent fonctionner entre pays.

## Confidentialité et sécurité des joueurs
- Salons privés et invitations entre amis.
- Pas de partage de localisation précise ni de coordonnées personnelles.
- Contrôles de blocage, signalement et modération pour les fonctions sociales.
- Pas de chat vocal ouvert par défaut.

## Tests avant annonce de disponibilité
- Solo : lancer et terminer une partie en mode avion.
- Local : tester deux téléphones sur hotspot sans Internet, puis trois appareils et plusieurs modèles Android.
- Vérifier découverte, connexion, déconnexion et reconnexion.
- Tester le secours par adresse IP locale si le broadcast est filtré.
- Internet : tester plusieurs pays et opérateurs mobiles, latence, pertes de paquets et reconnexion.
- Charge : augmenter progressivement 2, 4, 8, 12, 16 puis 20 joueurs.
- Ne pas annoncer une fonction comme opérationnelle avant ses tests réels.

## État actuel
Le prototype possède un bot d'entraînement et un script ENet. Les fonctions de découverte et de connexion LAN viennent d'être ajoutées au script réseau, mais restent à tester sur de vrais téléphones. Un menu de modes est maintenant présent dans le prototype : solo, création LAN, recherche LAN et connexion par IP locale. La couche LAN reste à tester sur de vrais téléphones, et la synchronisation complète des joueurs et de l'état de partie n'est pas encore développée. Le multijoueur Internet mondial n'est pas encore déployé : les serveurs dédiés, le matchmaking, les invitations et les tests multi-régions restent à construire.
