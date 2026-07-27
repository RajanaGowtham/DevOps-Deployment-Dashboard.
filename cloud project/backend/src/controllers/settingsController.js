const { Setting, AuditLog } = require('../models');

const getSettings = async (req, res) => {
  try {
    const settingsList = await Setting.findAll();
    const settings = {};
    settingsList.forEach(s => {
      try {
        settings[s.key] = JSON.parse(s.value);
      } catch {
        settings[s.key] = s.value;
      }
    });

    // Ensure we have defaults if empty
    if (!settings.slackWebhook) settings.slackWebhook = '';
    if (!settings.discordWebhook) settings.discordWebhook = '';
    if (!settings.emailNotifications) settings.emailNotifications = false;
    if (!settings.alertEmailAddress) settings.alertEmailAddress = '';
    if (!settings.registryUrl) settings.registryUrl = 'devops-registry.local';
    
    res.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateSettings = async (req, res) => {
  try {
    const settingsData = req.body;
    
    for (const [key, value] of Object.entries(settingsData)) {
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      await Setting.upsert({
        key,
        value: stringValue
      });
    }

    // Create Audit Log
    await AuditLog.create({
      userId: req.user.id,
      action: 'SETTINGS_UPDATED',
      details: `Global system configurations were updated: ${Object.keys(settingsData).join(', ')}`
    });

    res.json({ message: 'Settings updated successfully' });
  } catch (error) {
    console.error('Error updating settings:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getSettings,
  updateSettings
};
