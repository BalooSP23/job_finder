const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const jobSearch = require('../services/jobSearch');

// Search jobs
router.get('/search', async (req, res) => {
  try {
    const { q, country, category, page } = req.query;
    const results = await jobSearch.search({
      query: q || '',
      country: country || 'all',
      category: category || 'all',
      page: parseInt(page) || 1
    });
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get suggested searches for aviation/helicopter roles
router.get('/suggestions', (req, res) => {
  res.json(jobSearch.getSuggestions());
});

// Get job board links
router.get('/boards', (req, res) => {
  res.json(jobSearch.getJobBoards());
});

// Save a job
router.post('/save', (req, res) => {
  try {
    const job = req.body;
    job.savedId = uuidv4();
    job.savedDate = new Date().toISOString();
    job.status = 'saved'; // saved, applied, interview, rejected, offer

    const dataPath = path.join(__dirname, '..', 'data', 'saved-jobs.json');
    let saved = [];
    if (fs.existsSync(dataPath)) {
      saved = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
    }
    saved.push(job);
    fs.writeFileSync(dataPath, JSON.stringify(saved, null, 2));
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get saved jobs
router.get('/saved', (req, res) => {
  const dataPath = path.join(__dirname, '..', 'data', 'saved-jobs.json');
  if (!fs.existsSync(dataPath)) return res.json([]);
  const saved = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  res.json(saved);
});

// Update saved job status
router.patch('/saved/:id', (req, res) => {
  const dataPath = path.join(__dirname, '..', 'data', 'saved-jobs.json');
  if (!fs.existsSync(dataPath)) return res.status(404).json({ error: 'Not found' });

  let saved = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  const idx = saved.findIndex(j => j.savedId === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });

  Object.assign(saved[idx], req.body);
  fs.writeFileSync(dataPath, JSON.stringify(saved, null, 2));
  res.json({ success: true, job: saved[idx] });
});

// Delete saved job
router.delete('/saved/:id', (req, res) => {
  const dataPath = path.join(__dirname, '..', 'data', 'saved-jobs.json');
  if (!fs.existsSync(dataPath)) return res.status(404).json({ error: 'Not found' });

  let saved = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  saved = saved.filter(j => j.savedId !== req.params.id);
  fs.writeFileSync(dataPath, JSON.stringify(saved, null, 2));
  res.json({ success: true });
});

module.exports = router;
