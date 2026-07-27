const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Deployment = sequelize.define('Deployment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  projectId: {
    type: DataTypes.UUID,
    allowNull: false
  },
  commitHash: {
    type: DataTypes.STRING,
    allowNull: false
  },
  commitMessage: {
    type: DataTypes.STRING,
    allowNull: true
  },
  imageTag: {
    type: DataTypes.STRING,
    allowNull: false
  },
  status: {
    type: DataTypes.ENUM('pending', 'building', 'testing', 'deploying', 'success', 'failed', 'rolled_back'),
    defaultValue: 'pending'
  },
  logs: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  userId: {
    type: DataTypes.UUID,
    allowNull: true
  },
  rollbackFrom: {
    type: DataTypes.UUID,
    allowNull: true
  }
});

module.exports = Deployment;
