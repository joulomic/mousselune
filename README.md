# Mousselune

Petit jeu 3D cosy dans le navigateur. Tu te balades dans une forêt, tu ramasses des matériaux, tu fabriques des objets, tu t’occupes des animaux, et tu retrouves ton monde plus tard.

## Lancer en local

```bash
npm install
npm run dev
```

Ouvre l’URL affichée. Tu écris ton pseudo une seule fois. Sur l’écran d’accueil, tu peux changer ta coiffure et tes vêtements.

## Contrôles

- Flèches : marcher
- Souris : regarder partout, même le ciel. En revenant dans le jeu, la visée se remet toute seule.
- I : se rapprocher. Si tu restes appuyé, tu passes en première personne.
- O : s’éloigner, ou revenir derrière le personnage.
- E : ramasser, cueillir une fleur, nourrir, pêcher, poser
- C : fabriquer
- 1 à 9 : choisir un objet fabriqué
- R : tourner un objet
- Espace : sauter par-dessus les petits objets
- Maj : courir

## Étapes

1. **Maintenant** : solo, sauvegarde dans le navigateur, animaux et deux habitants de la forêt.
2. **Ensuite** : relais WebSocket léger dans `src/network/` (salles à 4 lettres, 2 à 8 joueurs, pseudo seulement, pas de chat libre, pas de WebRTC).

## Déploiement

Le projet est prêt pour GitHub puis Vercel. La config `vercel.json` renvoie toutes les routes vers le jeu.
