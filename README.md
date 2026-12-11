# ESNL-CAD
ESNL-CAD (Container Administration & Deployment) est une application web qui aide à écrire, comprendre et vérifier des commandes et des fichiers Docker.

Application web pédagogique qui aide à écrire, comprendre et vérifier des commandes et des fichiers Docker. Elle ne lance rien sur la machine de l'utilisateur : elle produit un texte (une commande, un diagnostic) que l'on copie ensuite pour l'utiliser avec Docker sur son poste.

L'application contient trois outils.

| Outil                               | Page              | Rôle                                                                                                                                              |
| ----------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Générateur de commande `docker run` | `docker-run.html` | Construit la commande en direct à partir des options choisies (image, ports, volumes, variables, redémarrage, réseau) et explique chaque élément. |
| Décodeur de nom d'image             | `nom-image.html`  | Décompose un nom d'image en registre, espace de noms, dépôt, étiquette et empreinte, en montrant les valeurs que Docker ajoute implicitement.     |
| Vérificateur de Dockerfile          | `dockerfile.html` | Signale les erreurs et les mauvaises pratiques courantes d'un Dockerfile, ligne par ligne.                                                        |

Les couleurs du bandeau et du pied de page (bleu `#254061`, orange `#eb6a07`) reprennent celles des modèles de présentation de l'ESNL. Elles sont définies au début de `src/css/style.css`.

C'est un site statique : du HTML, du CSS et du JavaScript, sans framework ni étape de compilation. En production, il est servi par un serveur Nginx dans un conteneur.

---
# Prérequis
---

| Outil                                                                      | Version                                            | Utilité                                                                                                           |
| -------------------------------------------------------------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Docker (Docker Desktop sous Windows 11, ou Docker Engine sous WSL2/Ubuntu) | avec Docker Compose v2 (commande `docker compose`) | Construire l'image et lancer l'application.                                                                       |
| Node.js                                                                    | 22.13 ou plus récente (24 recommandée)             | Lancer les tests automatisés. Facultatif : les tests peuvent aussi être lancés dans un conteneur (voir plus bas). |
| Un navigateur web                                                          | version récente                                    | Utiliser l'application.                                                                                           |

---
# Structure du projet
---

```text
esnl-cad/
├── .github/
│   └── workflows/
│       └── ci-cd.yml              pipeline GitHub Actions
├── src/                           code de l'application
│   ├── index.html                 page d'accueil
│   ├── docker-run.html            page du générateur docker run
│   ├── nom-image.html             page du décodeur de nom d'image
│   ├── dockerfile.html            page du vérificateur de Dockerfile
│   ├── favicon.svg                icône de l'onglet
│   ├── img/
│   │   ├── logo-esnl.png          logo de l'école
│   │   └── logo-trentindev.png    logo trentinDev
│   ├── css/
│   │   └── style.css              mise en page commune
│   └── js/
│       ├── outils/                logique testée automatiquement
│       │   ├── docker-run.js
│       │   ├── nom-image.js
│       │   └── dockerfile.js
│       └── pages/                  lien entre la logique et le HTML
│           ├── docker-run-page.js
│           ├── nom-image-page.js
│           └── dockerfile-page.js
├── tests/                         tests automatisés
│   ├── docker-run.test.js
│   ├── nom-image.test.js
│   └── dockerfile.test.js
├── Dockerfile                      recette de l'image Docker
├── compose.yaml                    lancement avec Docker Compose
├── deploy.sh                       script de déploiement d'une image publiée
├── .dockerignore                   fichiers exclus de la construction Docker
├── .env.example                    modèle des variables utilisées par Compose
├── .gitignore                      fichiers exclus du dépôt Git
├── eslint.config.js                configuration du lint
├── package.json                    nom, scripts et dépendances du projet
├── package-lock.json               versions exactes des dépendances
└── README.md                       documentation du projet
```

La séparation entre `js/outils/` et `js/pages/` est volontaire. Les fichiers de `js/outils/` ne contiennent que des calculs : ils reçoivent des données et renvoient un résultat, sans toucher à la page. C'est ce qui permet de les tester automatiquement, sans navigateur.

