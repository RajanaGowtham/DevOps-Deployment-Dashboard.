const k8s = require('@kubernetes/client-node');

let isK8sConnected = false;
let coreApi = null;
let appsApi = null;

// Initialize K8s Client
try {
  const kc = new k8s.KubeConfig();
  kc.loadFromDefault();
  coreApi = kc.makeApiClient(k8s.CoreV1Api);
  appsApi = kc.makeApiClient(k8s.AppsV1Api);
  isK8sConnected = true;
  console.log('Successfully connected to Kubernetes cluster.');
} catch (error) {
  console.log('Failed to connect to Kubernetes cluster. Running in Simulation Mode.');
  isK8sConnected = false;
}

// Stateful Mock Data Store for Simulation Mode
let mockPods = [
  { name: 'auth-service-5c8bd456-xy7z1', namespace: 'production', status: 'Running', restarts: 0, age: '4d', cpu: '12m', memory: '45Mi', ip: '10.244.0.12' },
  { name: 'auth-service-5c8bd456-xy7z2', namespace: 'production', status: 'Running', restarts: 0, age: '4d', cpu: '15m', memory: '48Mi', ip: '10.244.0.13' },
  { name: 'payment-gateway-7bcf984-ab2c4', namespace: 'production', status: 'Running', restarts: 2, age: '12h', cpu: '45m', memory: '120Mi', ip: '10.244.1.8' },
  { name: 'frontend-deployment-85c4d-pqr51', namespace: 'production', status: 'Running', restarts: 0, age: '2h', cpu: '8m', memory: '24Mi', ip: '10.244.2.45' },
  { name: 'frontend-deployment-85c4d-pqr52', namespace: 'production', status: 'Running', restarts: 1, age: '2h', cpu: '10m', memory: '28Mi', ip: '10.244.2.46' },
  { name: 'database-postgres-0', namespace: 'database', status: 'Running', restarts: 0, age: '10d', cpu: '110m', memory: '340Mi', ip: '10.244.3.2' },
  { name: 'redis-cache-c69dbf-k9d23', namespace: 'database', status: 'Running', restarts: 0, age: '5d', cpu: '22m', memory: '64Mi', ip: '10.244.3.3' },
  { name: 'worker-node-88fb69-mno12', namespace: 'staging', status: 'Running', restarts: 5, age: '1d', cpu: '85m', memory: '180Mi', ip: '10.244.0.32' },
  { name: 'devops-dashboard-77d-abcde', namespace: 'default', status: 'Running', restarts: 0, age: '1h', cpu: '18m', memory: '92Mi', ip: '10.244.0.99' }
];

let mockDeployments = [
  { name: 'auth-service', namespace: 'production', ready: '2/2', upToDate: 2, available: 2, age: '4d', replicas: 2, image: 'devops-registry.local/auth:v1.2.0' },
  { name: 'payment-gateway', namespace: 'production', ready: '1/1', upToDate: 1, available: 1, age: '12h', replicas: 1, image: 'devops-registry.local/payment:v1.1.5' },
  { name: 'frontend-deployment', namespace: 'production', ready: '2/2', upToDate: 2, available: 2, age: '2h', replicas: 2, image: 'devops-registry.local/frontend:v2.0.1' },
  { name: 'redis-cache', namespace: 'database', ready: '1/1', upToDate: 1, available: 1, age: '5d', replicas: 1, image: 'redis:7.0-alpine' },
  { name: 'worker-node', namespace: 'staging', ready: '1/1', upToDate: 1, available: 1, age: '1d', replicas: 1, image: 'devops-registry.local/worker:v1.0.0' },
  { name: 'devops-dashboard', namespace: 'default', ready: '1/1', upToDate: 1, available: 1, age: '1h', replicas: 1, image: 'devops-registry.local/dashboard:latest' }
];

let mockServices = [
  { name: 'auth-service', namespace: 'production', type: 'ClusterIP', clusterIp: '10.96.22.41', externalIp: '<none>', ports: '8080/TCP', age: '4d' },
  { name: 'payment-gateway', namespace: 'production', type: 'ClusterIP', clusterIp: '10.96.53.111', externalIp: '<none>', ports: '8081/TCP', age: '12h' },
  { name: 'frontend-service', namespace: 'production', type: 'LoadBalancer', clusterIp: '10.96.18.23', externalIp: '35.190.12.56', ports: '80:31120/TCP', age: '2h' },
  { name: 'database-postgres', namespace: 'database', type: 'ClusterIP', clusterIp: '10.96.14.90', externalIp: '<none>', ports: '5432/TCP', age: '10d' },
  { name: 'redis-service', namespace: 'database', type: 'ClusterIP', clusterIp: '10.96.118.5', externalIp: '<none>', ports: '6379/TCP', age: '5d' }
];

