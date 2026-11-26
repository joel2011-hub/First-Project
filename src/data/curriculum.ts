import type {
  GradeBand,
  GradeLevel,
  QuizAttempt,
  QuizSession,
  RecentTopicEntry,
  SavedWorksheetRecord,
  StudyGuide,
  StudyPlanItem,
  SubjectDefinition,
  SubjectId,
  TopicSuggestion,
  WorksheetDocument,
} from '../types';
import { getGradeBandForGrade } from '../utils/studyLogic';

export const SUBJECTS: SubjectDefinition[] = [
  {
    id: 'biology',
    name: 'Biology',
    shortName: 'Biology',
    category: 'STEM',
    accentColor: 'green',
    description:
      'Cell transport, cellular structure, energetics, genetics, evolution, and ecological systems.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'bio-cell-transport',
        title: 'Cell Transport: Diffusion, Osmosis & Active Transport',
        summary:
          'Compare passive movement across the phospholipid bilayer with ATP-powered pumps and tonicity.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'bio-cell-organelles',
        title: 'Cell Structure & Organelles',
        summary:
          'Explore how the nucleus, mitochondria, ER, Golgi, and plasma membrane coordinate cell survival.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'bio-photosynthesis',
        title: 'Photosynthesis & Cellular Respiration',
        summary:
          'Trace light-dependent reactions, the Calvin cycle, glycolysis, Krebs cycle, and ATP synthesis.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'bio-dna-protein',
        title: 'DNA Replication, Transcription & Translation',
        summary:
          'Follow the central dogma from DNA base pairing to mRNA codons and protein assembly.',
        gradeBands: ['high'],
        estimatedMinutes: 25,
      },
      {
        id: 'bio-mitosis-meiosis',
        title: 'Mitosis, Meiosis & Cell Cycle Regulation',
        summary:
          'Contrast diploid somatic division with haploid gamete formation and crossing over.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'bio-genetics',
        title: 'Mendelian Genetics & Punnett Squares',
        summary:
          'Predict monohybrid, dihybrid, codominant, and sex-linked inheritance patterns.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'bio-evolution',
        title: 'Evolution, Natural Selection & Speciation',
        summary:
          'Analyze allele frequency shifts, fitness adaptations, and phylogenetic evidence.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'bio-ecology',
        title: 'Ecosystems, Nutrient Cycles & Population Dynamics',
        summary:
          'Model carrying capacity, trophic energy pyramids, and carbon/nitrogen cycling.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
    ],
  },
  {
    id: 'economics',
    name: 'Economics',
    shortName: 'Economics',
    category: 'Humanities',
    accentColor: 'yellow',
    description:
      'Microeconomics, macroeconomics, markets, monetary and fiscal policy, and personal finance.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'econ-supply-demand',
        title: 'Supply, Demand & Market Equilibrium',
        summary:
          'Graph price shifts, shortages, surpluses, elasticity, and consumer/producer surplus.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'econ-gdp-inflation',
        title: 'GDP, Inflation & Unemployment Indicators',
        summary:
          'Interpret real vs. nominal GDP, CPI inflation, and types of unemployment.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'econ-monetary-policy',
        title: 'The Federal Reserve & Monetary Policy',
        summary:
          'Examine interest rates, open-market operations, and money supply tools.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'econ-fiscal-policy',
        title: 'Fiscal Policy, Taxation & Government Budgets',
        summary:
          'Evaluate how federal spending and tax policy respond to recessions and inflation.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'econ-personal-finance',
        title: 'Personal Finance, Credit & Compound Interest',
        summary:
          'Plan budgets, compare APRs, and calculate long-term savings and retirement growth.',
        gradeBands: ['high'],
        estimatedMinutes: 18,
      },
    ],
  },
  {
    id: 'ela',
    name: 'English Language Arts',
    shortName: 'English ELA',
    category: 'Core',
    accentColor: 'blue',
    description:
      'Rhetorical analysis, literary interpretation, argument synthesis, and academic writing.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'ela-rhetorical-analysis',
        title: 'Rhetorical Appeals (Ethos, Pathos, Logos)',
        summary:
          'Evaluate how speakers persuade audiences through tone, diction, and evidence.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'ela-argument-evidence',
        title: 'Claims, Evidence & Counterarguments',
        summary:
          'Build structured analytical essays supported by credible textual citations.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'ela-literary-theme',
        title: 'Theme, Symbolism & Character Development',
        summary:
          'Trace how motifs and character arcs reveal deeper meaning in American literature.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'ela-synthesis',
        title: 'Source Synthesis & Research Writing',
        summary:
          'Combine multiple viewpoints accurately while avoiding logical fallacies.',
        gradeBands: ['high'],
        estimatedMinutes: 25,
      },
    ],
  },
  {
    id: 'math',
    name: 'Mathematics',
    shortName: 'Math',
    category: 'Core',
    accentColor: 'red',
    description:
      'Geometry, Algebra II, quadratic & exponential functions, trigonometry, and statistics.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'math-quadratics',
        title: 'Quadratic Functions & Factoring',
        summary:
          'Factor polynomials, complete the square, and solve equations with the quadratic formula.',
        gradeBands: ['high'],
        estimatedMinutes: 25,
      },
      {
        id: 'math-geometry-proofs',
        title: 'Triangle Congruence, Similarity & Proofs',
        summary:
          'Apply SSS, SAS, ASA theorems and coordinate geometry proofs.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'math-trigonometry',
        title: 'Right Triangle Trigonometry & the Unit Circle',
        summary:
          'Calculate sine, cosine, tangent ratios, radians, and periodic graphs.',
        gradeBands: ['high'],
        estimatedMinutes: 25,
      },
      {
        id: 'math-exponentials',
        title: 'Exponential Growth, Decay & Logarithms',
        summary:
          'Model compound growth and solve logarithmic equations cleanly.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
    ],
  },
  {
    id: 'social-studies',
    name: 'Social Studies',
    shortName: 'U.S. Gov & Civics',
    category: 'Humanities',
    accentColor: 'yellow',
    description:
      'U.S. Government, constitutional principles, federalism, civil rights, and civic institutions.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'ss-three-branches',
        title: 'Three Branches of U.S. Government & Checks',
        summary:
          'Analyze separation of powers across Legislative, Executive, and Judicial branches.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'ss-constitutional-rights',
        title: 'The Bill of Rights & Civil Liberties',
        summary:
          'Examine First, Fourth, Fifth, and Fourteenth Amendment protections in practice.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'ss-federalism',
        title: 'Federalism: Federal, State & Local Powers',
        summary:
          'Compare enumerated, reserved, and concurrent powers in the American system.',
        gradeBands: ['high'],
        estimatedMinutes: 18,
      },
    ],
  },
  {
    id: 'spanish',
    name: 'Spanish',
    shortName: 'Spanish',
    category: 'World & Creative',
    accentColor: 'red',
    description:
      'High school Spanish grammar, verb tenses, reading comprehension, and everyday conversation.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'span-present-preterite',
        title: 'Present vs. Preterite & Imperfect Tenses',
        summary:
          'Choose accurately between completed past actions and ongoing descriptions.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'span-ser-estar',
        title: 'Ser vs. Estar & Por vs. Para',
        summary:
          'Master context rules for identity, location, emotion, cause, and purpose.',
        gradeBands: ['high'],
        estimatedMinutes: 18,
      },
      {
        id: 'span-reflexive',
        title: 'Reflexive Verbs & Direct/Indirect Pronouns',
        summary:
          'Describe daily routines and place object pronouns accurately in sentences.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'span-subjunctive',
        title: 'Present Subjunctive Mood (WEIRDO)',
        summary:
          'Express wishes, recommendations, doubts, and emotions with subjunctive endings.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
    ],
  },
  {
    id: 'music',
    name: 'Music',
    shortName: 'Music',
    category: 'World & Creative',
    accentColor: 'blue',
    description:
      'Music theory, scales and harmony, rhythm notation, sight-reading, and American music traditions.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'music-rhythm-meter',
        title: 'Rhythm, Syncopation & Time Signatures',
        summary:
          'Count simple and compound meters (4/4, 3/4, 6/8) including dotted notes and triplets.',
        gradeBands: ['high'],
        estimatedMinutes: 18,
      },
      {
        id: 'music-scales-chords',
        title: 'Major/Minor Scales, Key Signatures & Triads',
        summary:
          'Use the Circle of Fifths to build scales, intervals, and seventh chords.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'music-harmony-form',
        title: 'Chord Progressions & Musical Form',
        summary:
          'Analyze I–IV–V–I cadences, voice leading, and binary/sonata song structures.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
      {
        id: 'music-american-history',
        title: 'American Music Traditions: Jazz, Blues & Beyond',
        summary:
          'Explore improvisation, 12-bar blues form, and cultural roots of American music.',
        gradeBands: ['high'],
        estimatedMinutes: 18,
      },
    ],
  },
  {
    id: 'computer-science',
    name: 'Computer Science',
    shortName: 'Comp Sci',
    category: 'STEM',
    accentColor: 'blue',
    description:
      'Algorithms, functions, data structures, binary representation, and internet architecture.',
    recommendedBands: ['high'],
    topics: [
      {
        id: 'cs-functions-arrays',
        title: 'Functions, Conditionals & Arrays',
        summary:
          'Write modular logic that processes lists and handles edge cases cleanly.',
        gradeBands: ['high'],
        estimatedMinutes: 22,
      },
      {
        id: 'cs-binary',
        title: 'Binary Numbers, Hex & Data Representation',
        summary:
          'Convert between base-10, binary, and hexadecimal and understand character encoding.',
        gradeBands: ['high'],
        estimatedMinutes: 18,
      },
      {
        id: 'cs-networks-security',
        title: 'Internet Protocols & Cybersecurity Basics',
        summary:
          'Trace TCP/IP packets, DNS lookups, encryption keys, and authentication.',
        gradeBands: ['high'],
        estimatedMinutes: 20,
      },
    ],
  },
];