---
# Lancer l'application
---

## Avec Docker (méthode de production)

Se placer dans le dossier du projet, puis créer le fichier `.env` à partir du modèle fourni :

```bash
cp .env.example .env
```

Vérifier les variables de configuration :

```bash
cat .env
```

Les principales variables sont les suivantes :

| Variable         | Rôle                              | Valeur habituelle          |
| ---------------- | --------------------------------- | -------------------------- |
| `ESNL_CAD_PORT`  | port publié sur la machine        | `8080`                     |
| `ESNL_CAD_IMAGE` | image Docker utilisée par Compose | image locale ou image GHCR |
| `ESNL_CAD_TAG`   | étiquette de l'image              | `latest` ou `sha-...`      |


▶️ Se placer dans le dossier du projet, puis construire l'image et démarrer le conteneur :

```bash
docker compose up -d --build
```

▶️ Vérifier l'état du conteneur :

```bash
docker compose ps
```

La colonne `STATUS` doit afficher `healthy` au bout de quelques secondes : cela signifie que le contrôle de santé défini dans le `Dockerfile` a vérifié que la page répond.

▶️ Ouvrir http://localhost:8080 dans un navigateur.

▶️ Arrêter et supprimer le conteneur :

```bash
docker compose down
```

## Sans Docker (pour un essai rapide)

▶️ Ouvrir le fichier `src/index.html` directement dans un navigateur, par un double-clic.

Toutes les fonctions sont disponibles, mais le bouton de copie utilise une méthode de repli, car les navigateurs limitent l'accès au presse-papiers pour les pages ouvertes depuis un fichier.

---
# Lancer les tests
---

Les tests vérifient la logique des trois outils (35 tests au total). Ils doivent tous réussir avant toute mise en production.

▶️ Avec Node.js installé sur la machine :

Lancer le lint :

```bash
npm run lint
```
Lancer les tests : 
```bash
npm test
```

▶️ Sans Node.js, dans un conteneur temporaire :

```bash
docker run --rm -v "$PWD":/app -w /app node:24-alpine npm test
```

Le résumé final contient notamment les lignes suivantes. Les tests ont réussi quand la ligne `fail` vaut 0 :

```
ℹ tests 35
ℹ pass 35
ℹ fail 0
```

Le fichier `tests/dockerfile.test.js` contient un test particulier : il applique le vérificateur au `Dockerfile` du projet lui-même. Si une modification du `Dockerfile` introduit une mauvaise pratique, ce test échoue.


Tous les tests sont aussi exécutés à la construction de l'image
---
# Image de production
---

Le `Dockerfile` est un Dockerfile multistage composé de deux étapes :

1. une étape de test basée sur `node:24-alpine` ;
2. une étape finale basée sur `nginxinc/nginx-unprivileged:1.30-alpine`.

La première étape installe les dépendances, exécute le lint et lance les tests. La seconde étape contient uniquement les fichiers nécessaires au fonctionnement du site.

Les tests, les dépendances Node.js et les fichiers de développement ne sont donc pas inclus dans l'image finale.

| Élément           | Valeur                                    | Raison                                                               |
| ----------------- | ----------------------------------------- | -------------------------------------------------------------------- |
| Image de test     | `node:24-alpine`                          | Installer les dépendances et exécuter les vérifications.             |
| Image finale      | `nginxinc/nginx-unprivileged:1.30-alpine` | Servir le site avec une image Nginx légère et non privilégiée.       |
| Contenu copié     | `src/` uniquement                         | Les tests et la documentation ne sont pas nécessaires en production. |
| Utilisateur       | `101` (`nginx`)                           | Le conteneur ne fonctionne pas avec les droits `root`.               |
| Port écouté       | `8080`                                    | Port configuré par l'image Nginx non privilégiée.                    |
| Contrôle de santé | `http://127.0.0.1:8080/`                  | Vérifier que Nginx répond réellement.                                |

