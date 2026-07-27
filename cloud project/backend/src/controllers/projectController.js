const { Project, Deployment, AuditLog } = require('../models');

const getProjects = async (req, res) => {
  try {
    const projects = await Project.findAll({
      order: [['createdAt', 'DESC']]
    });
    res.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getProjectById = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id, {
      include: [{ model: Deployment, as: 'deployments', limit: 10, order: [['createdAt', 'DESC']] }]
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json(project);
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createProject = async (req, res) => {
  try {
    const { name, repoUrl, branch, dockerfilePath, helmPath } = req.body;

    const exists = await Project.findOne({ where: { name } });
    if (exists) {
      return res.status(400).json({ message: 'Project with this name already exists' });
    }

    const project = await Project.create({
      name,
      repoUrl,
      branch: branch || 'main',
      dockerfilePath: dockerfilePath || './Dockerfile',
      helmPath: helmPath || './helm'
    });

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'PROJECT_CREATED',
      details: `Project '${project.name}' created with repository: ${project.repoUrl}`
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteProject = async (req, res) => {
  try {
    const project = await Project.findByPk(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await project.destroy();

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'PROJECT_DELETED',
      details: `Project '${project.name}' deleted.`
    });

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getProjects,
  getProjectById,
  createProject,
  deleteProject
};