export function getSubjectById(id: SubjectId): SubjectDefinition {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];
}

export function getTopicsForGrade(
  subjectId: SubjectId,
  grade: GradeLevel
): TopicSuggestion[] {
  const subject = getSubjectById(subjectId);
  const band: GradeBand = getGradeBandForGrade(grade);
  const matching = subject.topics.filter((t) => t.gradeBands.includes(band));
  return matching.length > 0 ? matching : subject.topics;
}

export const INITIAL_STUDY_PLAN: StudyPlanItem[] = [
  {
    id: 'plan-1',
    subjectId: 'biology',
    topic: 'Cell Transport: Diffusion, Osmosis & Active Transport',
    mode: 'study',
    minutes: 20,
    completed: false,
  },
  {
    id: 'plan-2',
    subjectId: 'economics',
    topic: 'Supply, Demand & Market Equilibrium',
    mode: 'quiz',
    minutes: 15,
    completed: false,
  },
  {
    id: 'plan-3',
    subjectId: 'biology',
    topic: 'Cell Structure & Organelles',
    mode: 'worksheet',
    minutes: 20,
    completed: true,
  },
  {
    id: 'plan-4',
    subjectId: 'spanish',
    topic: 'Present vs. Preterite & Imperfect Tenses',
    mode: 'study',
    minutes: 18,
    completed: false,
  },
];

