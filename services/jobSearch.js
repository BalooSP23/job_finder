const https = require('https');
const http = require('http');

// Aviation/helicopter specific job search terms
const SEARCH_TERMS = {
  primary: [
    'chef de piste hélicoptère',
    'responsable hélistation',
    'helicopter operations manager',
    'helicopter fleet manager',
    'responsable opérations héliportées',
    'ground operations aviation',
    'HLO helicopter landing officer',
    'chef exploitation hélicoptère'
  ],
  secondary: [
    'technicien aéronautique hélicoptère',
    'responsable maintenance hélicoptère',
    'CAMO manager helicopter',
    'responsable navigabilité',
    'airworthiness manager',
    'aviation safety manager',
    'responsable piste aérodrome',
    'coordinateur opérations aériennes',
    'flight operations coordinator',
    'base maintenance manager aviation'
  ],
  broader: [
    'aéronautique hélicoptère',
    'aviation maintenance',
    'helicopter technician',
    'PART-145 maintenance',
    'gestionnaire flotte aérienne',
    'sécurité aérienne',
    'transport aérien hélicoptère'
  ]
};

// Job boards configuration
const JOB_BOARDS = {
  switzerland: [
    {
      name: 'jobs.ch',
      url: 'https://www.jobs.ch/en/vacancies/',
      searchUrl: 'https://www.jobs.ch/en/vacancies/?term={query}',
      description: 'Premier site d\'emploi en Suisse',
      type: 'general'
    },
    {
      name: 'JobScout24',
      url: 'https://www.jobscout24.ch/',
      searchUrl: 'https://www.jobscout24.ch/en/jobs/?what={query}',
      description: 'Grand portail d\'emploi suisse',
      type: 'general'
    },
    {
      name: 'Indeed Suisse',
      url: 'https://ch.indeed.com/',
      searchUrl: 'https://ch.indeed.com/jobs?q={query}&l=Suisse',
      description: 'Indeed pour la Suisse',
      type: 'general'
    },
    {
      name: 'LinkedIn Suisse',
      url: 'https://www.linkedin.com/jobs/',
      searchUrl: 'https://www.linkedin.com/jobs/search/?keywords={query}&location=Switzerland',
      description: 'Réseau professionnel n°1',
      type: 'professional'
    },
    {
      name: 'REGA (Garde aérienne suisse)',
      url: 'https://www.rega.ch/en/about-us/jobs',
      searchUrl: 'https://www.rega.ch/en/about-us/jobs',
      description: 'Sauvetage aérien suisse - emplois directs',
      type: 'aviation_direct'
    },
    {
      name: 'Air Zermatt',
      url: 'https://www.air-zermatt.ch/',
      searchUrl: 'https://www.air-zermatt.ch/jobs',
      description: 'Compagnie hélicoptère suisse - Valais',
      type: 'aviation_direct'
    },
    {
      name: 'Air Glaciers',
      url: 'https://www.air-glaciers.ch/',
      searchUrl: 'https://www.air-glaciers.ch/emploi',
      description: 'Compagnie hélicoptère suisse',
      type: 'aviation_direct'
    },
    {
      name: 'Heli Bernina',
      url: 'https://www.helibernina.ch/',
      searchUrl: 'https://www.helibernina.ch/',
      description: 'Compagnie hélicoptère Grisons',
      type: 'aviation_direct'
    },
    {
      name: 'Swiss Helicopter',
      url: 'https://www.swisshelicopter.ch/',
      searchUrl: 'https://www.swisshelicopter.ch/karriere',
      description: 'Plus grande compagnie hélicoptère privée de Suisse',
      type: 'aviation_direct'
    },
    {
      name: 'Pilatus Aircraft',
      url: 'https://www.pilatus-aircraft.com/en/career',
      searchUrl: 'https://www.pilatus-aircraft.com/en/career',
      description: 'Constructeur aéronautique suisse',
      type: 'aviation_direct'
    },
    {
      name: 'RUAG',
      url: 'https://www.ruag.com/en/careers',
      searchUrl: 'https://www.ruag.com/en/careers',
      description: 'Maintenance et technologie aéronautique/défense',
      type: 'aviation_direct'
    },
    {
      name: 'FOCA (Office fédéral aviation civile)',
      url: 'https://www.bazl.admin.ch/',
      searchUrl: 'https://www.stelle.admin.ch/',
      description: 'Emplois dans l\'administration fédérale aviation',
      type: 'government'
    }
  ],
  france: [
    {
      name: 'Indeed France',
      url: 'https://www.indeed.fr/',
      searchUrl: 'https://www.indeed.fr/emplois?q={query}',
      description: 'Premier site d\'emploi en France',
      type: 'general'
    },
    {
      name: 'France Travail',
      url: 'https://www.francetravail.fr/',
      searchUrl: 'https://candidat.francetravail.fr/offres/recherche?motsCles={query}',
      description: 'Service public de l\'emploi (ex-Pôle Emploi)',
      type: 'government'
    },
    {
      name: 'LinkedIn France',
      url: 'https://www.linkedin.com/jobs/',
      searchUrl: 'https://www.linkedin.com/jobs/search/?keywords={query}&location=France',
      description: 'Réseau professionnel',
      type: 'professional'
    },
    {
      name: 'APEC',
      url: 'https://www.apec.fr/',
      searchUrl: 'https://www.apec.fr/candidat/recherche-emploi.html/emploi?motsCles={query}',
      description: 'Association pour l\'emploi des cadres',
      type: 'cadres'
    },
    {
      name: 'Sécurité Civile (Ministère Intérieur)',
      url: 'https://www.interieur.gouv.fr/Le-ministere/Securite-civile',
      searchUrl: 'https://www.interieur.gouv.fr/Le-ministere/Securite-civile',
      description: 'Hélicoptères de la Sécurité Civile',
      type: 'aviation_direct'
    },
    {
      name: 'Airbus Helicopters',
      url: 'https://www.airbus.com/en/careers',
      searchUrl: 'https://www.airbus.com/en/careers?search={query}',
      description: 'Constructeur hélicoptères - Marignane',
      type: 'aviation_direct'
    },
    {
      name: 'Safran Helicopter Engines',
      url: 'https://www.safran-group.com/fr/emplois',
      searchUrl: 'https://www.safran-group.com/fr/emplois?search={query}',
      description: 'Motoriste hélicoptère - Bordes/Pau',
      type: 'aviation_direct'
    },
    {
      name: 'Héli-Union',
      url: 'https://www.heli-union.com/',
      searchUrl: 'https://www.heli-union.com/carrieres/',
      description: 'Opérateur hélicoptère français',
      type: 'aviation_direct'
    },
    {
      name: 'Babcock MCS France',
      url: 'https://babcockinternational.com/',
      searchUrl: 'https://babcockinternational.com/careers/',
      description: 'Opérations hélicoptères SAR / HEMS France',
      type: 'aviation_direct'
    },
    {
      name: 'Mont Blanc Hélicoptères',
      url: 'https://www.mbh.fr/',
      searchUrl: 'https://www.mbh.fr/',
      description: 'Compagnie hélicoptère Haute-Savoie',
      type: 'aviation_direct'
    },
    {
      name: 'Aerocontact',
      url: 'https://www.aerocontact.com/',
      searchUrl: 'https://www.aerocontact.com/recherche-emploi-aeronautique/?q={query}',
      description: 'Site emploi spécialisé aéronautique',
      type: 'aviation_specialized'
    },
    {
      name: 'AeroEmploi',
      url: 'https://www.aeroemploi.com/',
      searchUrl: 'https://www.aeroemploi.com/',
      description: 'Portail emploi aéronautique',
      type: 'aviation_specialized'
    },
    {
      name: 'Aviation Job Search',
      url: 'https://www.aviationjobsearch.com/',
      searchUrl: 'https://www.aviationjobsearch.com/jobs/?q={query}&country=france',
      description: 'Site international emploi aviation',
      type: 'aviation_specialized'
    }
  ],
  international: [
    {
      name: 'HeliHub Jobs',
      url: 'https://www.helihub.com/jobs/',
      searchUrl: 'https://www.helihub.com/jobs/',
      description: 'Site mondial dédié emplois hélicoptères',
      type: 'aviation_specialized'
    },
    {
      name: 'AvJobs',
      url: 'https://www.avjobs.com/',
      searchUrl: 'https://www.avjobs.com/',
      description: 'Portail emploi aviation international',
      type: 'aviation_specialized'
    },
    {
      name: 'AviationCV',
      url: 'https://www.aviationcv.com/',
      searchUrl: 'https://www.aviationcv.com/aviation-jobs',
      description: 'CV et emplois aviation Europe',
      type: 'aviation_specialized'
    },
    {
      name: 'FlightGlobal Jobs',
      url: 'https://jobs.flightglobal.com/',
      searchUrl: 'https://jobs.flightglobal.com/?q={query}',
      description: 'Offres d\'emploi aviation mondiale',
      type: 'aviation_specialized'
    }
  ]
};

