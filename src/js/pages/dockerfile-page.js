/*
 * Page "Vérificateur de Dockerfile" : relie la zone de texte à la logique de js/outils/dockerfile.js
 */
(function () {
  'use strict';

  const zoneTexte = document.getElementById('contenu');
  const zoneResultat = document.getElementById('resultat');

  const EXEMPLE = [
    'FROM python:latest',
    '',
    'RUN apt-get update && apt-get install -y curl',
    '',
    'ADD app/ /app/',
    'WORKDIR /app',
    'RUN pip install -r requirements.txt',
    '',
    'EXPOSE 8000',
    'CMD ["python", "main.py"]'
  ].join('\n');

  const LIBELLES = { erreur: 'Erreur', avertissement: 'Avertissement', conseil: 'Conseil' };
  const PLURIELS = { erreur: 'erreur(s)', avertissement: 'avertissement(s)', conseil: 'conseil(s)' };

  function element(balise, classe, texte) {
    const noeud = document.createElement(balise);
    if (classe) noeud.className = classe;
    if (texte !== undefined) noeud.textContent = texte;
    return noeud;
  }

  function analyser() {
    const resultat = window.VerificateurDockerfile.analyserDockerfile(zoneTexte.value);
    zoneResultat.replaceChildren();

    if (resultat.problemes.length === 0) {
      zoneResultat.appendChild(element('div', 'message succes', 'Aucun problème détecté : ce Dockerfile respecte toutes les règles vérifiées.'));
      return;
    }

    const resume = element('div', 'resume');
    ['erreur', 'avertissement', 'conseil'].forEach(function (niveau) {
      if (resultat.resume[niveau] > 0) {
        resume.appendChild(element('span', 'compteur ' + niveau, resultat.resume[niveau] + ' ' + PLURIELS[niveau]));
      }
    });
    zoneResultat.appendChild(resume);

    resultat.problemes.forEach(function (probleme) {
      const bloc = element('div', 'message ' + probleme.niveau);
      const titre = LIBELLES[probleme.niveau] + ', ligne ' + probleme.ligne + ' (' + probleme.regle + ') : ' +
        window.VerificateurDockerfile.REGLES[probleme.regle];
      bloc.appendChild(element('span', 'entete-message', titre));
      bloc.appendChild(element('p', null, probleme.message));
      zoneResultat.appendChild(bloc);
    });
  }

  document.getElementById('analyser').addEventListener('click', analyser);
  document.getElementById('exemple').addEventListener('click', function () {
    zoneTexte.value = EXEMPLE;
    analyser();
  });
  document.getElementById('effacer').addEventListener('click', function () {
    zoneTexte.value = '';
    zoneResultat.replaceChildren(element('p', 'aide', 'Coller un Dockerfile puis cliquer sur Vérifier.'));
  });
})();
