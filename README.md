# ✦ Task Manager

A full-stack task management application built with **.NET 10**, **React**, **PostgreSQL**, and deployed on **AWS EC2** with **HTTPS via Let's Encrypt**.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | .NET 10 Web API, Entity Framework Core, JWT Auth |
| Frontend | React 18, Vite, React Router |
| Database | PostgreSQL 16 |
| Reverse Proxy | Nginx (HTTPS termination) |
| Containers | Docker + Docker Compose |
| Cloud | AWS EC2 |
| SSL | Let's Encrypt (free) |

## Features

- Register / Login with JWT authentication
- Create, Read, Update, Delete tasks
- Mark tasks complete / incomplete
- Due dates with overdue detection
- Per-user data isolation
- Error handling & logging

---

## Run Locally (Docker)

### Prerequisites
- Docker Desktop installed
- Git

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/task-manager.git
cd task-manager

# 2. Set up environment variables
cp .env.example .env
# Edit .env and fill in DB_PASSWORD and JWT_SECRET

# 3. Start everything
docker compose up --build

# 4. Open in browser
# http://localhost:80
```

> The app auto-migrates the database on startup — no manual DB setup needed.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register new user |
| POST | `/api/auth/login` | No | Login and get JWT |
| GET | `/api/tasks` | Yes | Get all your tasks |
| POST | `/api/tasks` | Yes | Create a task |
| PUT | `/api/tasks/{id}` | Yes | Update a task |
| PATCH | `/api/tasks/{id}/toggle` | Yes | Toggle complete |
| DELETE | `/api/tasks/{id}` | Yes | Delete a task |

Swagger UI available at: `http://localhost:5000/swagger` (development mode)

---

## Deploy to AWS EC2

### Step 1 — Launch EC2 Instance

1. Go to **AWS Console → EC2 → Launch Instance**
2. Choose **Ubuntu 24.04 LTS**
3. Instance type: **t2.micro** (free tier)
4. Create or select a key pair (download the `.pem` file)
5. In **Security Group**, allow:
   - SSH (port 22) from your IP
   - HTTP (port 80) from anywhere
   - HTTPS (port 443) from anywhere
6. Launch the instance

### Step 2 — Connect and Install Docker

```bash
# Connect to your instance
ssh -i your-key.pem ubuntu@YOUR_EC2_PUBLIC_IP

# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker ubuntu

# Log out and back in so group takes effect
exit
ssh -i your-key.pem ubuntu@YOUR_EC2_PUBLIC_IP

# Verify
docker --version
docker compose version
```

### Step 3 — Upload Project

```bash
# From your LOCAL machine:
scp -i your-key.pem -r ./TaskManager ubuntu@YOUR_EC2_PUBLIC_IP:~/TaskManager

# Or clone from GitHub on the server:
git clone https://github.com/YOUR_USERNAME/task-manager.git ~/TaskManager
```

### Step 4 — Configure Environment

```bash
cd ~/TaskManager

cp .env.example .env
nano .env
```

Fill in:
```env
DB_PASSWORD=choose_a_strong_password
JWT_SECRET=generate_with__openssl_rand_-base64_32
DOMAIN=YOUR_EC2_PUBLIC_IP   # or your domain name if you have one
```

### Step 5 — Set Up HTTPS (Free with Let's Encrypt)

#### Option A: Using a real domain name (recommended)
> Point your domain's A record to your EC2 IP first, then wait for DNS to propagate.

```bash
# Edit nginx config — replace YOUR_DOMAIN_OR_IP with your actual domain
nano nginx/nginx.conf

# Start only nginx first (HTTP only for cert challenge)
# Temporarily comment out the HTTPS server block in nginx.conf

docker compose up -d nginx

# Get your SSL certificate (free)
docker compose run --rm certbot certonly \
  --webroot \
  --webroot-path=/var/www/certbot \
  -d your-domain.com \
  --email your@email.com \
  --agree-tos \
  --no-eff-email

# Restore the HTTPS server block in nginx.conf, then restart
docker compose restart nginx
```

#### Option B: Using EC2 IP only (HTTP only — no real domain)
> HTTPS requires a domain name. With just an IP, use HTTP only.

In `nginx/nginx.conf`, remove the HTTPS server block and change the HTTP block to:
```nginx
server {
    listen 80;
    location / { proxy_pass http://frontend:80; }
    location /api/ { proxy_pass http://backend:5000; }
}
```

### Step 6 — Launch the App

```bash
cd ~/TaskManager
docker compose up -d --build
```

### Step 7 — Verify

```bash
# Check all containers are running
docker compose ps

# View logs
docker compose logs -f backend
```

Open your browser: `https://your-domain.com` or `http://YOUR_EC2_IP`

---

## SSL Certificate Renewal

Let's Encrypt certs expire every 90 days. Renew with:

```bash
docker compose run --rm certbot renew
docker compose restart nginx
```

Add a cron job to automate:
```bash
crontab -e
# Add this line:
0 3 1 * * cd ~/TaskManager && docker compose run --rm certbot renew && docker compose restart nginx
```

---

## Project Structure

```
TaskManager/
├── backend/
│   ├── TaskManager.API/
│   │   ├── Controllers/     # Auth + Tasks endpoints
│   │   ├── Data/            # EF Core DbContext
│   │   ├── DTOs/            # Request/Response models
│   │   ├── Middleware/      # Error handling
│   │   ├── Models/          # User, TaskItem
│   │   ├── Services/        # AuthService (JWT + BCrypt)
│   │   └── Program.cs       # App startup
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── pages/           # Login, Register, Dashboard
│   │   ├── App.jsx          # Routing
│   │   ├── AuthContext.jsx  # Global auth state
│   │   └── api.js           # Axios client
│   ├── nginx.conf           # SPA serving config
│   └── Dockerfile
├── nginx/
│   └── nginx.conf           # HTTPS reverse proxy
├── docker-compose.yml
├── .env.example
└── README.md
```
