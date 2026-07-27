const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Project = sequelize.define('Project', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  repoUrl: {
    type: DataTypes.STRING,
    allowNull: false
  },
  branch: {
    type: DataTypes.STRING,
    defaultValue: 'main'
  },
  dockerfilePath: {
    type: DataTypes.STRING,
    defaultValue: './Dockerfile'
  },
  helmPath: {
    type: DataTypes.STRING,
    defaultValue: './helm'
  },
  activeDeploymentId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('idle', 'deploying', 'healthy', 'unhealthy', 'failed'),
    defaultValue: 'idle'
  }
});

module.exports = Project;
