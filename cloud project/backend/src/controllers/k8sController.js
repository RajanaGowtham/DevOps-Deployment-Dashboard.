const k8sService = require('../services/k8sService');
const { AuditLog } = require('../models');

const getConnectionStatus = (req, res) => {
  res.json({
    connected: k8sService.checkConnection(),
    mode: k8sService.checkConnection() ? 'cluster' : 'simulation'
  });
};

const getNamespaces = async (req, res) => {
  try {
    const namespaces = await k8sService.getNamespaces();
    res.json(namespaces);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching namespaces', error: error.message });
  }
};

const getPods = async (req, res) => {
  try {
    const namespace = req.query.namespace || 'all';
    const pods = await k8sService.getPods(namespace);
    res.json(pods);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pods', error: error.message });
  }
};

const getDeployments = async (req, res) => {
  try {
    const namespace = req.query.namespace || 'all';
    const deployments = await k8sService.getDeployments(namespace);
    res.json(deployments);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching deployments', error: error.message });
  }
};

const getServices = async (req, res) => {
  try {
    const namespace = req.query.namespace || 'all';
    const services = await k8sService.getServices(namespace);
    res.json(services);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching services', error: error.message });
  }
};

const getEvents = async (req, res) => {
  try {
    const namespace = req.query.namespace || 'all';
    const events = await k8sService.getEvents(namespace);
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching events', error: error.message });
  }
};

const scaleDeployment = async (req, res) => {
  try {
    const { namespace, name, replicas } = req.body;
    if (replicas === undefined || replicas < 0 || replicas > 10) {
      return res.status(400).json({ message: 'Invalid replica count. Range: 0 to 10.' });
    }

    await k8sService.scaleDeployment(namespace, name, replicas);

    // Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'K8S_SCALE_DEPLOYMENT',
      details: `Scaled deployment '${name}' in namespace '${namespace}' to ${replicas} replicas.`
    });

    res.json({ message: `Successfully requested scaling deployment ${name} to ${replicas}` });
  } catch (error) {
    res.status(500).json({ message: 'Error scaling deployment', error: error.message });
  }
};

const restartDeployment = async (req, res) => {
  try {
    const { namespace, name } = req.body;

    await k8sService.restartDeployment(namespace, name);

    // Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'K8S_RESTART_DEPLOYMENT',
      details: `Restarted deployment '${name}' in namespace '${namespace}'.`
    });

    res.json({ message: `Successfully requested rollout restart for ${name}` });
  } catch (error) {
    res.status(500).json({ message: 'Error restarting deployment', error: error.message });
  }
};

const deleteDeployment = async (req, res) => {
  try {
    const { namespace, name } = req.query;

    await k8sService.deleteDeployment(namespace, name);

    // Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'K8S_DELETE_DEPLOYMENT',
      details: `Deleted deployment '${name}' in namespace '${namespace}'.`
    });

    res.json({ message: `Successfully requested deletion of deployment ${name}` });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting deployment', error: error.message });
  }
};

const getPodLogs = async (req, res) => {
  try {
    const { namespace, podName } = req.query;
    const logs = await k8sService.getPodLogs(namespace, podName);
    res.json({ logs });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pod logs', error: error.message });
  }
};

module.exports = {
  getConnectionStatus,
  getNamespaces,
  getPods,
  getDeployments,
  getServices,
  getEvents,
  scaleDeployment,
  restartDeployment,
  deleteDeployment,
  getPodLogs
};
