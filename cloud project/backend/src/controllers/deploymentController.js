const { Deployment, Project, AuditLog } = require('../models');
const pipelineService = require('../services/pipelineService');

const getDeployments = async (req, res) => {
  try {
    const { projectId } = req.query;
    const where = {};
    if (projectId) {
      where.projectId = projectId;
    }

    const deployments = await Deployment.findAll({
      where,
      include: [{ model: Project, as: 'project', attributes: ['name', 'repoUrl'] }],
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    res.json(deployments);
  } catch (error) {
    console.error('Error fetching deployments:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getDeploymentById = async (req, res) => {
  try {
    const deployment = await Deployment.findByPk(req.params.id, {
      include: [{ model: Project, as: 'project' }]
    });

    if (!deployment) {
      return res.status(404).json({ message: 'Deployment not found' });
    }

    res.json(deployment);
  } catch (error) {
    console.error('Error fetching deployment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const triggerDeployment = async (req, res) => {
  try {
    const { projectId, commitHash, commitMessage, imageTag } = req.body;

    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Set project status to deploying
    project.status = 'deploying';
    await project.save();

    // Create unique image tag and mock git commit details if not provided
    const cleanCommitHash = commitHash || Math.random().toString(16).substring(2, 10) + Math.random().toString(16).substring(2, 10);
    const cleanCommitMessage = commitMessage || `Triggered manual build/deploy via dashboard`;
    const cleanImageTag = imageTag || `v${Math.floor(Date.now() / 100000) % 10000}`;

    const deployment = await Deployment.create({
      projectId,
      commitHash: cleanCommitHash,
      commitMessage: cleanCommitMessage,
      imageTag: cleanImageTag,
      status: 'pending',
      logs: 'Initializing deployment queue...',
      userId: req.user.id
    });

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'DEPLOYMENT_TRIGGERED',
      details: `Triggered deployment ${deployment.id} for project '${project.name}' (commit: ${cleanCommitHash.substring(0, 7)})`
    });

    // Run pipeline asynchronously
    pipelineService.runPipeline(deployment.id, req.user.id);

    res.status(201).json(deployment);
  } catch (error) {
    console.error('Error triggering deployment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const rollbackDeployment = async (req, res) => {
  try {
    const targetDeploymentId = req.params.id;
    const sourceDeployment = await Deployment.findByPk(targetDeploymentId, {
      include: [{ model: Project, as: 'project' }]
    });

    if (!sourceDeployment) {
      return res.status(404).json({ message: 'Deployment source not found' });
    }

    const project = sourceDeployment.project;
    project.status = 'deploying';
    await project.save();

    // Create a new rollback deployment
    const rollbackDeployment = await Deployment.create({
      projectId: project.id,
      commitHash: sourceDeployment.commitHash,
      commitMessage: `ROLLBACK to [${sourceDeployment.commitHash.substring(0, 7)}] - Originally: ${sourceDeployment.commitMessage}`,
      imageTag: sourceDeployment.imageTag,
      status: 'pending',
      logs: `Initiating rollback to image version: ${sourceDeployment.imageTag}...`,
      userId: req.user.id,
      rollbackFrom: sourceDeployment.id
    });

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'DEPLOYMENT_ROLLBACK',
      details: `Initiated rollback deployment ${rollbackDeployment.id} to image tag '${sourceDeployment.imageTag}'`
    });

    // Run pipeline asynchronously
    pipelineService.runPipeline(rollbackDeployment.id, req.user.id);

    res.status(201).json(rollbackDeployment);
  } catch (error) {
    console.error('Error rolling back deployment:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Returns metadata for report generation (downloadable PDF on client side)
const getDeploymentReport = async (req, res) => {
  try {
    const deployment = await Deployment.findByPk(req.params.id, {
      include: [{ model: Project, as: 'project' }]
    });

    if (!deployment) {
      return res.status(404).json({ message: 'Deployment not found' });
    }

    const auditLogs = await AuditLog.findAll({
      where: { details: { [require('sequelize').Op.like]: `%${deployment.id}%` } }
    });

    res.json({
      title: `Deployment Audit Summary Report`,
      deploymentId: deployment.id,
      projectName: deployment.project.name,
      repository: deployment.project.repoUrl,
      branch: deployment.project.branch,
      commitHash: deployment.commitHash,
      commitMessage: deployment.commitMessage,
      imageTag: deployment.imageTag,
      status: deployment.status,
      timestamp: deployment.createdAt,
      completionTimestamp: deployment.updatedAt,
      triggeredBy: deployment.userId || 'System (Git Push)',
      auditLogs,
      environment: 'Kubernetes Production Cluster',
      helmRelease: deployment.project.name.toLowerCase()
    });
  } catch (error) {
    console.error('Error generating report metadata:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getDeployments,
  getDeploymentById,
  triggerDeployment,
  rollbackDeployment,
  getDeploymentReport
};