export const INITIAL_RECENT_TOPICS: RecentTopicEntry[] = [
  {
    id: 'recent-1',
    subjectId: 'biology',
    topic: 'Cell Transport: Diffusion, Osmosis & Active Transport',
    mode: 'study',
    timestamp: '2026-11-26T09:15:00Z',
  },
  {
    id: 'recent-2',
    subjectId: 'economics',
    topic: 'Supply, Demand & Market Equilibrium',
    mode: 'quiz',
    timestamp: '2026-11-25T16:40:00Z',
  },
  {
    id: 'recent-3',
    subjectId: 'music',
    topic: 'Major/Minor Scales, Key Signatures & Triads',
    mode: 'study',
    timestamp: '2026-11-24T15:10:00Z',
  },
];

export const SAMPLE_STUDY_GUIDES: Record<string, StudyGuide> = {
  biology: {
    id: 'sample-study-bio-transport',
    subjectId: 'biology',
    grade: '10',
    topic: 'Cell Transport: Diffusion, Osmosis & Active Transport',
    difficulty: 'standard',
    overview:
      'Cells must constantly import nutrients like glucose and oxygen while exporting wastes to maintain homeostasis. Because the cell membrane is a selectively permeable phospholipid bilayer, molecules cross it using either passive transport (no ATP) or active transport (requires ATP).',
    whyItMatters:
      'Cell transport explains how your kidneys filter blood, how neurons fire electrical signals, and why plants wilt when watered with salt water.',
    steps: [
      {
        stepNumber: 1,
        heading: 'The Phospholipid Bilayer & Concentration Gradients',
        explanation:
          'The plasma membrane has hydrophobic lipid tails inside and hydrophilic phosphate heads outside. Molecules naturally tend to move down their concentration gradient—from higher concentration to lower concentration.',
        example:
          'Small nonpolar molecules like O2 and CO2 slip straight through the bilayer down their gradient.',
      },
      {
        stepNumber: 2,
        heading: 'Passive Transport: Diffusion & Facilitated Diffusion',
        explanation:
          'Simple diffusion and facilitated diffusion move substances from high to low concentration without spending ATP. Charged ions or large polar molecules like glucose pass through protein channels or carrier proteins.',
        example:
          'Glucose enters red blood cells rapidly via GLUT carrier proteins without using cellular ATP.',
      },
      {
        stepNumber: 3,
        heading: 'Osmosis & Tonicity (Hypotonic, Isotonic, Hypertonic)',
        explanation:
          'Osmosis is the diffusion of water across a selectively permeable membrane toward the side with higher solute concentration. In a hypotonic solution, water enters the cell (animal cells can swell/lyse); in a hypertonic solution, water leaves the cell (causing crenation or plasmolysis).',
        example:
          'IV fluids in hospitals are isotonic saline so red blood cells neither swell nor shrivel.',
      },
      {
        stepNumber: 4,
        heading: 'Active Transport & Bulk Transport (ATP Required)',
        explanation:
          'Moving molecules against their concentration gradient (low to high) requires ATP energy and membrane protein pumps like the sodium-potassium (Na+/K+) pump. Bulk transport uses vesicles via endocytosis (into cell) and exocytosis (out of cell).',
        example:
          'The Na+/K+ pump uses ATP to export 3 Na+ ions and import 2 K+ ions, keeping nerve cells ready to fire.',
      },
    ],
    workedExample: {
      prompt:
        'A fresh potato slice (about 1% dissolved solutes inside its cells) is placed into a beaker containing a 10% salt water solution. Which direction will water move, and what happens to the cells?',
      solutionSteps: [
        'Compare solute concentrations: 10% salt outside is higher than 1% inside, so the beaker solution is hypertonic.',
        'Water moves by osmosis from lower solute concentration (inside the potato cells) to higher solute concentration (outside into the salt water).',
        'As water leaves the central vacuoles, the plant cells lose turgor pressure and undergo plasmolysis, making the potato slice limp.',
      ],
      takeaway:
        'Remember: "Salt sucks"—water always moves osmotically toward the side with the higher concentration of dissolved solutes.',
    },
    vocabulary: [
      {
        term: 'Selectively permeable',
        definition:
          'A membrane property allowing certain small or nonpolar molecules through while restricting ions and large polar molecules.',
      },
      {
        term: 'Osmosis',
        definition:
          'Passive diffusion of water molecules across a selectively permeable membrane down water’s concentration gradient.',
      },
      {
        term: 'Hypertonic solution',
        definition:
          'A surrounding fluid with a higher solute concentration than inside the cell, causing net water loss.',
      },
      {
        term: 'Active transport',
        definition:
          'Movement of solutes against their concentration gradient (low to high) powered by ATP hydrolysis.',
      },
    ],
    commonMisconception: {
      myth: 'During osmosis in a hypertonic solution, salt rushes into the cell to balance the water.',
      reality:
        'When the membrane blocks the salt solutes, water molecules are what cross the membrane until water potential reaches equilibrium.',
    },
    checkQuestion: {
      prompt:
        'Does moving sodium ions out of a cell from low concentration to high concentration use passive or active transport?',
      answer:
        'Active transport—because moving ions against their concentration gradient (low to high) requires ATP energy and a protein pump.',
    },
    createdAt: '2026-11-26T09:00:00Z',
    source: 'sample',
  },
  economics: {
    id: 'sample-study-econ',
    subjectId: 'economics',
    grade: '11',
    topic: 'Supply, Demand & Market Equilibrium',
    difficulty: 'standard',
    overview:
      'In a competitive market, buyers and sellers interact through price signals. Demand slopes downward (buyers purchase more at lower prices), while supply slopes upward (producers offer more at higher prices), meeting at equilibrium.',
    whyItMatters:
      'Supply and demand explain everyday price changes—from concert tickets and gasoline to semiconductor chips and college housing.',
    steps: [
      {
        stepNumber: 1,
        heading: 'The Law of Demand & Determinants',
        explanation:
          'Holding other factors constant, price and quantity demanded move in opposite directions. Changes in income, tastes, related goods, expectations, or number of buyers shift the entire demand curve.',
        example:
          'If electric bike prices drop, quantity demanded rises along the curve; if city gas prices surge, the entire demand curve for e-bikes shifts right.',
      },
      {
        stepNumber: 2,
        heading: 'The Law of Supply & Production Costs',
        explanation:
          'Higher prices incentivize firms to produce more because potential profit increases. Input prices, technology improvements, taxes/subsidies, and seller count shift the supply curve.',
        example:
          'Cheaper battery manufacturing shifts the e-bike supply curve rightward at every price.',
      },
      {
        stepNumber: 3,
        heading: 'Market Equilibrium, Surpluses & Shortages',
        explanation:
          'Equilibrium occurs where quantity demanded equals quantity supplied. Prices above equilibrium create a surplus; prices below equilibrium create a shortage.',
        example:
          'A price ceiling set below equilibrium rent creates a housing shortage because more renters want units than landlords supply.',
      },
    ],
    workedExample: {
      prompt:
        'Suppose a sudden frost destroys 30% of the Florida orange crop. What happens to the equilibrium price and quantity of orange juice?',
      solutionSteps: [
        'Identify which curve shifts: fewer oranges mean higher input costs for juice producers, shifting the supply curve to the left.',
        'At the old equilibrium price, there is now a temporary shortage.',
        'Price rises along the demand curve until a new equilibrium is reached at a higher price and lower quantity.',
      ],
      takeaway:
        'Always distinguish a movement along a curve (caused by price of that good) from a shift of the curve (caused by non-price determinants).',
    },
    vocabulary: [
      {
        term: 'Equilibrium price',
        definition: 'The market-clearing price where quantity supplied equals quantity demanded.',
      },
      {
        term: 'Shortage',
        definition: 'Condition where quantity demanded exceeds quantity supplied at the current price.',
      },
      {
        term: 'Price elasticity',
        definition: 'A measure of how sensitively quantity demanded or supplied responds to a price change.',
      },
    ],
    commonMisconception: {
      myth: 'An increase in demand causes an increase in supply.',
      reality:
        'An increase in demand raises price, which causes an increase in *quantity supplied* (movement along the supply curve), not a shift of the supply curve itself.',
    },
    checkQuestion: {
      prompt: 'If a store prices sneakers above market equilibrium, will it face a shortage or a surplus?',
      answer: 'A surplus—at a higher price, quantity supplied exceeds quantity demanded, leaving unsold inventory.',
    },
    createdAt: '2026-11-26T09:00:00Z',
    source: 'sample',
  },
};

