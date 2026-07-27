const sequelize = require('../config/db');
const User = require('./User');
const Project = require('./Project');
const Deployment = require('./Deployment');
const AuditLog = require('./AuditLog');
const Setting = require('./Setting');

// Set up associations
Project.hasMany(Deployment, { foreignKey: 'projectId', as: 'deployments', onDelete: 'CASCADE' });
Deployment.belongsTo(Project, { foreignKey: 'projectId', as: 'project' });

User.hasMany(Deployment, { foreignKey: 'userId', as: 'deployments', onDelete: 'SET NULL' });
Deployment.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs', onDelete: 'SET NULL' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  sequelize,
  User,
  Project,
  Deployment,
  AuditLog,
  Setting
};
