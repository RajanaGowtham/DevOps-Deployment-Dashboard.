const { User, AuditLog } = require('../models');

const getUsers = async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createUser = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    const exists = await User.findOne({ where: { username } });
    if (exists) {
      return res.status(400).json({ message: 'Username is already taken' });
    }

    const emailExists = await User.findOne({ where: { email } });
    if (emailExists) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    const user = await User.create({
      username,
      email,
      password,
      role
    });

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'ADMIN_CREATE_USER',
      details: `Admin created user '${user.username}' with role '${user.role}'`
    });

    res.status(201).json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    console.error('Error creating user by admin:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateUser = async (req, res) => {
  try {
    const { username, email, role, password } = req.body;
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (username) user.username = username;
    if (email) user.email = email;
    if (role) user.role = role;
    if (password) user.password = password; // triggers beforeUpdate hashing hook

    await user.save();

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'ADMIN_UPDATE_USER',
      details: `Admin modified details for user '${user.username}'`
    });

    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    });
  } catch (error) {
    console.error('Error updating user by admin:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const deleteUser = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.id === req.user.id) {
      return res.status(400).json({ message: 'You cannot delete your own account' });
    }

    await user.destroy();

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'ADMIN_DELETE_USER',
      details: `Admin deleted user account: '${user.username}'`
    });

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user by admin:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.findAll({
      include: [{ model: User, as: 'user', attributes: ['username', 'role'] }],
      order: [['createdAt', 'DESC']],
      limit: 100
    });
    res.json(logs);
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getAuditLogs
};