export const SAMPLE_QUIZ_SESSION: QuizSession = {
  id: 'sample-quiz-bio-transport',
  subjectId: 'biology',
  grade: '10',
  topic: 'Cell Transport: Diffusion, Osmosis & Active Transport',
  difficulty: 'standard',
  questions: [
    {
      id: 'sq-1',
      type: 'multiple-choice',
      prompt:
        'Which type of transport moves molecules from an area of low concentration to an area of high concentration using ATP?',
      choices: ['Simple diffusion', 'Osmosis', 'Active transport', 'Facilitated diffusion'],
      correctAnswer: 'Active transport',
      explanation:
        'Moving solutes against their concentration gradient (low to high) requires cellular energy (ATP) and a membrane pump.',
    },
    {
      id: 'sq-2',
      type: 'multiple-choice',
      prompt:
        'What happens to an animal red blood cell placed in a strongly hypertonic salt solution?',
      choices: [
        'Water rushes in and the cell swells or bursts.',
        'Water leaves the cell by osmosis and the cell shrivels.',
        'Salt immediately diffuses out until equilibrium.',
        'The cell builds a rigid cell wall to block water.',
      ],
      correctAnswer: 'Water leaves the cell by osmosis and the cell shrivels.',
      explanation:
        'In a hypertonic solution, solute concentration is higher outside the cell, drawing water out by osmosis (crenation).',
    },
    {
      id: 'sq-3',
      type: 'short-answer',
      prompt:
        'In one or two sentences, explain the difference between simple diffusion and facilitated diffusion.',
      correctAnswer:
        'Both move molecules passively from high to low concentration without ATP, but facilitated diffusion uses membrane transport proteins while simple diffusion crosses the lipid bilayer directly.',
      acceptedAnswers: ['uses proteins', 'protein channels', 'channel proteins'],
      keywords: ['protein', 'passive'],
      explanation:
        'Facilitated diffusion relies on channel or carrier proteins for ions and polar molecules, whereas simple diffusion passes straight through phospholipids.',
    },
    {
      id: 'sq-4',
      type: 'multiple-choice',
      prompt:
        'How does a cell take in large extracellular particles or fluid droplets by wrapping them in a piece of plasma membrane?',
      choices: ['Exocytosis', 'Endocytosis', 'Osmosis', 'Glycolysis'],
      correctAnswer: 'Endocytosis',
      explanation:
        'Endocytosis folds the plasma membrane inward to pinch off a vesicle carrying large materials into the cell.',
    },
    {
      id: 'sq-5',
      type: 'short-answer',
      prompt:
        'What term describes a solution that has the exact same solute concentration as the inside of a cell?',
      correctAnswer: 'Isotonic',
      acceptedAnswers: ['isotonic solution'],
      keywords: ['isotonic'],
      explanation:
        'In an isotonic solution, water enters and leaves the cell at equal rates, maintaining normal cell volume.',
    },
  ],
  createdAt: '2026-11-26T09:00:00Z',
  source: 'sample',
};

