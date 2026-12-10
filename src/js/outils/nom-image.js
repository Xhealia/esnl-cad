/*
 * Outil 2 : décodeur de nom d'image
 *
 * Ce fichier ne contient que la logique (aucun affichage).
 * Il est utilisé par la page nom-image.html et par les tests automatisés.
 *
 * Un nom d'image complet a la forme :
 *   registre/espace-de-noms/depot:etiquette@empreinte
 *   exemple : ghcr.io/mon-equipe/api:1.2
 *
 * Quand une partie est absente, Docker utilise une valeur par défaut :
 *   registre        -> docker.io (Docker Hub)
 *   espace de noms  -> library (images officielles), uniquement sur Docker Hub
 *   étiquette       -> latest (sauf si une empreinte est donnée)
 *
 * Fonction principale : analyserNomImage(texte)
 *   Résultat = { valide, erreurs, registre, espaceDeNoms, depot, etiquette, empreinte,
 *                nomComplet, implicites, remarques }
 */
(function (racine) {
  'use strict';

  const REGISTRE_PAR_DEFAUT = 'docker.io';
  const ESPACE_PAR_DEFAUT = 'library';
  const ETIQUETTE_PAR_DEFAUT = 'latest';

  const MOTIF_COMPOSANT = /^[a-z0-9]+(?:(?:[._]|__|-+)[a-z0-9]+)*$/;
  const MOTIF_ETIQUETTE = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$/;
  const MOTIF_EMPREINTE = /^sha256:[a-f0-9]{64}$/;
  const MOTIF_REGISTRE = /^[a-zA-Z0-9](?:[a-zA-Z0-9.-]*[a-zA-Z0-9])?(?::[0-9]+)?$/;

  function resultatInvalide(erreurs) {
    return {
      valide: false,
      erreurs: erreurs,
      registre: null,
      espaceDeNoms: null,
      depot: null,
      etiquette: null,
      empreinte: null,
      nomComplet: null,
      implicites: [],
      remarques: []
    };
  }

  function analyserNomImage(saisie) {
    const texte = String(saisie === undefined || saisie === null ? '' : saisie).trim();
    if (texte === '') {
      return resultatInvalide(['Saisir un nom d\'image, par exemple nginx ou ghcr.io/mon-equipe/api:1.2.']);
    }
    if (/\s/.test(texte)) {
      return resultatInvalide(['Un nom d\'image ne contient pas d\'espace.']);
    }

    const erreurs = [];
    const implicites = [];
    const remarques = [];

    // 1. L'empreinte (digest) se trouve après le caractère @
    let reste = texte;
    let empreinte = null;
    const positionArobase = reste.indexOf('@');
    if (positionArobase !== -1) {
      empreinte = reste.slice(positionArobase + 1);
      reste = reste.slice(0, positionArobase);
      if (!MOTIF_EMPREINTE.test(empreinte)) {
        erreurs.push('L\'empreinte doit avoir la forme sha256: suivie de 64 caractères hexadécimaux (0-9, a-f).');
      }
    }

    // 2. L'étiquette se trouve après le dernier ":" situé après le dernier "/"
    //    (un ":" placé avant un "/" indique le port d'un registre, comme localhost:5000/app)
    let etiquette = null;
    const positionDeuxPoints = reste.lastIndexOf(':');
    if (positionDeuxPoints > reste.lastIndexOf('/')) {
      etiquette = reste.slice(positionDeuxPoints + 1);
      reste = reste.slice(0, positionDeuxPoints);
      if (!MOTIF_ETIQUETTE.test(etiquette)) {
        erreurs.push('L\'étiquette "' + etiquette + '" est invalide : 128 caractères au maximum, lettres, chiffres, _ . - (sans commencer par . ou -).');
      }
    }

    // 3. Le registre est la première partie si elle contient un point, un ":" ou vaut localhost
    const parties = reste.split('/');
    let registre = REGISTRE_PAR_DEFAUT;
    let registreImplicite = true;
    if (parties.length > 1 && (parties[0].includes('.') || parties[0].includes(':') || parties[0] === 'localhost')) {
      registre = parties.shift();
      registreImplicite = false;
      if (!MOTIF_REGISTRE.test(registre)) {
        erreurs.push('Le registre "' + registre + '" est invalide.');
      }
    }

    // 4. Le dépôt est la dernière partie, l'espace de noms est tout ce qui la précède
    if (parties.some(function (partie) { return partie === ''; })) {
      erreurs.push('Le nom contient une partie vide (deux / qui se suivent, ou un / au début ou à la fin).');
      return resultatInvalide(erreurs);
    }
    parties.forEach(function (partie) {
      if (/[A-Z]/.test(partie)) {
        erreurs.push('"' + partie + '" contient des majuscules : seules les minuscules sont autorisées dans le nom d\'une image.');
      } else if (!MOTIF_COMPOSANT.test(partie)) {
        erreurs.push('"' + partie + '" est invalide : utiliser des minuscules, des chiffres et les séparateurs . _ - (sans les placer au début ou à la fin).');
      }
    });

    if (erreurs.length > 0) {
      return resultatInvalide(erreurs);
    }

    const depot = parties.pop();
    let espaceDeNoms = parties.join('/');

    if (registreImplicite) {
      implicites.push('registre');
    }
    if (espaceDeNoms === '' && registre === REGISTRE_PAR_DEFAUT) {
      espaceDeNoms = ESPACE_PAR_DEFAUT;
      implicites.push('espaceDeNoms');
      remarques.push('Sans espace de noms sur Docker Hub, il s\'agit d\'une image officielle (espace "library").');
    }
    if (etiquette === null && empreinte === null) {
      etiquette = ETIQUETTE_PAR_DEFAUT;
      implicites.push('etiquette');
    }

    if (etiquette === ETIQUETTE_PAR_DEFAUT) {
      remarques.push('L\'étiquette latest ne désigne pas une version précise : l\'image peut changer d\'un téléchargement à l\'autre. En production, on préfère une version explicite.');
    }
    if (empreinte !== null) {
      remarques.push('L\'empreinte identifie un contenu unique : l\'image téléchargée sera toujours exactement la même. Si une étiquette est aussi indiquée, c\'est l\'empreinte qui prime.');
    }

    const nomComplet = registre + '/' + (espaceDeNoms ? espaceDeNoms + '/' : '') + depot +
      (etiquette !== null ? ':' + etiquette : '') +
      (empreinte !== null ? '@' + empreinte : '');

    return {
      valide: true,
      erreurs: [],
      registre: registre,
      espaceDeNoms: espaceDeNoms || null,
      depot: depot,
      etiquette: etiquette,
      empreinte: empreinte,
      nomComplet: nomComplet,
      implicites: implicites,
      remarques: remarques
    };
  }

  const api = { analyserNomImage: analyserNomImage };

  // Rend les fonctions disponibles pour les tests (Node.js) ou pour la page web (navigateur)
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    racine.NomImage = api;
  }
})(this);
