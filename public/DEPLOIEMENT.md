# Texi-Man — Téléchargement et tutoriel de déploiement

Plateforme VTC (client, chauffeur, administration) en Next.js 16, PostgreSQL et Drizzle ORM.
Interface en français, tarifs en FCFA, zones de Dakar.

Ce fichier est le mode d'emploi pour installer le projet sur votre machine ou le mettre en ligne sur votre propre serveur.

---

## 1. Contenu du projet

- `src/app` — pages (connexion, réservation, chauffeur, administration)
- `src/db/schema.ts` — tables PostgreSQL
- `src/app/actions` — inscription, courses, dispatch, paiements, admin
- `docker-compose.yml` + `Dockerfile` — déploiement en une commande
- `.env.example` — variables à copier

Le premier compte créé devient **administrateur**. Les suivants choisissent Client ou Chauffeur.

---

## 2. Prérequis

| Outil | Version |
| --- | --- |
| Node.js | 22 (20 minimum) |
| npm | livré avec Node |
| PostgreSQL | 16 recommandé |
| Docker + Docker Compose | uniquement pour la méthode Docker |

Vérifier :

```bash
node -v
npm -v
```

---

## 3. Méthode recommandée : Docker (le plus simple)

Installez Docker Desktop (Windows / Mac) ou Docker Engine (Linux).

```bash
# 1. Aller dans le dossier décompressé
cd texi-man

# 2. Lancer la base et l'application
docker compose up -d --build

# 3. Ouvrir le site
# http://localhost:3000
```

La première construction prend plusieurs minutes (installation + build).
Le conteneur applique tout seul le schéma de la base (`drizzle-kit push`) puis démarre le site.

Arrêter :

```bash
docker compose down
```

Les données PostgreSQL restent dans le volume `teximan_pg`.
Pour tout effacer (comptes inclus) :

```bash
docker compose down -v
```

Changer le mot de passe Postgres avant une mise en production réelle :
dans `docker-compose.yml`, remplacez `postgres` (utilisateur et mot de passe) des deux côtés,
et mettez la même valeur dans `DATABASE_URL`.

HTTPS : derrière un reverse proxy, ajoutez dans le service `app` :

```yaml
COOKIE_SECURE: "true"
```

---

## 4. Installation locale sans Docker

### 4.1 Base de données

PostgreSQL doit tourner en local. Créez la base :

```bash
psql -U postgres -c "CREATE DATABASE app_db;"
```

### 4.2 Configuration

```bash
cp .env.example .env
```

Éditez `.env` :

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
COOKIE_SECURE=false
PORT=3000
```

Adaptez utilisateur, mot de passe, hôte et nom de base.

### 4.3 Installer, créer les tables, lancer

```bash
npm ci
npx drizzle-kit push
npm run dev
```

Site : http://localhost:3000

### 4.4 Mode production sur la même machine

```bash
npm run build
sh scripts/start-prod.sh
```

`scripts/start-prod.sh` réapplique le schéma puis écoute sur `0.0.0.0:3000`
(accessible depuis les autres appareils du réseau).

---

## 5. Mettre en ligne sur un VPS (Ubuntu 24.04)

Exemple : un VPS Contabo, Hetzner, OVH, AWS, ou un serveur au Sénégal.
Remplacez `VOTRE_IP` et le domaine.

### 5.1 Préparer le serveur

```bash
sudo apt update
sudo apt install -y curl ca-certificates nginx postgresql postgresql-contrib
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
```

### 5.2 PostgreSQL

```bash
sudo -u postgres psql -c "CREATE USER teximan WITH PASSWORD 'changez-moi';"
sudo -u postgres psql -c "CREATE DATABASE app_db OWNER teximan;"
```

### 5.3 Déposer le code

Depuis votre ordinateur (ou `git clone` si le projet est sur GitHub) :

```bash
scp -r texi-man ubuntu@VOTRE_IP:/var/www/texi-man
```

Sur le serveur :

```bash
cd /var/www/texi-man
cp .env.example .env
nano .env
```

Exemple de `.env` :

```env
DATABASE_URL=postgresql://teximan:changez-moi@127.0.0.1:5432/app_db
COOKIE_SECURE=false
PORT=3000
```

Puis :

```bash
npm ci
npm run build
sh scripts/start-prod.sh
```

Test : `curl http://127.0.0.1:3000/api/health` doit répondre `{"ok":true}`.

### 5.4 Service systemd (redémarrage automatique)

Créez `/etc/systemd/system/teximan.service` :

```ini
[Unit]
Description=Texi-Man
After=network.target postgresql.service

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/var/www/texi-man
EnvironmentFile=/var/www/texi-man/.env
ExecStart=/usr/bin/bash /var/www/texi-man/scripts/start-prod.sh
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now teximan
sudo systemctl status teximan
```

### 5.5 Nginx (site public sur le port 80)

Créez `/etc/nginx/sites-available/teximan` :

