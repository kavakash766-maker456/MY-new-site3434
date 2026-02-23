#!/usr/bin/env bash
set -euo pipefail

# prod-deploy.sh
# Automated production deploy helper for Ubuntu (Docker Compose path).
# Usage: sudo ./prod-deploy.sh <your-domain> <git-repo-url>
# Example: sudo ./prod-deploy.sh yourdomain.com git@github.com:you/taskearn.git

DOMAIN=${1:-}
REPO=${2:-}
APP_DIR=/var/www/taskearn
BRANCH=${3:-main}

if [[ -z "$DOMAIN" || -z "$REPO" ]]; then
  echo "Usage: sudo $0 <domain> <git-repo-url> [branch]"
  exit 1
fi

echo "Deploying TaskEarn Pro for domain=${DOMAIN} repo=${REPO} branch=${BRANCH}"

echo "Updating apt and installing core packages..."
apt update && apt upgrade -y
apt install -y git curl wget ca-certificates gnupg lsb-release

echo "Installing Docker and Compose plugin..."
if ! command -v docker &>/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
if ! command -v docker-compose &>/dev/null; then
  apt update
  apt install -y docker-compose-plugin
fi
systemctl enable --now docker

echo "Creating application directory: $APP_DIR"
mkdir -p $APP_DIR
chown ${SUDO_USER:-$(whoami)}:$((id -gn ${SUDO_USER:-$(whoami)})) $APP_DIR || true

echo "Cloning repository..."
if [ -d "$APP_DIR/.git" ]; then
  echo "Repository exists, fetching latest..."
  cd $APP_DIR
  git fetch origin
  git checkout $BRANCH
  git pull origin $BRANCH
else
  git clone --depth 1 --branch $BRANCH "$REPO" "$APP_DIR"
fi

cd $APP_DIR

echo "Copying environment example to .env (edit after script completes)..."
if [ -f .env ]; then
  echo ".env already exists, skipping copy"
else
  if [ -f .env.example ]; then cp .env.example .env; fi
fi

echo "Building and starting containers with Docker Compose (production)..."
docker compose -f docker-compose.prod.yml pull || true
docker compose -f docker-compose.prod.yml up -d --build

echo "Waiting for postgres and redis to become ready..."
sleep 8

echo "Running Prisma migrations and generating client inside backend container..."
docker compose -f docker-compose.prod.yml exec -T backend npx prisma generate || true
docker compose -f docker-compose.prod.yml exec -T backend npx prisma migrate deploy || true

echo "Seeding database (optional)..."
read -p "Run seed script to create admin/test accounts? (y/N): " RUN_SEED
if [[ "$RUN_SEED" =~ ^[Yy]$ ]]; then
  docker compose -f docker-compose.prod.yml exec -T backend npm run seed || true
fi

echo "Installing Nginx and Certbot..."
apt install -y nginx certbot python3-certbot-nginx

NGINX_CONF="/etc/nginx/sites-available/taskearn"
echo "Writing Nginx config to $NGINX_CONF"
cat > $NGINX_CONF <<EOF
server {
  listen 80;
  server_name ${DOMAIN} api.${DOMAIN};

  # Frontend
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  # Backend API and webhooks
  location /api/ {
    proxy_pass http://127.0.0.1:4000/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }

  location /socket.io/ {
    proxy_pass http://127.0.0.1:4000/socket.io/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
  }
}
EOF

ln -sf $NGINX_CONF /etc/nginx/sites-enabled/taskearn
nginx -t
systemctl reload nginx || true

echo "Obtaining SSL certificates with Certbot (interactive)..."
certbot --nginx -d ${DOMAIN} -d api.${DOMAIN} --non-interactive --agree-tos -m admin@${DOMAIN} || true

echo "Restarting docker compose to ensure changes take effect..."
docker compose -f docker-compose.prod.yml down || true
docker compose -f docker-compose.prod.yml up -d --build

echo "Deployment complete. Please review and edit ${APP_DIR}/.env with production secrets (JWT, STRIPE, SMTP)."
echo "You can view container logs with: docker compose -f docker-compose.prod.yml logs -f"

echo "If you prefer PM2 instead of Docker, see deploy/pm2-systemd.service.example and backend/ecosystem.config.js"

exit 0