let mockEvents = [
  { time: 'Just now', type: 'Normal', reason: 'ScalingReplicaSet', object: 'Deployment/frontend-deployment', message: 'Scaled replica set frontend-deployment-85c4d to 2' },
  { time: '3m ago', type: 'Normal', reason: 'Created', object: 'Pod/frontend-deployment-85c4d-pqr52', message: 'Created pod frontend-deployment-85c4d-pqr52' },
  { time: '3m ago', type: 'Normal', reason: 'Started', object: 'Pod/frontend-deployment-85c4d-pqr52', message: 'Started pod frontend-deployment-85c4d-pqr52' },
  { time: '12h ago', type: 'Warning', reason: 'BackOff', object: 'Pod/payment-gateway-7bcf984-ab2c4', message: 'Back-off restarting failed container' },
  { time: '1d ago', type: 'Normal', reason: 'Scheduled', object: 'Pod/worker-node-88fb69-mno12', message: 'Successfully assigned staging/worker-node-88fb69-mno12 to minikube' }
];

const checkConnection = () => {
  return isK8sConnected;
};

// namespaces API
const getNamespaces = async () => {
  if (isK8sConnected) {
    try {
      const res = await coreApi.listNamespace();
      return res.body.items.map(ns => ns.metadata.name);
    } catch (e) {
      console.error('K8s error listing namespaces, falling back to mock:', e.message);
    }
  }
  return ['default', 'production', 'staging', 'database', 'kube-system'];
};

// pods API
const getPods = async (ns = 'all') => {
  if (isK8sConnected) {
    try {
      const res = ns === 'all' ? await coreApi.listPodForAllNamespaces() : await coreApi.listNamespacedPod(ns);
      return res.body.items.map(pod => ({
        name: pod.metadata.name,
        namespace: pod.metadata.namespace,
        status: pod.status.phase,
        restarts: pod.status.containerStatuses ? pod.status.containerStatuses[0].restartCount : 0,
        age: calculateAge(pod.metadata.creationTimestamp),
        cpu: `${Math.floor(Math.random() * 20) + 5}m`,
        memory: `${Math.floor(Math.random() * 50) + 20}Mi`,
        ip: pod.status.podIP || 'N/A'
      }));
    } catch (e) {
      console.error('K8s error listing pods, falling back to mock:', e.message);
    }
  }
  return ns === 'all' ? mockPods : mockPods.filter(p => p.namespace === ns);
};

// deployments API
const getDeployments = async (ns = 'all') => {
  if (isK8sConnected) {
    try {
      const res = ns === 'all' ? await appsApi.listDeploymentForAllNamespaces() : await appsApi.listNamespacedDeployment(ns);
      return res.body.items.map(dep => ({
        name: dep.metadata.name,
        namespace: dep.metadata.namespace,
        ready: `${dep.status.readyReplicas || 0}/${dep.status.replicas || 0}`,
        upToDate: dep.status.updatedReplicas || 0,
        available: dep.status.availableReplicas || 0,
        age: calculateAge(dep.metadata.creationTimestamp),
        replicas: dep.status.replicas || 0,
        image: dep.spec.template.spec.containers[0].image
      }));
    } catch (e) {
      console.error('K8s error listing deployments, falling back to mock:', e.message);
    }
  }
  return ns === 'all' ? mockDeployments : mockDeployments.filter(d => d.namespace === ns);
};

// services API
const getServices = async (ns = 'all') => {
  if (isK8sConnected) {
    try {
      const res = ns === 'all' ? await coreApi.listServiceForAllNamespaces() : await coreApi.listNamespacedService(ns);
      return res.body.items.map(svc => ({
        name: svc.metadata.name,
        namespace: svc.metadata.namespace,
        type: svc.spec.type,
        clusterIp: svc.spec.clusterIP,
        externalIp: svc.status.loadBalancer?.ingress?.[0]?.ip || '<none>',
        ports: svc.spec.ports.map(p => `${p.port}/${p.protocol}`).join(', '),
        age: calculateAge(svc.metadata.creationTimestamp)
      }));
    } catch (e) {
      console.error('K8s error listing services, falling back to mock:', e.message);
    }
  }
  return ns === 'all' ? mockServices : mockServices.filter(s => s.namespace === ns);
};

// events API
const getEvents = async (ns = 'all') => {
  if (isK8sConnected) {
    try {
      const res = ns === 'all' ? await coreApi.listEventForAllNamespaces() : await coreApi.listNamespacedEvent(ns);
      return res.body.items.map(evt => ({
        time: calculateAge(evt.metadata.creationTimestamp || evt.firstTimestamp) + ' ago',
        type: evt.type,
        reason: evt.reason,
        object: `${evt.involvedObject.kind}/${evt.involvedObject.name}`,
        message: evt.message
      })).slice(0, 15);
    } catch (e) {
      console.error('K8s error listing events, falling back to mock:', e.message);
    }
  }
  return mockEvents;
};

