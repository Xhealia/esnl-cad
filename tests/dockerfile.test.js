// Tests de l'outil 3 : vérificateur de Dockerfile
// Lancement : npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyserDockerfile } = require('../src/js/outils/dockerfile.js');

// Renvoie la liste des codes de règles déclenchées, par exemple ['DF002', 'DF006']
function regles(texte) {
  return analyserDockerfile(texte).problemes.map((probleme) => probleme.regle);
}

const DOCKERFILE_CORRECT = [
  'FROM python:3.13-slim',
  'RUN apt-get update && apt-get install -y curl \\',
  '    && rm -rf /var/lib/apt/lists/*',
  'COPY app/ /app/',
  'USER 1000',
  'HEALTHCHECK CMD curl -f http://127.0.0.1:8000/ || exit 1',
  'CMD ["python", "/app/main.py"]'
].join('\n');

test('un Dockerfile correct ne déclenche aucune règle', () => {
  assert.deepEqual(regles(DOCKERFILE_CORRECT), []);
});

test('le Dockerfile de ce projet respecte toutes les règles', () => {
  const contenu = fs.readFileSync(path.join(__dirname, '..', 'Dockerfile'), 'utf8');
  assert.deepEqual(regles(contenu), []);
});

test('DF001 : un fichier vide est une erreur', () => {
  const resultat = analyserDockerfile('');
  assert.equal(resultat.problemes[0].regle, 'DF001');
  assert.equal(resultat.resume.erreur, 1);
});

test('DF001 : seul ARG est autorisé avant FROM', () => {
  assert.deepEqual(regles('ARG VERSION=3.13\nFROM python:${VERSION}\nUSER 1000\nHEALTHCHECK NONE'), []);
  assert.deepEqual(regles('RUN echo bonjour\nFROM alpine:3.22'), ['DF001']);
});

test('DF002 : image sans étiquette ou en latest', () => {
  assert.ok(regles('FROM nginx\nUSER 101\nHEALTHCHECK NONE').includes('DF002'));
  assert.ok(regles('FROM nginx:latest\nUSER 101\nHEALTHCHECK NONE').includes('DF002'));
  assert.ok(!regles('FROM localhost:5000/app:1.0\nUSER 101\nHEALTHCHECK NONE').includes('DF002'));
});

test('DF002 : scratch et les étapes nommées ne sont pas signalées', () => {
  const texte = 'FROM golang:1.25 AS construction\nRUN go build\nFROM construction\nFROM scratch\nUSER 1000\nHEALTHCHECK NONE';
  assert.deepEqual(regles(texte), []);
});

test('DF003 : absence de USER ou USER root dans la dernière étape', () => {
  assert.ok(regles('FROM alpine:3.22\nHEALTHCHECK NONE').includes('DF003'));
  assert.ok(regles('FROM alpine:3.22\nUSER root\nHEALTHCHECK NONE').includes('DF003'));
  assert.ok(regles('FROM alpine:3.22\nUSER 0:0\nHEALTHCHECK NONE').includes('DF003'));
  // Un USER placé dans une étape précédente ne compte pas pour l'image finale
  assert.ok(regles('FROM alpine:3.22 AS a\nUSER 1000\nFROM alpine:3.22\nHEALTHCHECK NONE').includes('DF003'));
});

test('DF004 : cache apt-get ou apk non nettoyé', () => {
  assert.ok(regles('FROM debian:13\nRUN apt-get update && apt-get install -y curl\nUSER 1000\nHEALTHCHECK NONE').includes('DF004'));
  assert.ok(regles('FROM alpine:3.22\nRUN apk add curl\nUSER 1000\nHEALTHCHECK NONE').includes('DF004'));
  assert.ok(!regles('FROM alpine:3.22\nRUN apk add --no-cache curl\nUSER 1000\nHEALTHCHECK NONE').includes('DF004'));
});

test('DF005 : ADD pour un fichier local, mais pas pour une archive ou une URL', () => {
  assert.ok(regles('FROM alpine:3.22\nADD app/ /app/\nUSER 1000\nHEALTHCHECK NONE').includes('DF005'));
  assert.ok(!regles('FROM alpine:3.22\nADD site.tar.gz /srv/\nUSER 1000\nHEALTHCHECK NONE').includes('DF005'));
  assert.ok(!regles('FROM alpine:3.22\nADD https://exemple.fr/f.txt /f.txt\nUSER 1000\nHEALTHCHECK NONE').includes('DF005'));
});

test('DF006 : absence de HEALTHCHECK', () => {
  assert.deepEqual(regles('FROM alpine:3.22\nUSER 1000'), ['DF006']);
});

test('les instructions sur plusieurs lignes et les commentaires sont bien lus', () => {
  const resultat = analyserDockerfile('# commentaire\nFROM alpine:3.22\nRUN apk add \\\n  # commentaire au milieu\n  --no-cache curl\nUSER 1000\nHEALTHCHECK NONE');
  assert.equal(resultat.instructions.length, 4);
  assert.equal(resultat.instructions[1].ligne, 3);
  assert.equal(resultat.instructions[1].arguments, 'apk add --no-cache curl');
});

test('les problèmes sont triés par numéro de ligne', () => {
  const resultat = analyserDockerfile('FROM nginx\nADD a /a\nRUN apk add curl');
  const lignes = resultat.problemes.map((probleme) => probleme.ligne);
  assert.deepEqual(lignes, [...lignes].sort((a, b) => a - b));
});
