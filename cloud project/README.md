# DevOps Deployment Dashboard

A professional Full-Stack DevOps Dashboard that integrates GitHub repositories, simulates CI/CD pipelines, and manages local or remote Kubernetes clusters using Helm.

## System Architecture

```text
GitHub
  ↓
GitHub Actions (CI Runner)
  ↓
Docker Buildx (Multi-Stage Node/Nginx Compilation)
  ↓
Container Registry (Docker Registry Tagging)
  ↓
Helm Release (Upgrades / Rollouts / Rollbacks)
  ↓
Kubernetes Cluster (Minikube / Kind namespace separation)
  ↓
Prometheus & Grafana (Live CPU & Memory metrics charts)
  ↓
Deployment Dashboard (Real-time updates via Socket.io WebSockets)
```

---

## Key Features

1. **User Authentication & RBAC**: JWT authorization separating `Admin` and `Developer` roles.
2. **Interactive Kubernetes Explorer**: Query Namespaces, Pods, Deployments, Services, and Events; scale replica sets, trigger rollout restarts, stream container logs, and delete resources.
3. **CI/CD Pipeline Streamer**: Tracks Git checkout, Jest unit tests, Trivy vulnerability scans, registry pushes, and Helm releases via Socket.io WebSockets line-by-line.
4. **Live Cluster Monitoring**: Telemetry charts displaying CPU, Memory, and network traffic, combined with a simulated PromQL Query Console.
5. **Helm Rollbacks**: Reverts active cluster configurations to any successful historical tag instantly.
6. **Dynamic Dashboard Auditing**: Database-driven audit logger recording operations by time, type, and user credentials.

---

## Directory Structure

```text
cloud-project/
├── backend/
│   ├── src/
│   │   ├── config/          # DB & Kubernetes configurations
│   │   ├── controllers/     # Express route handlers
│   │   ├── middleware/      # JWT & RBAC guards
│   │   ├── models/          # DB schemas (SQLite / PostgreSQL)
│   │   └── services/        # Pipeline & K8s execution logs
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable Sidebar, Navbar, Terminal, Charts
│   │   ├── context/         # Auth & Theme context wrappers
│   │   ├── pages/           # Dashboard, Projects, Monitoring, Admin Panel, etc.
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
├── kubernetes/              # Raw YAML manifests for minikube/kind deploy
├── helm/                    # Parameterized application chart
├── docker-compose.yml       # Orchestrates Database, Backend, and Frontend
└── README.md                # This manual
```

---

## Quick Start Guide

### Prerequisites

Ensure you have the following installed on your host system:
1. [Node.js v20+](https://nodejs.org/) (for running outside containers)
2. [Docker Desktop](https://www.docker.com/products/docker-desktop/) (recommended for Compose and local container registry)
3. [Minikube](https://minikube.sigs.k8s.io/) or [Kind](https://kind.sigs.k8s.io/) (for connecting to a live cluster)

---

### Option A: Run Stack via Docker Compose (Recommended)

1. Open your terminal in the project root directory.
2. Spin up PostgreSQL, the Backend Server, and the Frontend Nginx container:
   ```bash
   docker-compose up --build -d
   ```
3. Open your browser and navigate to:
   - **Frontend Dashboard**: `http://localhost`
   - **Backend API Server**: `http://localhost:5000`

---

### Option B: Local Developer Mode (Running Directly)

#### Step 1: Spin up the Backend Express Server
1. Navigate to the `/backend` directory:
   ```bash
   cd backend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the development server (runs SQLite automatically by default):
   ```bash
   npm run start
   ```
   *The server starts on `http://localhost:5000`.*

#### Step 2: Spin up the Frontend Vite App
1. Open a new terminal and navigate to `/frontend`:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the Vite hot-reloading development server:
   ```bash
   npm run dev
   ```
   *The client starts on `http://localhost:3000`.*

---

## Seeding & Test Credentials

The database automatically seeds default projects, global configurations, and default accounts on initialization:

| Username | Password | Role | Access Scope |
| :--- | :--- | :--- | :--- |
| **`admin`** | `admin123` | `Administrator` | Full actions, scale, restart, settings, user edits |
| **`dev`** | `dev123` | `Developer` | Deployments, restart pods, view logs |

*Note: You can also use the registration form to create new accounts.*