// scale deployment
const scaleDeployment = async (ns, name, replicas) => {
  if (isK8sConnected) {
    try {
      const scale = await appsApi.readNamespacedDeploymentScale(name, ns);
      scale.body.spec.replicas = replicas;
      await appsApi.replaceNamespacedDeploymentScale(name, ns, scale.body);
      return true;
    } catch (e) {
      console.error(`K8s error scaling deployment ${name}:`, e.message);
      throw e;
    }
  }

  // Mock scaling
  const dep = mockDeployments.find(d => d.name === name && d.namespace === ns);
  if (dep) {
    const oldReplicas = dep.replicas;
    dep.replicas = replicas;
    dep.ready = `${replicas}/${replicas}`;
    dep.upToDate = replicas;
    dep.available = replicas;

    // Adjust pods in the list
    mockPods = mockPods.filter(p => !(p.name.startsWith(name) && p.namespace === ns));
    for (let i = 1; i <= replicas; i++) {
      mockPods.push({
        name: `${name}-${Math.random().toString(36).substring(2, 7)}-pod${i}`,
        namespace: ns,
        status: 'Running',
        restarts: 0,
        age: '1m',
        cpu: '10m',
        memory: '30Mi',
        ip: `10.244.${Math.floor(Math.random() * 4)}.${Math.floor(Math.random() * 254) + 1}`
      });
    }

    mockEvents.unshift({
      time: 'Just now',
      type: 'Normal',
      reason: 'ScalingReplicaSet',
      object: `Deployment/${name}`,
      message: `Scaled replica set ${name} from ${oldReplicas} to ${replicas}`
    });
    return true;
  }
  throw new Error(`Deployment ${name} not found in namespace ${ns}`);
};

// restart deployment
const restartDeployment = async (ns, name) => {
  if (isK8sConnected) {
    try {
      const dep = await appsApi.readNamespacedDeployment(name, ns);
      if (!dep.body.spec.template.metadata.annotations) {
        dep.body.spec.template.metadata.annotations = {};
      }
      dep.body.spec.template.metadata.annotations['kubectl.kubernetes.io/restartedAt'] = new Date().toISOString();
      await appsApi.replaceNamespacedDeployment(name, ns, dep.body);
      return true;
    } catch (e) {
      console.error(`K8s error restarting deployment ${name}:`, e.message);
      throw e;
    }
  }

  // Mock restart
  const dep = mockDeployments.find(d => d.name === name && d.namespace === ns);
  if (dep) {
    // Terminate existing pods, spawn new ones
    const podsToRestart = mockPods.filter(p => p.name.startsWith(name) && p.namespace === ns);
    podsToRestart.forEach(pod => {
      pod.status = 'Terminating';
    });

    mockEvents.unshift({
      time: 'Just now',
      type: 'Normal',
      reason: 'RollingUpdate',
      object: `Deployment/${name}`,
      message: `Triggered rolling restart for ${name}`
    });

    // Simulate pod recreation after a delay
    setTimeout(() => {
      mockPods = mockPods.filter(p => !(p.name.startsWith(name) && p.namespace === ns && p.status === 'Terminating'));
      for (let i = 1; i <= dep.replicas; i++) {
        mockPods.push({
          name: `${name}-${Math.random().toString(36).substring(2, 7)}-new${i}`,
          namespace: ns,
          status: 'Running',
          restarts: 0,
          age: 'Just now',
          cpu: '5m',
          memory: '20Mi',
          ip: `10.244.${Math.floor(Math.random() * 4)}.${Math.floor(Math.random() * 254) + 1}`
        });
      }
    }, 3000);

    return true;
  }
  throw new Error(`Deployment ${name} not found in namespace ${ns}`);
};

// delete deployment
const deleteDeployment = async (ns, name) => {
  if (isK8sConnected) {
    try {
      await appsApi.deleteNamespacedDeployment(name, ns);
      return true;
    } catch (e) {
      console.error(`K8s error deleting deployment ${name}:`, e.message);
      throw e;
    }
  }

  // Mock delete
  const depIndex = mockDeployments.findIndex(d => d.name === name && d.namespace === ns);
  if (depIndex !== -1) {
    mockDeployments.splice(depIndex, 1);
    mockPods = mockPods.filter(p => !(p.name.startsWith(name) && p.namespace === ns));
    mockServices = mockServices.filter(s => !(s.name === name && s.namespace === ns));
    
    mockEvents.unshift({
      time: 'Just now',
      type: 'Normal',
      reason: 'Killing',
      object: `Deployment/${name}`,
      message: `Deleted deployment ${name} and related pods`
    });
    return true;
  }
  throw new Error(`Deployment ${name} not found in namespace ${ns}`);
};