Le fichier `.dockerignore` exclut les fichiers inutiles à la construction de l'image, notamment `node_modules`, les tests, `.git`, les fichiers Markdown et `.env`.


▶️ Construire l'image seule, sans la lancer   :

```bash
docker build -t esnl-cad:1.0.0 .
```

Cette commande exécute l'étape de test du Dockerfile. Elle échoue si le lint ou l'un des tests échoue.

▶️ Lancer l'image sans Docker Compose :

```bash
docker run -d --name esnl-cad -p 8080:8080 esnl-cad:1.0.0
```

---
# Pipeline CI/CD
---

Le pipeline est décrit dans `.github/workflows/ci-cd.yml` et s'exécute avec GitHub Actions.
## Déclenchement
| Événement                | Jobs exécutés                                      |
| ------------------------ | -------------------------------------------------- |
| Push sur `main`          | Intégration, Image (avec publication), Déploiement |
| Pull request vers `main` | Intégration, Image (sans publication)              |
## Jobs
## Image publiée
| Job                                                                                       | Étapes                                                                             | Condition |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | --------- |
| Intégration                                                                               | installation des dépendances (`npm ci`), lint (`npm run lint`), tests (`npm        |
| test`)                                                                                    | toujours                                                                           |
| Image                                                                                     | construction de l'image multistage, analyse des vulnérabilités avec Trivy (rapport |
| non bloquant sur les niveaux CRITICAL et HIGH), publication sur GitHub Container Registry |
| après la réussite d'Intégration ; publication sur push uniquement                         |
| Déploiement                                                                               | exécution de `deploy.sh` : téléchargement de l'image, lancement du                 |
| conteneur, attente de l'état `healthy`, vérification de la page d'accueil                 | après la                                                                           |
| réussite d'Image, sur push uniquement                                                     |
Chaque job ne démarre que si le précédent a réussi : une erreur de lint, un test en échec ou 
une image qui ne se construit pas empêchent la publication et le déploiement.
L'image est publiée sous le nom `ghcr.io/xhealia/esnl-cad`, avec l'étiquette `sha-12471c1` suivie 
des 7 premiers caractères du commit qui l'a produite. Les versions publiées sont visibles 
dans la rubrique « Packages » du dépôt.

## Secrets nécessaires
| Secret                                | Contenu                                                               | Utilisé par |
| ------------------------------------- | --------------------------------------------------------------------- | ----------- |
| `GHCR_TOKEN`                          | jeton personnel GitHub (classic) avec la seule portée `read:packages` |
| `deploy.sh`, pour télécharger l'image |
Le job Image publie avec le jeton automatique `GITHUB_TOKEN`, qui ne demande aucune 
configuration.

## Déployer à la main
▶
Depuis le dossier du projet, avec Docker et le jeton :
```bash
export GHCR_USER=xhealia
read -rs GHCR_TOKEN
export GHCR_TOKEN
bash deploy.sh ghcr.io/xhealia/esnl-cad sha-12471c1
```
Le script s'arrête avec un code d'erreur si le conteneur n'atteint pas l'état `healthy` ou 
si la page d'accueil ne répond pas.

---
# Ajouter un outil
---

Chaque outil suit la même organisation en quatre fichiers. Pour ajouter un outil nommé par exemple `mon-outil` :

| Fichier                          | Rôle                                                                                                    |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `src/js/outils/mon-outil.js`     | La logique, sur le modèle de `nom-image.js` : une fonction qui reçoit la saisie et renvoie un résultat. |
| `tests/mon-outil.test.js`        | Les tests de cette logique, sur le modèle de `nom-image.test.js`.                                       |
| `src/mon-outil.html`             | La page, sur le modèle de `nom-image.html`, qui charge les deux scripts ci-dessous.                     |
| `src/js/pages/mon-outil-page.js` | La lecture des champs de la page et l'affichage du résultat.                                            |

Il faut ensuite ajouter le lien vers la nouvelle page dans le menu de chaque fichier HTML, et une carte sur la page d'accueil `src/index.html`.
