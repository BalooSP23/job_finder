const fs = require('fs');
const path = require('path');

// Keywords relevant to helicopter operations / chef de piste roles
const AVIATION_KEYWORDS = {
  technical: [
    'hélicoptère', 'helicopter', 'aéronef', 'aircraft', 'flotte', 'fleet',
    'maintenance', 'navigabilité', 'airworthiness', 'PART-145', 'PART-M',
    'EASA', 'OFAC', 'DGAC', 'FOCA', 'JAR', 'FAR',
    'hélistation', 'héliport', 'helipad', 'piste', 'tarmac',
    'avitaillement', 'fuel', 'kérosène', 'JET-A1',
    'sécurité aérienne', 'flight safety', 'SMS', 'SGS',
    'turbine', 'rotor', 'EC135', 'EC145', 'H125', 'H130', 'H145', 'H160',
    'AS350', 'AS355', 'AW139', 'AW169', 'Bell', 'Airbus Helicopters',
    'Leonardo', 'Safran', 'Turbomeca', 'Pratt & Whitney',
    'ops hélicoptères', 'opérations aériennes', 'vol', 'flight ops',
    'HLO', 'Helicopter Landing Officer', 'marshalling',
    'métrologie', 'outillage', 'tooling', 'GSE', 'ground support',
    'documentation technique', 'ATA', 'SB', 'AD', 'CN',
    'CAMO', 'Part-CAMO', 'suivi de navigabilité',
    'devis', 'chiffrage', 'planification maintenance'
  ],
  management: [
    'gestion de flotte', 'fleet management', 'planification', 'planning',
    'coordination', 'équipe', 'team', 'management', 'supervision',
    'budget', 'reporting', 'KPI', 'indicateurs', 'amélioration continue',
    'lean', 'qualité', 'quality', 'audit', 'conformité', 'compliance',
    'réglementation', 'regulation', 'procédures', 'procedures',
    'formation', 'training', 'habilitation', 'certification',
    'logistique', 'logistics', 'approvisionnement', 'supply chain',
    'sous-traitance', 'contractors', 'fournisseurs', 'suppliers'
  ],
  soft: [
    'rigueur', 'autonomie', 'réactivité', 'adaptabilité',
    'communication', 'leadership', 'organisation', 'polyvalence',
    'travail en équipe', 'teamwork', 'résolution de problèmes',
    'problem solving', 'prise de décision', 'decision making',
    'environnement multiculturel', 'international', 'expatriation',
    'bilingue', 'bilingual', 'anglais', 'english', 'arabe', 'arabic'
  ]
};

const SECTION_PATTERNS = {
  experience: /exp[ée]rience|employment|work history|parcours/i,
  education: /formation|education|[ée]tudes|diplôme|qualification/i,
  skills: /comp[ée]tence|skills|aptitude|savoir-faire/i,
  certifications: /certification|habilitation|licence|brevet|agr[ée]ment/i,
  languages: /langue|language/i,
  summary: /profil|summary|r[ée]sum[ée]|objectif|about/i,
  contact: /contact|coordonn[ée]e|adresse|email|t[ée]l/i
};

async function analyze(filePath, originalName) {
  let text = '';

  const ext = path.extname(originalName).toLowerCase();
  if (ext === '.pdf') {
    try {
      const pdfParse = require('pdf-parse');
      const buffer = fs.readFileSync(filePath);
      const data = await pdfParse(buffer);
      text = data.text;
    } catch {
      text = '[Impossible de lire le PDF - veuillez vérifier le fichier]';
    }
  } else if (ext === '.txt') {
    text = fs.readFileSync(filePath, 'utf-8');
  } else {
    text = '[Format DOC/DOCX détecté - pour une meilleure analyse, convertissez en PDF]';
  }

  const analysis = {
    rawText: text,
    sections: detectSections(text),
    keywords: analyzeKeywords(text),
    score: 0,
    suggestions: [],
    strengths: [],
    improvements: []
  };

  // Compute score and suggestions
  computeScore(analysis);
  generateSuggestions(analysis);

  return analysis;
}

function detectSections(text) {
  const found = {};
  for (const [section, pattern] of Object.entries(SECTION_PATTERNS)) {
    found[section] = pattern.test(text);
  }
  return found;
}

function analyzeKeywords(text) {
  const textLower = text.toLowerCase();
  const found = { technical: [], management: [], soft: [] };
  const missing = { technical: [], management: [], soft: [] };

  for (const [category, keywords] of Object.entries(AVIATION_KEYWORDS)) {
    for (const kw of keywords) {
      if (textLower.includes(kw.toLowerCase())) {
        found[category].push(kw);
      } else {
        missing[category].push(kw);
      }
    }
  }

  return { found, missing };
}