```nginx
server {
    listen 80;
    server_name VOTRE_DOMAINE_OU_IP;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/teximan /etc/nginx/sites-enabled/teximan
sudo nginx -t
sudo systemctl reload nginx
```

Ouvrez aussi le pare-feu : `sudo ufw allow 80` et `sudo ufw allow 443`.

### 5.6 HTTPS (recommandé)

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d VOTRE_DOMAINE
```

Puis dans `.env` : `COOKIE_SECURE=true`, et `sudo systemctl restart teximan`.
Sans cela, la connexion peut échouer sur un site HTTPS.

---

## 6. Alternative : Vercel + base Neon

Utile si vous ne voulez pas gérer un serveur. Deux services :

1. Créez une base sur https://neon.tech et copiez l'URL (elle contient `sslmode=require`).
2. Sur votre machine, dans `.env` :

```env
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
```

3. Appliquez le schéma **une fois**, depuis votre ordinateur :

```bash
npx drizzle-kit push
```

4. Sur https://vercel.com : importez le projet, framework Next.js.
5. Variables d'environnement Vercel :

```env
DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require
COOKIE_SECURE=true
```

6. Déployez. Le build Vercel est `npm run build` (déjà le script du projet).

Ne lancez pas `scripts/start-prod.sh` sur Vercel : la plateforme démarre Next.js elle-même.
Après chaque changement de `src/db/schema.ts`, relancez `npx drizzle-kit push` vers Neon.

---

## 7. Premier lancement

1. Ouvrez `/sign-up`.
2. Le **tout premier compte** devient administrateur, quel que soit le rôle coché.
3. Créez ensuite un compte Client et un compte Chauffeur (autres emails).
4. Connectez-vous en admin : validez le chauffeur dans **Admin → Chauffeurs**.
5. Le chauffeur ajoute un véhicule, complète son profil, choisit sa position, passe en ligne.
6. Le client réserve un trajet. Le chauffeur reçoit la demande et l'accepte.

Les comptes de démonstration de la prévisualisation (`client@test.sn`, etc.)
**n'existent pas** sur une installation neuve. Créez les vôtres.

---

## 8. Variables d'environnement

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `DATABASE_URL` | oui | Connexion PostgreSQL |
| `COOKIE_SECURE` | non | `true` seulement en HTTPS |
| `PORT` | non | Port HTTP, défaut `3000` |

Ne commitez jamais le fichier `.env`.

---

## 9. Mise à jour

```bash
# récupérer le nouveau code, puis :
npm ci
npm run build
sudo systemctl restart teximan
```

Avec Docker :

```bash
docker compose up -d --build
```

Le schéma est réappliqué au démarrage. `--force` accepte les changements de tables.
Une modification qui supprime une colonne peut effacer des données : sauvegardez avant.

Sauvegarde PostgreSQL :

```bash
pg_dump "$DATABASE_URL" > teximan-sauvegarde.sql
```

---

## 10. Dépannage

**`DATABASE_URL is required`**
Le fichier `.env` est absent, ou le service systemd n'a pas `EnvironmentFile`.

**La page de connexion boucle / je ne reste pas connecté**
En HTTPS, `COOKIE_SECURE` doit valoir `true`. En HTTP, il doit valoir `false`.

**`ECONNREFUSED 127.0.0.1:5432`**
PostgreSQL n'est pas démarré, ou dans Docker l'URL doit utiliser l'hôte `db`, pas `127.0.0.1`.

**Build : erreur TypeScript**
Relancez avec Node 22 : `node -v`. Puis `rm -rf .next && npm ci && npm run build`.

**Aucun chauffeur ne reçoit la course**
Le chauffeur doit être validé par l'admin, en ligne, avec un véhicule, et une position récente
(moins de 5 minutes, à moins de 20 km du départ).

**Port 3000 déjà utilisé**
Changez `PORT=3001` dans `.env` et le `proxy_pass` Nginx.

**Santé de l'application**
`GET /api/health` doit renvoyer `{"ok":true}`. Sinon la base est injoignable.

---

## 11. Limites à connaître avant la mise en production

- Wave et Orange Money sont **simulés** : le paiement est enregistré « payé » sans appel à leur API.
- Il n'y a pas d'application Android/iOS séparée : le site est responsive.
- Le déplacement du véhicule pendant la course est simulé pour la démo.
  Le GPS réel sert à fixer la position de départ du chauffeur.
- Pas de SMS ni de notifications push.
- Les documents chauffeur sont des numéros, pas des fichiers téléversés.
- Le suivi se rafraîchit toutes les 3 secondes (pas de WebSocket).

---

## 12. Commandes utiles

```bash
npm run dev          # développement
npm run build        # build de production
npm run start        # Next seul, sans réappliquer le schéma
sh scripts/start-prod.sh   # schéma + production
npx drizzle-kit push # créer / mettre à jour les tables
npx tsc --noEmit     # vérification TypeScript
```
