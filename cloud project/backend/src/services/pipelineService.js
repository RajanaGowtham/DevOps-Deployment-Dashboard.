const { Deployment, Project } = require('../models');
const k8sService = require('./k8sService');

let io = null;

const setIo = (ioInstance) => {
  io = ioInstance;
};

// Simulated CI/CD Pipeline Steps
const runPipeline = async (deploymentId, userId) => {
  const deployment = await Deployment.findByPk(deploymentId, {
    include: [{ model: Project, as: 'project' }]
  });

  if (!deployment) return;

  const project = deployment.project;
  const image = `devops-registry.local/${project.name.toLowerCase()}:${deployment.imageTag}`;
  let logs = '';

  const addLog = (message) => {
    const time = new Date().toISOString().substring(11, 19);
    const logLine = `[${time}] ${message}\n`;
    logs += logLine;
    
    // Stream to client
    if (io) {
      io.to(`deployment:${deployment.id}`).emit('log', logLine);
    }
  };

  const updateStatus = async (status) => {
    deployment.status = status;
    deployment.logs = logs;
    await deployment.save();

    if (io) {
      io.to(`deployment:${deployment.id}`).emit('status_update', {
        id: deployment.id,
        status,
        logs
      });
      io.emit('global_deployment_update', {
        id: deployment.id,
        projectId: project.id,
        status,
        updatedAt: deployment.updatedAt
      });
    }
  };

  try {
    // 1. Initializing & Git Checkout
    await updateStatus('pending');
    addLog(`Initializing CI/CD Pipeline for project: ${project.name}`);
    addLog(`Connecting to repository: ${project.repoUrl}`);
    addLog(`Checking out branch: ${project.branch}`);
    addLog(`Latest commit: ${deployment.commitHash.substring(0, 7)} - "${deployment.commitMessage}"`);
    await sleep(1500);

    // 2. Building Docker Image
    await updateStatus('building');
    addLog('--------------------------------------------------');
    addLog('STEP 1: DOCKER IMAGE BUILD');
    addLog('--------------------------------------------------');
    addLog(`Reading ${project.dockerfilePath || './Dockerfile'}...`);
    addLog('Sending build context to Docker daemon... 4.2MB');
    addLog('Step 1/6 : FROM node:20-alpine AS builder');
    await sleep(800);
    addLog(' ---> 3b2a59a930fd');
    addLog('Step 2/6 : WORKDIR /app');
    await sleep(400);
    addLog('Step 3/6 : COPY package*.json ./');
    await sleep(600);
    addLog('Step 4/6 : RUN npm ci --only=production');
    addLog('npm info it worked - ok');
    addLog('npm info find the cache folder - success');
    await sleep(1500);
    addLog('added 241 packages in 2.34s');
    addLog('Step 5/6 : COPY . .');
    await sleep(500);
    addLog('Step 6/6 : CMD ["npm", "start"]');
    addLog(' ---> Running in 72a6b29f074d');
    addLog('Removing intermediate container 72a6b29f074d');
    addLog(`Successfully built image: ${image}`);
    await sleep(1000);

    // 3. Testing
    await updateStatus('testing');
    addLog('--------------------------------------------------');
    addLog('STEP 2: RUNNING UNIT TESTS & LINT');
    addLog('--------------------------------------------------');
    addLog('Running ESLint checks...');
    addLog('ESLint: 0 errors, 2 warnings (all clean).');
    await sleep(1000);
    addLog('Running Jest test suite...');
    addLog('PASS  src/__tests__/app.test.js (4.23s)');
    addLog('PASS  src/__tests__/auth.test.js (3.11s)');
    addLog('PASS  src/__tests__/health.test.js (1.45s)');
    addLog('Test Suites: 3 passed, 3 total');
    addLog('Tests:       18 passed, 18 total');
    addLog('Snapshots:   0 total');
    addLog('Time:        8.91s');
    addLog('Ran all test suites. Code coverage: 94.2%');
    await sleep(1500);

    // 4. Security Scan
    addLog('--------------------------------------------------');
    addLog('STEP 3: TRIVY VULNERABILITY SCAN');
    addLog('--------------------------------------------------');
    addLog(`Scanning image ${image} for vulnerabilities...`);
    await sleep(800);
    addLog('Scanning base layer (alpine:3.18)...');
    await sleep(1000);
    addLog('Scan results:');
    addLog('  - CRITICAL: 0');
    addLog('  - HIGH: 0');
    addLog('  - MEDIUM: 3 (ignored via .trivyignore)');
    addLog('  - LOW: 8');
    addLog('Vulnerability scan completed. Verdict: SECURE.');
    await sleep(800);

    // 5. Push to Registry
    addLog('--------------------------------------------------');
    addLog('STEP 4: PUSHING TO CONTAINER REGISTRY');
    addLog('--------------------------------------------------');
    addLog(`Pushing image to private registry: ${image}`);
    addLog('The push refers to repository [devops-registry.local/myapp]');
    addLog('a9cbf1a98e1f: Pushing [==================>]  12.4 MB/12.4 MB');
    await sleep(800);
    addLog('3bc87e5989ef: Pushing [=======>           ]  4.2 MB/28.9 MB');
    await sleep(1000);
    addLog('3bc87e5989ef: Pushed');
    addLog('ef837a28e02d: Layer already exists');
    addLog(`v1.0.0: digest: sha256:7bc9c8d19fb9a28cf181f02c91823abf1092a83818de7112bcce102cf9f8a32b size: 948`);
    addLog('Push operation completed.');
    await sleep(800);

    // 6. Deploying via Helm
    await updateStatus('deploying');
    addLog('--------------------------------------------------');
    addLog('STEP 5: KUBERNETES DEPLOYMENT (HELM)');
    addLog('--------------------------------------------------');
    addLog('Parsing Kubernetes context configurations...');
    addLog(`Active Kubernetes context: ${k8sService.checkConnection() ? 'Local Minikube Cluster' : 'Dashboard-Simulation-Mode'}`);
    addLog(`Deploying Helm chart located at: ${project.helmPath}`);
    addLog(`helm upgrade --install ${project.name.toLowerCase()} ${project.helmPath} --namespace production --set image.repository=devops-registry.local/${project.name.toLowerCase()} --set image.tag=${deployment.imageTag} --create-namespace`);
    await sleep(1500);
    addLog('Release "'+project.name.toLowerCase()+'" has been upgraded. Happy Helming!');
    addLog('LAST DEPLOYED: ' + new Date().toUTCString());
    addLog('NAMESPACE: production');
    addLog('STATUS: deployed');
    addLog('REVISION: 1');
    addLog('RESOURCES:');
    addLog(`  ==> v1/Deployment: ${project.name.toLowerCase()}`);
    addLog(`  ==> v1/Service: ${project.name.toLowerCase()}-service`);
    addLog(`  ==> v1/Ingress: ${project.name.toLowerCase()}-ingress`);
    await sleep(1000);

    // 7. Health Check Verification
    addLog('--------------------------------------------------');
    addLog('STEP 6: HEALTH CHECK VERIFICATION');
    addLog('--------------------------------------------------');
    addLog(`Checking deployment status of pods...`);
    addLog(`Attempt 1: Pods starting up. Ready: 0/1...`);
    await sleep(1500);
    addLog(`Attempt 2: Checking readiness probe on /health...`);
    addLog(`Response from ${project.name.toLowerCase()}-service: 200 OK`);
    addLog(`Ready: 1/1. All pods are in 'Running' state.`);
    addLog('Validating ingress controller routing... OK');
    addLog('Pipeline completed successfully!');
    
    // Register mock deployment inside K8s simulator
    k8sService.registerMockDeployment(project.name.toLowerCase(), 'production', image);

    // Mark deployment as successful and update project
    await updateStatus('success');
    project.activeDeploymentId = deployment.id;
    project.status = 'healthy';
    await project.save();

  } catch (error) {
    console.error('Pipeline execution failed:', error);
    addLog('--------------------------------------------------');
    addLog('FATAL: PIPELINE FAILURE');
    addLog('--------------------------------------------------');
    addLog(`Error: ${error.message}`);
    addLog('Triggering automatic rollback system...');
    
    await updateStatus('failed');
    project.status = 'failed';
    await project.save();
  }
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

module.exports = {
  setIo,
  runPipeline
};