export const SAMPLE_BIOLOGY_WORKSHEET: WorksheetDocument = {
  id: 'sample-ws-biology-cells',
  title: 'Biology Lab Worksheet: Eukaryotic Cell Structure & Transport',
  subjectId: 'biology',
  grade: '10',
  topic: 'Cell Structure & Organelles',
  difficulty: 'standard',
  estimatedMinutes: 20,
  learningObjective:
    'Identify eukaryotic organelles on a cell cross-section diagram, define passive and active cell transport vocabulary, and analyze membrane function.',
  sections: [
    {
      id: 'sec-vocab',
      title: 'Part 1: Key Cellular & Transport Vocabulary',
      instructions:
        'Use the word bank (Osmosis, Active Transport, Ribosome, Selectively Permeable) to answer each vocabulary prompt.',
      type: 'vocabulary',
      items: [
        {
          id: 'ws-v1',
          number: 1,
          type: 'vocabulary',
          prompt:
            'The passive diffusion of water across a membrane toward a higher solute concentration.',
          wordBank: ['Osmosis', 'Active Transport', 'Ribosome', 'Selectively Permeable'],
          answer: 'Osmosis',
          explanation: 'Osmosis moves water down its own gradient without spending ATP.',
        },
        {
          id: 'ws-v2',
          number: 2,
          type: 'vocabulary',
          prompt:
            'Tiny cellular structure that translates mRNA instructions into proteins.',
          wordBank: ['Osmosis', 'Active Transport', 'Ribosome', 'Selectively Permeable'],
          answer: 'Ribosome',
          explanation: 'Ribosomes synthesize proteins either floating freely or on the rough ER.',
        },
        {
          id: 'ws-v3',
          number: 3,
          type: 'vocabulary',
          prompt:
            'ATP-powered movement of molecules from low concentration to high concentration.',
          wordBank: ['Osmosis', 'Active Transport', 'Ribosome', 'Selectively Permeable'],
          answer: 'Active Transport',
          explanation: 'Protein pumps use ATP to move ions against their concentration gradient.',
        },
      ],
    },
    {
      id: 'sec-diagram',
      title: 'Part 2: Diagram Interpretation & Labeling',
      instructions:
        'Examine the cross-section illustration of a eukaryotic cell below. Identify each structure from its visual features and role.',
      type: 'diagram-labeling',
      diagramKey: 'eukaryotic-cell',
      diagramCaption:
        'Cross-section of a eukaryotic cell showing the central spherical nucleus, folded endoplasmic reticulum, bean-shaped mitochondria, stacked Golgi membranes, and outer selectively permeable cell membrane.',
      items: [
        {
          id: 'ws-d1',
          number: 4,
          type: 'diagram-labeling',
          prompt:
            'Identify the large spherical teal structure near the center containing coiled DNA strands.',
          answer: 'Nucleus',
          explanation: 'The nucleus is enclosed by a porous nuclear envelope and holds genetic material.',
        },
        {
          id: 'ws-d2',
          number: 5,
          type: 'diagram-labeling',
          prompt:
            'Identify the dark blue bean-shaped organelles with folded inner membranes (cristae) that supply ATP for active transport.',
          answer: 'Mitochondria',
          explanation: 'Folded inner membranes increase surface area for ATP energy production.',
        },
        {
          id: 'ws-d3',
          number: 6,
          type: 'diagram-labeling',
          prompt:
            'Identify the stacked coral-and-green flattened sacs that package proteins for exocytosis.',
          answer: 'Golgi apparatus',
          explanation: 'The Golgi apparatus sorts and packages proteins into secretory vesicles.',
        },
      ],
    },
    {
      id: 'sec-mc',
      title: 'Part 3: Multiple Choice Check',
      instructions: 'Select the best answer for each question.',
      type: 'multiple-choice',
      items: [
        {
          id: 'ws-m1',
          number: 7,
          type: 'multiple-choice',
          prompt:
            'Why does a plant cell placed in a hypotonic freshwater environment become firm (turgid) instead of bursting?',
          choices: [
            'The rigid cell wall pushes back against internal osmotic pressure.',
            'Active transport pumps all water out immediately.',
            'Chloroplasts convert excess water into glucose.',
            'The nucleus absorbs the extra water.',
          ],
          answer: 'The rigid cell wall pushes back against internal osmotic pressure.',
          explanation: 'Cellulose cell walls resist excessive expansion and build healthy turgor pressure.',
        },
      ],
    },
    {
      id: 'sec-sa',
      title: 'Part 4: Short Answer Analysis',
      instructions: 'Write a clear 1–2 sentence explanation using scientific vocabulary.',
      type: 'short-answer',
      items: [
        {
          id: 'ws-s1',
          number: 8,
          type: 'short-answer',
          prompt:
            'If a toxin blocks ATP production in mitochondria, explain why sodium-potassium active transport stops while oxygen diffusion continues.',
          answer:
            'Active transport requires ATP energy to pump ions against their gradient, whereas oxygen diffuses passively down its concentration gradient without ATP.',
          explanation:
            'Passive transport depends only on kinetic motion and concentration gradients, not ATP.',
        },
      ],
    },
  ],
  createdAt: '2026-11-26T09:00:00Z',
  source: 'sample',
};

