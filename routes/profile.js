const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const DATA_PATH = path.join(__dirname, '..', 'data', 'profile.json');

const defaultProfile = {
  personalInfo: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: 'Qatar',
    targetCountries: ['Suisse', 'France'],
    linkedIn: '',
    photo: null
  },
  title: 'Chef de Piste Hélicoptère',
  summary: '',
  experiences: [],
  education: [],
  skills: {
    technical: [],
    languages: [],
    certifications: [],
    software: []
  },
  preferences: {
    jobTypes: ['CDI', 'CDD'],
    sectors: ['Aviation', 'Aéronautique', 'Défense', 'Transport aérien'],
    minSalary: '',
    maxCommute: '',
    remoteOk: false,
    willingToRelocate: true,
    targetLocations: []
  }
};

// Get profile
router.get('/', (req, res) => {
  if (!fs.existsSync(DATA_PATH)) {
    return res.json(defaultProfile);
  }
  const profile = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
  res.json(profile);
});

// Save/update profile
router.put('/', (req, res) => {
  try {
    const profile = req.body;
    fs.writeFileSync(DATA_PATH, JSON.stringify(profile, null, 2));
    res.json({ success: true, profile });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add experience
router.post('/experience', (req, res) => {
  try {
    let profile = defaultProfile;
    if (fs.existsSync(DATA_PATH)) {
      profile = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
    }
    if (!profile.experiences) profile.experiences = [];
    const exp = {
      id: Date.now().toString(),
      ...req.body
    };
    profile.experiences.unshift(exp);
    fs.writeFileSync(DATA_PATH, JSON.stringify(profile, null, 2));
    res.json({ success: true, experience: exp });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update experience
router.put('/experience/:id', (req, res) => {
  try {
    if (!fs.existsSync(DATA_PATH)) return res.status(404).json({ error: 'Profil non trouvé' });
    const profile = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
    const idx = profile.experiences.findIndex(e => e.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Expérience non trouvée' });
    profile.experiences[idx] = { ...profile.experiences[idx], ...req.body };
    fs.writeFileSync(DATA_PATH, JSON.stringify(profile, null, 2));
    res.json({ success: true, experience: profile.experiences[idx] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete experience
router.delete('/experience/:id', (req, res) => {
  try {
    if (!fs.existsSync(DATA_PATH)) return res.status(404).json({ error: 'Profil non trouvé' });
    const profile = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
    profile.experiences = profile.experiences.filter(e => e.id !== req.params.id);
    fs.writeFileSync(DATA_PATH, JSON.stringify(profile, null, 2));
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add education
router.post('/education', (req, res) => {
  try {
    let profile = defaultProfile;
    if (fs.existsSync(DATA_PATH)) {
      profile = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
    }
    if (!profile.education) profile.education = [];
    const edu = { id: Date.now().toString(), ...req.body };
    profile.education.unshift(edu);
    fs.writeFileSync(DATA_PATH, JSON.stringify(profile, null, 2));
    res.json({ success: true, education: edu });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update skills
router.put('/skills', (req, res) => {
  try {
    let profile = defaultProfile;
    if (fs.existsSync(DATA_PATH)) {
      profile = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));
    }
    profile.skills = { ...profile.skills, ...req.body };
    fs.writeFileSync(DATA_PATH, JSON.stringify(profile, null, 2));
    res.json({ success: true, skills: profile.skills });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