async function search({ query, country, category, page }) {
  // Build search URLs for relevant job boards
  const searchQuery = query || 'helicopter operations';
  const encodedQuery = encodeURIComponent(searchQuery);

  let boards = [];
  if (country === 'ch' || country === 'all') {
    boards = boards.concat(JOB_BOARDS.switzerland);
  }
  if (country === 'fr' || country === 'all') {
    boards = boards.concat(JOB_BOARDS.france);
  }
  if (country === 'all') {
    boards = boards.concat(JOB_BOARDS.international);
  }

  if (category !== 'all') {
    boards = boards.filter(b => b.type === category);
  }

  // Generate direct search links
  const results = boards.map(board => ({
    source: board.name,
    type: board.type,
    description: board.description,
    searchUrl: board.searchUrl.replace('{query}', encodedQuery),
    directUrl: board.url
  }));

  const perPage = 10;
  const start = (page - 1) * perPage;
  const paginated = results.slice(start, start + perPage);

  return {
    total: results.length,
    page,
    perPage,
    results: paginated,
    query: searchQuery,
    allResults: results
  };
}

function getSuggestions() {
  return {
    primary: SEARCH_TERMS.primary.map(term => ({
      term,
      label: term,
      description: 'Recherche directe pour votre profil'
    })),
    secondary: SEARCH_TERMS.secondary.map(term => ({
      term,
      label: term,
      description: 'Postes connexes / évolution possible'
    })),
    broader: SEARCH_TERMS.broader.map(term => ({
      term,
      label: term,
      description: 'Recherche élargie secteur aéronautique'
    }))
  };
}

function getJobBoards() {
  return JOB_BOARDS;
}

module.exports = { search, getSuggestions, getJobBoards, JOB_BOARDS, SEARCH_TERMS };
