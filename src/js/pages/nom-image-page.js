/*
 * Page "Nom d'image" : relie la saisie à la logique de js/outils/nom-image.js
 */
(function () {
  'use strict';

  const saisie = document.getElementById('saisie');
  const zoneResultat = document.getElementById('resultat');

  const PARTIES = [
    { cle: 'registre', libelle: 'Registre', classe: 'partie-registre', explication: 'Serveur qui stocke l\'image. docker.io correspond à Docker Hub.' },
    { cle: 'espaceDeNoms', libelle: 'Espace de noms', classe: 'partie-espace', explication: 'Propriétaire de l\'image (utilisateur ou organisation). library regroupe les images officielles de Docker Hub.' },
    { cle: 'depot', libelle: 'Dépôt', classe: 'partie-depot', explication: 'Nom du logiciel ou de l\'application.' },
    { cle: 'etiquette', libelle: 'Étiquette', classe: 'partie-etiquette', explication: 'Version de l\'image. Une même image peut avoir plusieurs étiquettes.' },
    { cle: 'empreinte', libelle: 'Empreinte', classe: 'partie-empreinte', explication: 'Identifiant unique du contenu exact de l\'image (sha256).' }
  ];

  function element(balise, classe, texte) {
    const noeud = document.createElement(balise);
    if (classe) noeud.className = classe;
    if (texte !== undefined) noeud.textContent = texte;
    return noeud;
  }

  function afficher() {
    const resultat = window.NomImage.analyserNomImage(saisie.value);
    zoneResultat.replaceChildren();

    if (!resultat.valide) {
      resultat.erreurs.forEach(function (erreur) {
        zoneResultat.appendChild(element('div', 'message erreur', erreur));
      });
      return;
    }

    // Bandeau coloré : le nom complet découpé en parties
    const bandeau = element('div', 'decomposition');
    const separateurs = { espaceDeNoms: '/', depot: '/', etiquette: ':', empreinte: '@' };
    PARTIES.forEach(function (partie) {
      const valeur = resultat[partie.cle];
      if (valeur === null) return;
      if (bandeau.childNodes.length > 0) {
        bandeau.appendChild(element('span', 'partie-separateur', separateurs[partie.cle]));
      }
      const morceau = element('span', partie.classe, valeur);
      morceau.title = partie.libelle;
      if (resultat.implicites.includes(partie.cle)) morceau.classList.add('implicite');
      bandeau.appendChild(morceau);
    });
    zoneResultat.appendChild(bandeau);

    // Tableau détaillé
    const tableau = element('table');
    const entete = element('tr');
    ['Partie', 'Valeur', 'Origine', 'Rôle'].forEach(function (titre) { entete.appendChild(element('th', null, titre)); });
    tableau.appendChild(entete);

    PARTIES.forEach(function (partie) {
      const valeur = resultat[partie.cle];
      if (valeur === null) return;
      const ligne = element('tr');
      ligne.appendChild(element('td', null, partie.libelle));
      ligne.appendChild(element('td', 'valeur', valeur));
      const origine = element('td');
      origine.appendChild(resultat.implicites.includes(partie.cle)
        ? element('span', 'badge implicite-badge', 'ajouté par Docker')
        : element('span', 'badge', 'saisi'));
      ligne.appendChild(origine);
      ligne.appendChild(element('td', null, partie.explication));
      tableau.appendChild(ligne);
    });
    zoneResultat.appendChild(tableau);

    const complet = element('p');
    complet.appendChild(document.createTextNode('Nom complet : '));
    complet.appendChild(element('code', null, resultat.nomComplet));
    zoneResultat.appendChild(complet);

    resultat.remarques.forEach(function (remarque) {
      zoneResultat.appendChild(element('div', 'message conseil', remarque));
    });
  }

  document.getElementById('exemples').addEventListener('click', function (evenement) {
    if (evenement.target.tagName !== 'BUTTON') return;
    saisie.value = evenement.target.textContent;
    afficher();
  });

  saisie.addEventListener('input', afficher);
  afficher();
})();
