# VPS Deployment Guide — TaskEarn Pro

This guide walks through deploying TaskEarn Pro onto an Ubuntu VPS.

Overview:
- Install Nginx, Node.js, PostgreSQL, Redis, Certbot
- Use PM2 to run backend and frontend (or Docker Compose one-click)
- Configure Nginx as reverse proxy and obtain SSL via Certbot

1) Update & install core packages

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nginx git curl build-essential
```

2) Install Node.js (LTS) and PM2

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
```

3) Install PostgreSQL & Redis

```bash
sudo apt install -y postgresql postgresql-contrib redis-server
sudo systemctl enable --now postgresql redis-server
sudo -u postgres psql -c "CREATE USER taskearn WITH PASSWORD 'password';"
sudo -u postgres psql -c "CREATE DATABASE taskearn OWNER taskearn;"
```

4) Clone repo & install dependencies

```bash
git clone <repo-url> /var/www/taskearn
cd /var/www/taskearn/backend
npm install
cd ../frontend
npm install
```

5) Set environment variables
- Copy `.env.example` to `.env` in both `backend` and `frontend` (or root depending on setup)
- Update `DATABASE_URL`, `REDIS_URL`, `JWT_*`, `STRIPE_*` etc.

6) Run Prisma migrations

```bash
cd /var/www/taskearn/backend
npx prisma migrate deploy
```

7) Run the backend with PM2

```bash
cd /var/www/taskearn/backend
npm run build
pm2 start dist/index.js --name taskearn-backend
```

8) Run the frontend with PM2 (Next.js in production)

```bash
cd /var/www/taskearn/frontend
npm run build
pm2 start npm --name taskearn-frontend -- start
```

9) Nginx reverse proxy example

Create `/etc/nginx/sites-available/taskearn`

```nginx
server {
  listen 80;
  server_name yourdomain.com;

  location /api/ {
    proxy_pass http://127.0.0.1:4000/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }

  location / {
    proxy_pass http://127.0.0.1:3000/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

Enable and reload Nginx:

```bash
sudo ln -s /etc/nginx/sites-available/taskearn /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

10) Obtain SSL with Certbot

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

11) (Optional) Docker Compose one-click

```bash
# On server with docker & docker-compose installed
docker-compose up -d --build
```

12) Database migrations & seeding

```bash
cd /var/www/taskearn/backend
npx prisma migrate deploy
npm run seed
```

Notes:
- Configure swap if VPS has low RAM for Postgres/Redis
- Use firewall (ufw) to restrict ports to 80,443,22
- Monitor via PM2 and logs. Set up backups for PostgreSQL.
