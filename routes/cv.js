const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const cvAnalyzer = require('../services/cvAnalyzer');
const cvGenerator = require('../services/cvGenerator');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'uploads'),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `cv-${uuidv4()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Format non supporté. Utilisez PDF, DOC, DOCX ou TXT.'));
    }
  }
});

// Upload CV
router.post('/upload', upload.single('cv'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier envoyé' });
    }

    const filePath = req.file.path;
    const analysis = await cvAnalyzer.analyze(filePath, req.file.originalname);

    // Save CV metadata
    const dataPath = path.join(__dirname, '..', 'data', 'cv.json');
    const cvData = {
      id: uuidv4(),
      originalName: req.file.originalname,
      filePath: req.file.filename,
      uploadDate: new Date().toISOString(),
      analysis
    };

    let cvList = [];
    if (fs.existsSync(dataPath)) {
      cvList = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    }
    cvList.push(cvData);
    fs.writeFileSync(dataPath, JSON.stringify(cvList, null, 2));

    res.json({ success: true, cv: cvData });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all CVs
router.get('/list', (req, res) => {
  const dataPath = path.join(__dirname, '..', 'data', 'cv.json');
  if (!fs.existsSync(dataPath)) {
    return res.json([]);
  }
  const cvList = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  res.json(cvList);
});

// Get CV analysis
router.get('/analysis/:id', (req, res) => {
  const dataPath = path.join(__dirname, '..', 'data', 'cv.json');
  if (!fs.existsSync(dataPath)) {
    return res.status(404).json({ error: 'Aucun CV trouvé' });
  }
  const cvList = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  const cv = cvList.find(c => c.id === req.params.id);
  if (!cv) {
    return res.status(404).json({ error: 'CV non trouvé' });
  }
  res.json(cv);
});

// Generate improved CV
router.post('/generate', async (req, res) => {
  try {
    const { profileData, template } = req.body;
    const pdfBuffer = await cvGenerator.generate(profileData, template || 'modern');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="cv-optimise.pdf"');
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete CV
router.delete('/:id', (req, res) => {
  const dataPath = path.join(__dirname, '..', 'data', 'cv.json');
  if (!fs.existsSync(dataPath)) {
    return res.status(404).json({ error: 'Aucun CV trouvé' });
  }
  let cvList = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  const idx = cvList.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'CV non trouvé' });
  }

  // Delete file
  const filePath = path.join(__dirname, '..', 'uploads', cvList[idx].filePath);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

  cvList.splice(idx, 1);
  fs.writeFileSync(dataPath, JSON.stringify(cvList, null, 2));
  res.json({ success: true });
});

module.exports = router;
