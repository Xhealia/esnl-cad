# Image de l'application "ESNL-CAD" (Container Administration & Deployment)
#
# L'application est un site statique (HTML, CSS, JavaScript) servi par Nginx.
# On utilise la variante "unprivileged" de l'image Nginx officielle :
# elle fonctionne sans droits d'administrateur et écoute sur le port 8080.

FROM nginxinc/nginx-unprivileged:1.30-alpine

# Copie uniquement le dossier src (les tests et la documentation ne vont pas en production)
COPY src/ /usr/share/nginx/html/

# Utilisateur sans privilèges prévu par l'image de base (identifiant 101)
USER 101

EXPOSE 8080

# Docker vérifie toutes les 30 secondes que la page d'accueil répond
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