function computeScore(analysis) {
  let score = 0;
  const maxScore = 100;

  // Section completeness (30 points)
  const sectionCount = Object.values(analysis.sections).filter(Boolean).length;
  score += Math.round((sectionCount / Object.keys(SECTION_PATTERNS).length) * 30);

  // Technical keywords (25 points)
  const techFound = analysis.keywords.found.technical.length;
  const techTotal = AVIATION_KEYWORDS.technical.length;
  score += Math.round((Math.min(techFound / 10, 1)) * 25);

  // Management keywords (20 points)
  const mgmtFound = analysis.keywords.found.management.length;
  score += Math.round((Math.min(mgmtFound / 8, 1)) * 20);

  // Soft skills (15 points)
  const softFound = analysis.keywords.found.soft.length;
  score += Math.round((Math.min(softFound / 5, 1)) * 15);

  // Text length / completeness (10 points)
  const wordCount = analysis.rawText.split(/\s+/).length;
  if (wordCount > 300) score += 10;
  else if (wordCount > 150) score += 5;
  else if (wordCount > 50) score += 2;

  analysis.score = Math.min(score, maxScore);
}

function generateSuggestions(analysis) {
  const { sections, keywords, score } = analysis;

  // Strengths
  if (keywords.found.technical.length > 5) {
    analysis.strengths.push('Bon vocabulaire technique aéronautique');
  }
  if (keywords.found.management.length > 3) {
    analysis.strengths.push('Compétences de management bien mises en avant');
  }
  if (sections.experience) {
    analysis.strengths.push('Section expérience professionnelle présente');
  }
  if (sections.certifications) {
    analysis.strengths.push('Certifications mentionnées');
  }

  // Improvements
  if (!sections.summary) {
    analysis.improvements.push({
      priority: 'haute',
      text: 'Ajoutez un résumé professionnel en haut du CV - c\'est la première chose que les recruteurs lisent'
    });
  }
  if (!sections.certifications) {
    analysis.improvements.push({
      priority: 'haute',
      text: 'Créez une section dédiée aux certifications (EASA, PART-145, etc.) - c\'est essentiel dans l\'aéronautique'
    });
  }
  if (keywords.found.technical.length < 5) {
    analysis.improvements.push({
      priority: 'haute',
      text: 'Enrichissez le vocabulaire technique : mentionnez les types d\'hélicoptères, les normes EASA, la navigabilité'
    });
  }
  if (!sections.languages) {
    analysis.improvements.push({
      priority: 'moyenne',
      text: 'Ajoutez une section langues - le bilinguisme FR/EN est très valorisé en Suisse'
    });
  }
  if (keywords.found.management.length < 3) {
    analysis.improvements.push({
      priority: 'moyenne',
      text: 'Mettez davantage en avant vos compétences de gestion : coordination d\'équipe, budget, planification'
    });
  }
  if (keywords.found.soft.length < 3) {
    analysis.improvements.push({
      priority: 'basse',
      text: 'Ajoutez des soft skills : adaptabilité, rigueur, environnement international/multiculturel'
    });
  }

  // Switzerland-specific suggestions
  analysis.suggestions.push({
    category: 'Suisse',
    items: [
      'Mentionnez votre permis de travail ou votre éligibilité (permis B, L, G)',
      'Précisez votre disponibilité pour la Suisse romande vs. alémanique',
      'Indiquez si vous avez des connaissances en allemand (très apprécié)',
      'Le CV suisse fait généralement 2-3 pages avec photo',
      'Mentionnez vos prétentions salariales si demandé (marché suisse = salaires élevés)',
      'Adaptez les intitulés de poste : "Responsable opérations héliportées", "Chef d\'exploitation hélicoptère"'
    ]
  });

  analysis.suggestions.push({
    category: 'France',
    items: [
      'Format CV français : 1-2 pages, photo optionnelle',
      'Mentionnez votre expérience avec la DGAC si applicable',
      'Précisez votre zone de mobilité géographique',
      'Valorisez l\'expérience internationale au Qatar',
      'Adaptez les intitulés : "Chef de piste", "Responsable d\'hélistation", "Coordinateur opérations aériennes"'
    ]
  });

  // Keyword suggestions to add
  const topMissing = keywords.missing.technical.slice(0, 10);
  if (topMissing.length > 0) {
    analysis.suggestions.push({
      category: 'Mots-clés à ajouter',
      items: topMissing.map(kw => `Envisagez d'ajouter "${kw}" si pertinent pour votre expérience`)
    });
  }
}

module.exports = { analyze, AVIATION_KEYWORDS };
