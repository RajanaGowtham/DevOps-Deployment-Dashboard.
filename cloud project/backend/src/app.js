const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const { sequelize, User, Project, Setting } = require('./models');
const { protect, authorize } = require('./middleware/auth');
const pipelineService = require('./services/pipelineService');

// Controllers
const authController = require('./controllers/authController');
const projectController = require('./controllers/projectController');
const k8sController = require('./controllers/k8sController');
const deploymentController = require('./controllers/deploymentController');
const settingsController = require('./controllers/settingsController');
const adminController = require('./controllers/adminController');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Configure Socket.io inside pipeline simulation service
pipelineService.setIo(io);

// Middleware
app.use(cors());
app.use(express.json());

// Socket.io handlers
io.on('connection', (socket) => {
  socket.on('join_deployment', (deploymentId) => {
    socket.join(`deployment:${deploymentId}`);
  });
  
  socket.on('leave_deployment', (deploymentId) => {
    socket.leave(`deployment:${deploymentId}`);
  });
});

// Routes
// 1. Auth
app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/auth/me', protect, authController.getMe);

// 2. Projects
app.get('/api/projects', protect, projectController.getProjects);
app.get('/api/projects/:id', protect, projectController.getProjectById);
app.post('/api/projects', protect, projectController.createProject);
app.delete('/api/projects/:id', protect, projectController.deleteProject);

// 3. Deployments
app.get('/api/deployments', protect, deploymentController.getDeployments);
app.get('/api/deployments/:id', protect, deploymentController.getDeploymentById);
app.post('/api/deployments/trigger', protect, deploymentController.triggerDeployment);
app.post('/api/deployments/:id/rollback', protect, deploymentController.rollbackDeployment);
app.get('/api/deployments/:id/report', protect, deploymentController.getDeploymentReport);

// 4. Kubernetes Resources
app.get('/api/k8s/status', protect, k8sController.getConnectionStatus);
app.get('/api/k8s/namespaces', protect, k8sController.getNamespaces);
app.get('/api/k8s/pods', protect, k8sController.getPods);
app.get('/api/k8s/deployments', protect, k8sController.getDeployments);
app.get('/api/k8s/services', protect, k8sController.getServices);
app.get('/api/k8s/events', protect, k8sController.getEvents);
app.get('/api/k8s/logs', protect, k8sController.getPodLogs);
app.post('/api/k8s/scale', protect, authorize('admin'), k8sController.scaleDeployment);
app.post('/api/k8s/restart', protect, authorize('admin', 'developer'), k8sController.restartDeployment);
app.delete('/api/k8s/delete', protect, authorize('admin'), k8sController.deleteDeployment);

// 5. Settings
app.get('/api/settings', protect, settingsController.getSettings);
app.post('/api/settings', protect, settingsController.updateSettings);

// 6. Admin Panel (User Management & Auditing)
app.get('/api/admin/users', protect, authorize('admin'), adminController.getUsers);
app.post('/api/admin/users', protect, authorize('admin'), adminController.createUser);
app.put('/api/admin/users/:id', protect, authorize('admin'), adminController.updateUser);
app.delete('/api/admin/users/:id', protect, authorize('admin'), adminController.deleteUser);
app.get('/api/admin/audit-logs', protect, authorize('admin'), adminController.getAuditLogs);

// Simple Health Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'UP', timestamp: new Date() });
});

// Sync database and seed initial mock values
const PORT = process.env.PORT || 5000;

sequelize.sync({ force: false }).then(async () => {
  console.log('Database synced.');

  // Seed default admin and developer users
  const userCount = await User.count();
  if (userCount === 0) {
    console.log('Seeding initial users...');
    await User.create({
      username: 'admin',
      email: 'admin@devops.local',
      password: 'admin123',
      role: 'admin'
    });
    await User.create({
      username: 'dev',
      email: 'dev@devops.local',
      password: 'dev123',
      role: 'developer'
    });
    console.log('Admin user seeded: admin / admin123');
    console.log('Developer user seeded: dev / dev123');
  }

  // Seed default projects
  const projectCount = await Project.count();
  if (projectCount === 0) {
    console.log('Seeding initial projects...');
    await Project.create({
      name: 'auth-service',
      repoUrl: 'https://github.com/my-org/auth-service.git',
      branch: 'main',
      dockerfilePath: './Dockerfile',
      helmPath: './helm/auth-service',
      status: 'healthy'
    });
    await Project.create({
      name: 'payment-gateway',
      repoUrl: 'https://github.com/my-org/payment-gateway.git',
      branch: 'release-v1.1',
      dockerfilePath: './Dockerfile.production',
      helmPath: './helm/payment-gateway',
      status: 'healthy'
    });
    await Project.create({
      name: 'frontend-deployment',
      repoUrl: 'https://github.com/my-org/frontend.git',
      branch: 'main',
      dockerfilePath: './Dockerfile',
      helmPath: './helm/frontend',
      status: 'healthy'
    });
    console.log('Default projects seeded.');
  }

  // Seed settings
  const settingsCount = await Setting.count();
  if (settingsCount === 0) {
    console.log('Seeding system settings...');
    await Setting.bulkCreate([
      { key: 'slackWebhook', value: '"https://hooks.slack.com/services/T00000000/B00000000/XXXXXXXXXXXXXXXXXXXXXXXX"' },
      { key: 'discordWebhook', value: '""' },
      { key: 'emailNotifications', value: 'false' },
      { key: 'alertEmailAddress', value: '"alerts@devops.local"' },
      { key: 'registryUrl', value: '"devops-registry.local"' }
    ]);
  }

  server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to sync database:', err);
});
