const jwt = require('jsonwebtoken');
const { User, AuditLog } = require('../models');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'devops_dashboard_secret_key', {
    expiresIn: '30d'
  });
};

const register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    const userExists = await User.findOne({ where: { username } });
    const emailExists = await User.findOne({ where: { email } });

    if (userExists || emailExists) {
      return res.status(400).json({ message: 'User or email already exists' });
    }

    const user = await User.create({
      username,
      email,
      password,
      role: role || 'developer' // Fallback to developer
    });

    // Create Audit Log
    await AuditLog.create({
      userId: user.id,
      action: 'USER_REGISTERED',
      details: `User ${user.username} registered with role ${user.role}.`
    });

    res.status(201).json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      token: generateToken(user.id)
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    const user = await User.findOne({ where: { username } });

    if (user && (await user.comparePassword(password))) {
      // Create Audit Log
      await AuditLog.create({
        userId: user.id,
        action: 'USER_LOGIN',
        details: `User ${user.username} logged in successfully.`
      });

      return res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        token: generateToken(user.id)
      });
    } else {
      return res.status(401).json({ message: 'Invalid username or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getMe = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] }
    });
    res.json(user);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  getMe
};
