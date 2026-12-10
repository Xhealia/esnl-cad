/*
 * Page "Commande docker run" : relie le formulaire à la logique de js/outils/docker-run.js
 * Toute modification d'un champ régénère la commande.
 */
(function () {
  'use strict';

  const formulaire = document.getElementById('formulaire');
  const zoneCommande = document.getElementById('commande');
  const zoneErreurs = document.getElementById('erreurs');
  const zoneExplications = document.getElementById('explications');
  const boutonCopier = document.getElementById('copier');
  const confirmation = document.getElementById('confirmation');

  // Description des listes dynamiques : deux champs par ligne, séparés par un symbole
  const LISTES = {
    ports: { conteneur: 'liste-ports', champs: ['hote', 'conteneur'], separateur: ':', exemples: ['8080', '80'] },
    volumes: { conteneur: 'liste-volumes', champs: ['source', 'cible'], separateur: ':', exemples: ['donnees', '/data'] },
    variables: { conteneur: 'liste-variables', champs: ['cle', 'valeur'], separateur: '=', exemples: ['TZ', 'Europe/Paris'] }
  };

  function ajouterLigne(nomListe, valeurs) {
    const liste = LISTES[nomListe];
    const ligne = document.createElement('div');
    ligne.className = 'ligne-liste';
    ligne.dataset.liste = nomListe;

    liste.champs.forEach(function (champ, index) {
      const saisie = document.createElement('input');
      saisie.type = 'text';
      saisie.dataset.champ = champ;
      saisie.placeholder = liste.exemples[index];
      saisie.value = valeurs && valeurs[champ] ? valeurs[champ] : '';
      saisie.setAttribute('aria-label', nomListe + ' : ' + champ);
      ligne.appendChild(saisie);
      if (index === 0) {
        const separateur = document.createElement('span');
        separateur.className = 'separateur';
        separateur.textContent = liste.separateur;
        ligne.appendChild(separateur);
      }
    });

    const boutonSupprimer = document.createElement('button');
    boutonSupprimer.type = 'button';
    boutonSupprimer.className = 'supprimer';
    boutonSupprimer.textContent = 'Retirer';
    boutonSupprimer.addEventListener('click', function () {
      ligne.remove();
      mettreAJour();
    });
    ligne.appendChild(boutonSupprimer);

    document.getElementById(liste.conteneur).appendChild(ligne);
  }

  function lireListe(nomListe) {
    const lignes = document.querySelectorAll('.ligne-liste[data-liste="' + nomListe + '"]');
    return Array.from(lignes).map(function (ligne) {
      const valeurs = {};
      ligne.querySelectorAll('input').forEach(function (saisie) {
        valeurs[saisie.dataset.champ] = saisie.value;
      });
      return valeurs;
    });
  }

  function lireFormulaire() {
    return {
      image: document.getElementById('image').value,
      nom: document.getElementById('nom').value,
      detache: document.getElementById('detache').checked,
      supprimerALArret: document.getElementById('supprimer').checked,
      ports: lireListe('ports'),
      volumes: lireListe('volumes'),
      variables: lireListe('variables'),
      redemarrage: document.getElementById('redemarrage').value,
      reseau: document.getElementById('reseau').value
    };
  }

  function mettreAJour() {
    const resultat = window.DockerRun.genererCommande(lireFormulaire());

    zoneErreurs.replaceChildren();
    resultat.erreurs.forEach(function (erreur) {
      const message = document.createElement('div');
      message.className = 'message erreur';
      message.textContent = erreur;
      zoneErreurs.appendChild(message);
    });

    zoneCommande.textContent = resultat.commande || 'Corriger les erreurs pour obtenir la commande.';
    boutonCopier.disabled = resultat.commande === '';

    zoneExplications.replaceChildren();
    resultat.explications.forEach(function (element) {
      const ligne = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = element.fragment;
      ligne.appendChild(code);
      ligne.appendChild(document.createTextNode(' : ' + element.explication));
      zoneExplications.appendChild(ligne);
    });
  }

  function afficherConfirmation() {
    confirmation.hidden = false;
    setTimeout(function () { confirmation.hidden = true; }, 2000);
  }

  boutonCopier.addEventListener('click', function () {
    const texte = zoneCommande.textContent;
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texte).then(afficherConfirmation);
    } else {
      // Solution de repli quand la page est ouverte directement depuis un fichier
      const selection = window.getSelection();
      const plage = document.createRange();
      plage.selectNodeContents(zoneCommande);
      selection.removeAllRanges();
      selection.addRange(plage);
      document.execCommand('copy');
      afficherConfirmation();
    }
  });

  document.querySelectorAll('[data-ajouter]').forEach(function (bouton) {
    bouton.addEventListener('click', function () {
      ajouterLigne(bouton.dataset.ajouter);
      mettreAJour();
    });
  });

  // Toute saisie dans le formulaire met la commande à jour
  formulaire.addEventListener('input', mettreAJour);
  formulaire.addEventListener('change', mettreAJour);

  // Valeurs de départ, pour montrer tout de suite un exemple complet
  ajouterLigne('ports', { hote: '8080', conteneur: '80' });
  mettreAJour();
})();