export const INITIAL_QUIZ_ATTEMPTS: QuizAttempt[] = [
  {
    id: 'init-attempt-1',
    quizId: 'seed-econ-supply',
    subjectId: 'economics',
    grade: '10',
    topic: 'Supply, Demand & Market Equilibrium',
    difficulty: 'standard',
    score: 80,
    correctCount: 4,
    totalCount: 5,
    answers: {
      'seed-q1': 'Price and quantity demanded move in opposite directions',
      'seed-q2': 'Surplus',
      'seed-q3': 'Leftward shift in supply',
      'seed-q4': 'Movement along the demand curve',
      'seed-q5': 'Equilibrium',
    },
    missedQuestions: [
      {
        question: {
          id: 'seed-q4',
          type: 'multiple-choice',
          prompt:
            'When the price of coffee rises, what happens on the coffee demand graph (holding other factors constant)?',
          choices: [
            'The entire demand curve shifts left.',
            'The entire demand curve shifts right.',
            'A movement upward along the existing demand curve.',
            'The supply curve shifts left.',
          ],
          correctAnswer: 'A movement upward along the existing demand curve.',
          explanation:
            'A change in the good’s own price changes quantity demanded (a movement along the curve), not the demand curve itself.',
        },
        userAnswer: 'The entire demand curve shifts left.',
      },
    ],
    completedAt: '2026-11-25T16:50:00Z',
    questions: [
      {
        id: 'seed-q4',
        type: 'multiple-choice',
        prompt:
          'When the price of coffee rises, what happens on the coffee demand graph (holding other factors constant)?',
        choices: [
          'The entire demand curve shifts left.',
          'The entire demand curve shifts right.',
          'A movement upward along the existing demand curve.',
          'The supply curve shifts left.',
        ],
        correctAnswer: 'A movement upward along the existing demand curve.',
        explanation:
          'A change in the good’s own price changes quantity demanded (a movement along the curve), not the demand curve itself.',
      },
    ],
  },
];

export const INITIAL_SAVED_WORKSHEETS: SavedWorksheetRecord[] = [
  {
    id: 'init-saved-ws-1',
    worksheet: SAMPLE_BIOLOGY_WORKSHEET,
    userResponses: {
      'ws-v1': 'Osmosis',
      'ws-v2': 'Ribosome',
      'ws-d1': 'Nucleus',
    },
    savedAt: '2026-11-25T14:20:00Z',
  },
];