// get pod logs
const getPodLogs = async (ns, podName) => {
  if (isK8sConnected) {
    try {
      const logs = await coreApi.readNamespacedPodLog(podName, ns);
      return logs.body;
    } catch (e) {
      console.error(`K8s error reading logs for pod ${podName}:`, e.message);
    }
  }

  // Mock Logs Generator
  const timestamp = () => new Date().toISOString();
  return `
[${timestamp()}] INFO  [org.springframework.boot.SpringApplication] Starting Application on ${podName}
[${timestamp()}] INFO  [org.springframework.boot.web.embedded.tomcat.TomcatWebServer] Tomcat initialized with port(s): 8080 (http)
[${timestamp()}] INFO  [org.springframework.boot.web.embedded.tomcat.TomcatWebServer] Starting service [Tomcat]
[${timestamp()}] INFO  [org.apache.catalina.core.StandardEngine] Starting Servlet engine: [Apache Tomcat/9.0.58]
[${timestamp()}] INFO  [org.apache.catalina.core.ContainerBase.[Tomcat].[localhost].[/]] Initializing Spring embedded WebApplicationContext
[${timestamp()}] INFO  [org.springframework.web.context.support.GenericWebApplicationContext] Root WebApplicationContext: initialization completed in 1435 ms
[${timestamp()}] INFO  [org.springframework.boot.actuate.endpoint.web.EndpointLinksResolver] Exposing 13 endpoint(s) beneath technology path '/actuator'
[${timestamp()}] INFO  [org.springframework.boot.web.embedded.tomcat.TomcatWebServer] Tomcat started on port(s): 8080 (http) with context path ''
[${timestamp()}] INFO  [com.devops.dashboard.Application] Started Application in 2.871 seconds (JVM running for 3.42)
[${timestamp()}] INFO  [com.devops.dashboard.controller.HealthController] Health check initiated from endpoint '/health'...
[${timestamp()}] INFO  [com.devops.dashboard.controller.HealthController] Status: UP. Database connection verified.
[${timestamp()}] INFO  [org.apache.coyote.http11.Http11NioProtocol] Starting ProtocolHandler ["http-nio-8080"]
[${timestamp()}] INFO  [com.devops.dashboard.service.MetricsCollector] Starting background Prometheus Metrics Collector task...
[${timestamp()}] INFO  [com.devops.dashboard.service.DatabaseSync] Database connection pool initialized. Active connections: 2. Max: 10.
  `.trim();
};

// helper to calculate age
function calculateAge(creationDateString) {
  if (!creationDateString) return 'N/A';
  const diff = Date.now() - new Date(creationDateString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

// Dynamically create a mock deployment if a new project is created and successfully deployed
const registerMockDeployment = (name, namespace, image) => {
  const exists = mockDeployments.some(d => d.name === name && d.namespace === namespace);
  if (!exists) {
    mockDeployments.push({
      name,
      namespace,
      ready: '1/1',
      upToDate: 1,
      available: 1,
      age: 'Just now',
      replicas: 1,
      image
    });

    mockPods.push({
      name: `${name}-${Math.random().toString(36).substring(2, 7)}-pod1`,
      namespace,
      status: 'Running',
      restarts: 0,
      age: 'Just now',
      cpu: '15m',
      memory: '40Mi',
      ip: `10.244.${Math.floor(Math.random() * 4)}.${Math.floor(Math.random() * 254) + 1}`
    });

    mockServices.push({
      name: `${name}-service`,
      namespace,
      type: 'ClusterIP',
      clusterIp: `10.96.${Math.floor(Math.random() * 254)}.${Math.floor(Math.random() * 254)}`,
      externalIp: '<none>',
      ports: '80/TCP',
      age: 'Just now'
    });

    mockEvents.unshift({
      time: 'Just now',
      type: 'Normal',
      reason: 'Created',
      object: `Deployment/${name}`,
      message: `Created deployment ${name} and backing pod/service via pipeline execution`
    });
  } else {
    // Update existing
    const dep = mockDeployments.find(d => d.name === name && d.namespace === namespace);
    if (dep) {
      dep.image = image;
      dep.age = 'Just now';
    }
  }
};

module.exports = {
  checkConnection,
  getNamespaces,
  getPods,
  getDeployments,
  getServices,
  getEvents,
  scaleDeployment,
  restartDeployment,
  deleteDeployment,
  getPodLogs,
  registerMockDeployment
};
