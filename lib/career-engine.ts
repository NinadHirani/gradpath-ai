import { getStudentProfile } from './student-memory';
import { supabase, supabaseAdmin } from './supabase';
import { getUserProfile, updateUserProfile } from './user-profile-json';
import { saveUserInsights } from './dashboard-store';

export interface SkillDetail {
  name: string;
  category: 'core' | 'tools' | 'concepts' | 'domain';
  importance: 'critical' | 'recommended' | 'optional';
  description?: string;
  matchedEvidence?: string;
  estimatedHoursToLearn?: number;
}

export interface CourseworkAlignment {
  courseName: string;
  skillsCovered: string[];
  relevancePercentage: number;
}

export interface ElectiveRecommendation {
  courseName: string;
  skillsCovered: string[];
  potentialScoreBoost: number;
  description: string;
}

export interface CareerSimulationResult {
  targetRole: string;
  percentage: number;
  simulatedPercentage?: number;
  readinessLabel: string;
  simulatedReadinessLabel?: string;
  matchedSkills: SkillDetail[];
  missingSkills: SkillDetail[];
  simulatedAcquiredSkills: string[];
  courseworkAlignment: CourseworkAlignment[];
  highImpactElectives: ElectiveRecommendation[];
  estimatedTimeToJobMonths: number;
  simulatedTimeToJobMonths?: number;
  knownSkills: string[];
  roleSummary: string;
}

export interface RoleDefinition {
  title: string;
  summary: string;
  category: string;
  requiredSkills: Array<{
    name: string;
    category: 'core' | 'tools' | 'concepts' | 'domain';
    importance: 'critical' | 'recommended' | 'optional';
    relatedAcademicTopics: string[];
  }>;
  commonSubjects: string[];
  recommendedElectives: Array<{
    courseName: string;
    skillsCovered: string[];
    potentialScoreBoost: number;
    description: string;
  }>;
}

export const ROLE_DEFINITIONS: Record<string, RoleDefinition> = {
  "Frontend Engineer": {
    title: "Frontend Engineer",
    summary: "Builds modern, accessible, and high-performance user interfaces and web applications using modern JavaScript/TypeScript and frameworks.",
    category: "Software Engineering",
    requiredSkills: [
      { name: "HTML5 & Modern CSS", category: "core", importance: "critical", relatedAcademicTopics: ["Web Technology", "Internet Technology", "Computer Graphics"] },
      { name: "JavaScript Fundamentals (ES6+)", category: "core", importance: "critical", relatedAcademicTopics: ["Web Technology", "Object Oriented Programming", "Programming Fundamentals"] },
      { name: "TypeScript", category: "core", importance: "critical", relatedAcademicTopics: ["Software Engineering", "Programming Languages"] },
      { name: "React & Component Architecture", category: "tools", importance: "critical", relatedAcademicTopics: ["Web Technology", "Software Architecture"] },
      { name: "State Management & Data Fetching", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Software Engineering", "Distributed Systems"] },
      { name: "Web Performance & Optimization", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Computer Networks", "Operating Systems"] },
      { name: "Testing (Unit & Integration)", category: "tools", importance: "recommended", relatedAcademicTopics: ["Software Testing & Quality Assurance", "Software Engineering"] },
      { name: "Git & Version Control", category: "tools", importance: "critical", relatedAcademicTopics: ["Software Engineering", "Open Source Software"] },
      { name: "Responsive UI & Accessibility (a11y)", category: "domain", importance: "recommended", relatedAcademicTopics: ["Human-Computer Interaction", "Web Design"] },
      { name: "REST APIs & JSON Integration", category: "concepts", importance: "critical", relatedAcademicTopics: ["Computer Networks", "Web Services"] },
    ],
    commonSubjects: ["Web Technology", "Data Structures & Algorithms", "Computer Networks", "Software Engineering", "Human-Computer Interaction"],
    recommendedElectives: [
      { courseName: "Modern Web Frameworks & Micro-frontends", skillsCovered: ["React & Component Architecture", "State Management & Data Fetching"], potentialScoreBoost: 18, description: "Hands-on project development with modern frontend stacks." },
      { courseName: "Software Testing & Automated QA", skillsCovered: ["Testing (Unit & Integration)"], potentialScoreBoost: 12, description: "Testing patterns, Jest, Playwright, and test-driven development." },
    ]
  },
  "Backend Engineer": {
    title: "Backend Engineer",
    summary: "Architects scalable APIs, microservices, databases, authentication, and core business logic powering modern web and mobile apps.",
    category: "Software Engineering",
    requiredSkills: [
      { name: "REST & GraphQL API Design", category: "core", importance: "critical", relatedAcademicTopics: ["Web Services", "Computer Networks", "Software Architecture"] },
      { name: "Node.js / Python Backend Runtime", category: "tools", importance: "critical", relatedAcademicTopics: ["Programming Languages", "Web Technology"] },
      { name: "SQL & Relational Database Design", category: "core", importance: "critical", relatedAcademicTopics: ["Database Management Systems", "Advanced DBMS"] },
      { name: "Data Structures & Algorithms", category: "concepts", importance: "critical", relatedAcademicTopics: ["Data Structures", "Analysis & Design of Algorithms"] },
      { name: "Authentication, JWT & Security", category: "concepts", importance: "critical", relatedAcademicTopics: ["Information & Network Security", "Cryptography"] },
      { name: "Docker & Container Basics", category: "tools", importance: "recommended", relatedAcademicTopics: ["Operating Systems", "Cloud Computing"] },
      { name: "Message Queues & Event-Driven Systems", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Distributed Systems", "Operating Systems"] },
      { name: "System Design & Scalability", category: "domain", importance: "recommended", relatedAcademicTopics: ["Software Architecture", "Distributed Systems"] },
      { name: "Git & CI/CD Pipelines", category: "tools", importance: "recommended", relatedAcademicTopics: ["Software Engineering"] },
    ],
    commonSubjects: ["Database Management Systems", "Operating Systems", "Computer Networks", "Data Structures", "Algorithms"],
    recommendedElectives: [
      { courseName: "Distributed Systems & Scalability", skillsCovered: ["System Design & Scalability", "Message Queues & Event-Driven Systems"], potentialScoreBoost: 22, description: "Learn consensus algorithms, sharding, replication, and distributed streaming." },
      { courseName: "Cloud Computing & Containers", skillsCovered: ["Docker & Container Basics", "Git & CI/CD Pipelines"], potentialScoreBoost: 16, description: "Deploying production services on Kubernetes and cloud primitives." },
    ]
  },
  "Full Stack Engineer": {
    title: "Full Stack Engineer",
    summary: "Bridges the entire product stack from responsive UI frontends down to relational databases, serverless APIs, and cloud deployments.",
    category: "Software Engineering",
    requiredSkills: [
      { name: "HTML, Modern CSS & Tailwind", category: "core", importance: "critical", relatedAcademicTopics: ["Web Technology"] },
      { name: "JavaScript & TypeScript", category: "core", importance: "critical", relatedAcademicTopics: ["Programming Languages", "Web Technology"] },
      { name: "React / Next.js Frameworks", category: "tools", importance: "critical", relatedAcademicTopics: ["Web Technology", "Software Engineering"] },
      { name: "Backend API Frameworks (Node/Python/Go)", category: "core", importance: "critical", relatedAcademicTopics: ["Web Services", "Object Oriented Programming"] },
      { name: "SQL & NoSQL Database Management", category: "core", importance: "critical", relatedAcademicTopics: ["Database Management Systems"] },
      { name: "Data Structures & Clean Code", category: "concepts", importance: "critical", relatedAcademicTopics: ["Data Structures", "Design Patterns"] },
      { name: "API Security & Authentication", category: "domain", importance: "recommended", relatedAcademicTopics: ["Network Security", "Information Security"] },
      { name: "Docker & Cloud Deployments", category: "tools", importance: "recommended", relatedAcademicTopics: ["Cloud Computing", "Operating Systems"] },
      { name: "Git & Team Workflows", category: "tools", importance: "critical", relatedAcademicTopics: ["Software Engineering"] },
    ],
    commonSubjects: ["Web Technology", "Database Management Systems", "Data Structures", "Computer Networks", "Software Engineering"],
    recommendedElectives: [
      { courseName: "Full Stack Cloud Application Architecture", skillsCovered: ["Docker & Cloud Deployments", "API Security & Authentication"], potentialScoreBoost: 20, description: "End-to-end full stack development with modern DevOps." },
    ]
  },
  "Data Scientist": {
    title: "Data Scientist",
    summary: "Extracts actionable insights, builds predictive statistical models, and translates complex datasets into business intelligence.",
    category: "Data & AI",
    requiredSkills: [
      { name: "Python for Data Science (NumPy, Pandas)", category: "core", importance: "critical", relatedAcademicTopics: ["Python Programming", "Scientific Computing"] },
      { name: "Statistics & Probability Theory", category: "concepts", importance: "critical", relatedAcademicTopics: ["Probability & Statistics", "Discrete Mathematics"] },
      { name: "SQL & Data Extraction", category: "core", importance: "critical", relatedAcademicTopics: ["Database Management Systems", "Data Warehousing"] },
      { name: "Machine Learning (scikit-learn)", category: "core", importance: "critical", relatedAcademicTopics: ["Machine Learning", "Pattern Recognition"] },
      { name: "Data Visualization & Storytelling", category: "tools", importance: "recommended", relatedAcademicTopics: ["Data Visualization", "Business Analytics"] },
      { name: "Hypothesis Testing & A/B Experiments", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Probability & Statistics", "Research Methodology"] },
      { name: "Feature Engineering & Data Cleansing", category: "domain", importance: "recommended", relatedAcademicTopics: ["Data Mining", "Machine Learning"] },
      { name: "Big Data Tools (Spark/Hadoop)", category: "tools", importance: "optional", relatedAcademicTopics: ["Big Data Analytics", "Distributed Systems"] },
    ],
    commonSubjects: ["Probability & Statistics", "Linear Algebra", "Database Management Systems", "Machine Learning", "Python Programming"],
    recommendedElectives: [
      { courseName: "Applied Machine Learning & Predictive Modeling", skillsCovered: ["Machine Learning (scikit-learn)", "Feature Engineering & Data Cleansing"], potentialScoreBoost: 24, description: "Supervised and unsupervised learning with real-world case studies." },
      { courseName: "Big Data Analytics & Data Lakes", skillsCovered: ["Big Data Tools (Spark/Hadoop)"], potentialScoreBoost: 14, description: "Scalable data processing and distributed SQL queries." },
    ]
  },
  "ML Engineer": {
    title: "Machine Learning Engineer",
    summary: "Develops, trains, evaluates, and deploys scalable production deep learning and machine learning systems into cloud infrastructure.",
    category: "Data & AI",
    requiredSkills: [
      { name: "Python & Numerical Computing", category: "core", importance: "critical", relatedAcademicTopics: ["Python Programming", "Scientific Computing"] },
      { name: "Linear Algebra, Calculus & Optimization", category: "concepts", importance: "critical", relatedAcademicTopics: ["Linear Algebra", "Calculus", "Optimization Techniques"] },
      { name: "Deep Learning Frameworks (PyTorch/TensorFlow)", category: "tools", importance: "critical", relatedAcademicTopics: ["Deep Learning", "Artificial Intelligence"] },
      { name: "Model Evaluation & Tuning", category: "concepts", importance: "critical", relatedAcademicTopics: ["Machine Learning", "Pattern Recognition"] },
      { name: "MLOps & CI/CD for Models", category: "domain", importance: "critical", relatedAcademicTopics: ["Software Engineering", "Cloud Computing"] },
      { name: "Model Serving & Docker APIs", category: "tools", importance: "recommended", relatedAcademicTopics: ["Distributed Systems", "Web Services"] },
      { name: "Data Structures & Algorithmic Efficiency", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Data Structures", "Algorithms"] },
      { name: "GPU Acceleration & Distributed Training", category: "domain", importance: "recommended", relatedAcademicTopics: ["High Performance Computing", "Computer Architecture"] },
    ],
    commonSubjects: ["Artificial Intelligence", "Linear Algebra", "Machine Learning", "Data Structures", "Calculus"],
    recommendedElectives: [
      { courseName: "Deep Learning & Neural Network Architectures", skillsCovered: ["Deep Learning Frameworks (PyTorch/TensorFlow)", "GPU Acceleration & Distributed Training"], potentialScoreBoost: 25, description: "Transformers, CNNs, and multi-GPU training methodologies." },
      { courseName: "MLOps & Cloud Model Serving", skillsCovered: ["MLOps & CI/CD for Models", "Model Serving & Docker APIs"], potentialScoreBoost: 22, description: "Production ML pipelines, drift monitoring, and Triton/FastAPI deployment." },
    ]
  },
  "DevOps Engineer": {
    title: "DevOps Engineer",
    summary: "Builds, automates, and maintains reliable CI/CD pipelines, cloud infrastructure, container orchestration, and system observability.",
    category: "Infrastructure",
    requiredSkills: [
      { name: "Linux System Administration & Shell Scripting", category: "core", importance: "critical", relatedAcademicTopics: ["Operating Systems", "System Administration"] },
      { name: "Docker & Container Packaging", category: "tools", importance: "critical", relatedAcademicTopics: ["Operating Systems", "Cloud Computing"] },
      { name: "Kubernetes & Container Orchestration", category: "tools", importance: "critical", relatedAcademicTopics: ["Distributed Systems", "Cloud Architecture"] },
      { name: "CI/CD Automation (GitHub Actions / GitLab)", category: "core", importance: "critical", relatedAcademicTopics: ["Software Engineering"] },
      { name: "Cloud Platforms (AWS / GCP / Azure)", category: "tools", importance: "critical", relatedAcademicTopics: ["Cloud Computing", "Computer Networks"] },
      { name: "Infrastructure as Code (Terraform / Ansible)", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Software Architecture"] },
      { name: "Computer Networking & DNS / VPC", category: "concepts", importance: "critical", relatedAcademicTopics: ["Computer Networks", "Network Security"] },
      { name: "Observability & Monitoring (Prometheus/Grafana)", category: "domain", importance: "recommended", relatedAcademicTopics: ["System Administration", "Operating Systems"] },
    ],
    commonSubjects: ["Operating Systems", "Computer Networks", "Cloud Computing", "System Security", "Software Engineering"],
    recommendedElectives: [
      { courseName: "Cloud Native Architecture & Kubernetes", skillsCovered: ["Kubernetes & Container Orchestration", "Cloud Platforms (AWS / GCP / Azure)"], potentialScoreBoost: 26, description: "Deploying multi-cluster resilient infrastructure with Helm and K8s." },
      { courseName: "Site Reliability & Systems Automation", skillsCovered: ["Observability & Monitoring (Prometheus/Grafana)", "Infrastructure as Code (Terraform / Ansible)"], potentialScoreBoost: 20, description: "SLO/SLA management, automated alerts, and Terraform IaC." },
    ]
  },
  "Cybersecurity Analyst": {
    title: "Cybersecurity Analyst",
    summary: "Defends enterprise systems, identifies software and network vulnerabilities, analyzes threats, and enforces compliance and cryptographic controls.",
    category: "Security",
    requiredSkills: [
      { name: "Network Protocols & Packet Analysis", category: "core", importance: "critical", relatedAcademicTopics: ["Computer Networks", "Data Communications"] },
      { name: "Operating System Internals & Linux", category: "core", importance: "critical", relatedAcademicTopics: ["Operating Systems", "Unix Systems"] },
      { name: "Web Security & OWASP Top 10", category: "domain", importance: "critical", relatedAcademicTopics: ["Web Technology", "Information Security"] },
      { name: "Cryptography & PKI", category: "concepts", importance: "critical", relatedAcademicTopics: ["Cryptography", "Network Security"] },
      { name: "Vulnerability Scanning & Penetration Testing", category: "tools", importance: "recommended", relatedAcademicTopics: ["Ethical Hacking", "Network Security"] },
      { name: "Incident Response & Forensics", category: "domain", importance: "recommended", relatedAcademicTopics: ["Cyber Law & Forensics", "Operating Systems"] },
      { name: "Security Compliance & Threat Modeling", category: "concepts", importance: "recommended", relatedAcademicTopics: ["Information Security Management"] },
      { name: "Python / Bash Security Scripting", category: "tools", importance: "critical", relatedAcademicTopics: ["Programming Languages", "Operating Systems"] },
    ],
    commonSubjects: ["Computer Networks", "Information & Network Security", "Operating Systems", "Cryptography"],
    recommendedElectives: [
      { courseName: "Applied Ethical Hacking & Pentesting", skillsCovered: ["Vulnerability Scanning & Penetration Testing", "Web Security & OWASP Top 10"], potentialScoreBoost: 25, description: "Hands-on labs attacking and defending web and network infrastructure." },
      { courseName: "Digital Forensics & Incident Analysis", skillsCovered: ["Incident Response & Forensics"], potentialScoreBoost: 18, description: "Evidence collection, memory forensics, and log investigation." },
    ]
  },
  "Product Manager": {
    title: "Product Manager (Tech)",
    summary: "Leads cross-functional product development by defining roadmaps, user stories, success metrics, and aligning engineering with customer value.",
    category: "Product & Strategy",
    requiredSkills: [
      { name: "Product Strategy & Roadmap Planning", category: "core", importance: "critical", relatedAcademicTopics: ["Software Project Management", "Business Strategy"] },
      { name: "User Story & PRD Specification", category: "core", importance: "critical", relatedAcademicTopics: ["Software Engineering", "Human-Computer Interaction"] },
      { name: "Metrics, KPIs & A/B Testing", category: "concepts", importance: "critical", relatedAcademicTopics: ["Probability & Statistics", "Business Analytics"] },
      { name: "Technical Architecture Literacy", category: "concepts", importance: "critical", relatedAcademicTopics: ["Database Management Systems", "Software Architecture"] },
      { name: "User Research & Usability Testing", category: "domain", importance: "recommended", relatedAcademicTopics: ["Human-Computer Interaction", "Design Thinking"] },
      { name: "SQL for Product Analytics", category: "tools", importance: "recommended", relatedAcademicTopics: ["Database Management Systems"] },
      { name: "Agile, Scrum & Sprint Execution", category: "tools", importance: "critical", relatedAcademicTopics: ["Software Engineering", "Project Management"] },
      { name: "Stakeholder Communication & Leadership", category: "domain", importance: "critical", relatedAcademicTopics: ["Professional Ethics", "Communication Skills"] },
    ],
    commonSubjects: ["Software Engineering", "Human-Computer Interaction", "Database Management Systems", "Project Management"],
    recommendedElectives: [
      { courseName: "Tech Product Management & Growth", skillsCovered: ["Product Strategy & Roadmap Planning", "Metrics, KPIs & A/B Testing"], potentialScoreBoost: 25, description: "Defining MVPs, calculating cohort retention, and building PRDs." },
    ]
  },
  "Cloud Architect": {
    title: "Cloud Architect",
    summary: "Designs scalable, resilient, highly available multi-cloud architectures, disaster recovery plans, and zero-trust cloud security systems.",
    category: "Infrastructure",
    requiredSkills: [
      { name: "Cloud Architecture Principles (AWS / Azure / GCP)", category: "core", importance: "critical", relatedAcademicTopics: ["Cloud Computing", "Distributed Systems"] },
      { name: "Microservices & Distributed Systems", category: "concepts", importance: "critical", relatedAcademicTopics: ["Distributed Systems", "Software Architecture"] },
      { name: "High Availability & Disaster Recovery", category: "concepts", importance: "critical", relatedAcademicTopics: ["Operating Systems", "Database Systems"] },
      { name: "Cloud Networking (VPC, CIDR, DNS, Load Balancers)", category: "core", importance: "critical", relatedAcademicTopics: ["Computer Networks", "Data Communications"] },
      { name: "Cloud Security, IAM & Zero-Trust", category: "domain", importance: "critical", relatedAcademicTopics: ["Network Security", "Cryptography"] },
      { name: "Serverless & Event-Driven Architecture", category: "tools", importance: "recommended", relatedAcademicTopics: ["Web Services", "Software Engineering"] },
      { name: "Cost Optimization (FinOps)", category: "domain", importance: "recommended", relatedAcademicTopics: ["Software Project Management"] },
    ],
    commonSubjects: ["Distributed Systems", "Computer Networks", "Operating Systems", "Database Management Systems", "Cloud Computing"],
    recommendedElectives: [
      { courseName: "Enterprise Cloud Systems & Resiliency", skillsCovered: ["Cloud Architecture Principles (AWS / Azure / GCP)", "High Availability & Disaster Recovery"], potentialScoreBoost: 28, description: "Multi-region deployments and automated failover design." },
    ]
  }
};

// Legacy compatibility mapping
export const CAREER_MAP: Record<string, string[]> = Object.fromEntries(
  Object.entries(ROLE_DEFINITIONS).map(([role, def]) => [
    role,
    def.requiredSkills.map(s => s.name)
  ])
);

export const getCareerRoles = () => Object.keys(ROLE_DEFINITIONS);

export interface CareerProfile {
  targetRole: string;
  requiredSkills: string[];
  gapSkills: string[];
  alignedSubjects: string[];
  knownSkills?: string[];
  simulatedSkills?: string[];
  readinessScore?: number;
  updatedAt: string;
}

/**
 * Calculates career readiness locally using known student skills, coursework, and target role taxonomy.
 */
export function calculateLocalReadiness(
  targetRole: string,
  knownSkills: string[] = [],
  simulatedSkills: string[] = []
): CareerSimulationResult {
  const roleDef = ROLE_DEFINITIONS[targetRole];
  
  if (!roleDef) {
    // Dynamically synthesize a reasonable baseline for arbitrary custom roles
    const customRequired: SkillDetail[] = [
      { name: "Core Domain Fundamentals", category: "core", importance: "critical", description: "Foundational knowledge required for " + targetRole },
      { name: "Tools & Frameworks Proficiency", category: "tools", importance: "critical", description: "Modern toolchain for " + targetRole },
      { name: "Problem Solving & Architecture", category: "concepts", importance: "critical", description: "Designing scalable solutions" },
      { name: "Testing, Reliability & Quality Assurance", category: "concepts", importance: "recommended", description: "Verifying and maintaining production quality" },
      { name: "Collaboration, Git & CI/CD", category: "tools", importance: "critical", description: "Standard modern team workflow" },
    ];

    const normalizedKnown = new Set(knownSkills.map(s => s.toLowerCase().trim()));
    const normalizedSim = new Set(simulatedSkills.map(s => s.toLowerCase().trim()));

    const matched: SkillDetail[] = [];
    const missing: SkillDetail[] = [];

    customRequired.forEach(skill => {
      const isKnown = normalizedKnown.has(skill.name.toLowerCase()) ||
        Array.from(normalizedKnown).some(k => skill.name.toLowerCase().includes(k) || k.includes(skill.name.toLowerCase()));
      if (isKnown) {
        matched.push({ ...skill, matchedEvidence: "Matches your academic skills" });
      } else {
        missing.push(skill);
      }
    });

    const basePct = Math.min(100, Math.round((matched.length / customRequired.length) * 100));
    const simCount = missing.filter(s => normalizedSim.has(s.name.toLowerCase())).length;
    const simPct = Math.min(100, Math.round(((matched.length + simCount) / customRequired.length) * 100));

    return {
      targetRole,
      percentage: basePct,
      simulatedPercentage: simPct,
      readinessLabel: getReadinessLabel(basePct),
      simulatedReadinessLabel: getReadinessLabel(simPct),
      matchedSkills: matched,
      missingSkills: missing,
      simulatedAcquiredSkills: simulatedSkills,
      courseworkAlignment: [],
      highImpactElectives: [
        { courseName: `Advanced Topics in ${targetRole}`, skillsCovered: missing.map(m => m.name).slice(0, 2), potentialScoreBoost: 25, description: "Bridge the gap with targeted coursework." }
      ],
      estimatedTimeToJobMonths: Math.max(1, Math.ceil((missing.length * 0.75))),
      simulatedTimeToJobMonths: Math.max(1, Math.ceil(((missing.length - simCount) * 0.75))),
      knownSkills,
      roleSummary: `Custom target role: ${targetRole}. Tailored analysis based on industry expectations.`
    };
  }

  const normalizedKnown = new Set(knownSkills.map(s => s.toLowerCase().trim()));
  const normalizedSim = new Set(simulatedSkills.map(s => s.toLowerCase().trim()));

  const matchedSkills: SkillDetail[] = [];
  const missingSkills: SkillDetail[] = [];

  roleDef.requiredSkills.forEach(skill => {
    const sLower = skill.name.toLowerCase();
    
    // Check if skill is directly known, or matches related academic topics
    const isDirectMatch = normalizedKnown.has(sLower) ||
      Array.from(normalizedKnown).some(k => sLower.includes(k) || (k.length > 3 && sLower.includes(k)));
    
    const matchedAcademicTopic = skill.relatedAcademicTopics.find(topic =>
      normalizedKnown.has(topic.toLowerCase()) ||
      Array.from(normalizedKnown).some(k => topic.toLowerCase().includes(k) || k.includes(topic.toLowerCase()))
    );

    if (isDirectMatch || matchedAcademicTopic) {
      matchedSkills.push({
        name: skill.name,
        category: skill.category,
        importance: skill.importance,
        matchedEvidence: matchedAcademicTopic
          ? `Covered in ${matchedAcademicTopic} course`
          : "Direct skill match from profile"
      });
    } else {
      missingSkills.push({
        name: skill.name,
        category: skill.category,
        importance: skill.importance,
        estimatedHoursToLearn: skill.importance === 'critical' ? 24 : 14,
        description: `Targeted industry requirement for ${targetRole}`
      });
    }
  });

  const totalRequired = roleDef.requiredSkills.length;
  const basePercentage = Math.min(100, Math.round((matchedSkills.length / totalRequired) * 100));

  // Calculate simulated score with toggled skills
  const simulatedMatchCount = missingSkills.filter(s =>
    normalizedSim.has(s.name.toLowerCase()) ||
    Array.from(normalizedSim).some(sim => s.name.toLowerCase().includes(sim) || sim.includes(s.name.toLowerCase()))
  ).length;

  const simulatedPercentage = Math.min(100, Math.round(((matchedSkills.length + simulatedMatchCount) / totalRequired) * 100));

  // Calculate coursework alignment
  const courseworkAlignment: CourseworkAlignment[] = roleDef.commonSubjects.map(subject => {
    const isSubjectStudied = Array.from(normalizedKnown).some(k =>
      k.includes(subject.toLowerCase()) || subject.toLowerCase().includes(k)
    );
    const coveredInSubject = roleDef.requiredSkills
      .filter(s => s.relatedAcademicTopics.some(t => t.toLowerCase() === subject.toLowerCase()))
      .map(s => s.name);

    return {
      courseName: subject,
      skillsCovered: coveredInSubject,
      relevancePercentage: isSubjectStudied ? 95 : 70
    };
  });

  const baseMonths = Math.max(1, Math.ceil((missingSkills.length * 0.5)));
  const simMonths = Math.max(1, Math.ceil(((missingSkills.length - simulatedMatchCount) * 0.5)));

  return {
    targetRole,
    percentage: basePercentage,
    simulatedPercentage,
    readinessLabel: getReadinessLabel(basePercentage),
    simulatedReadinessLabel: getReadinessLabel(simulatedPercentage),
    matchedSkills,
    missingSkills,
    simulatedAcquiredSkills: simulatedSkills,
    courseworkAlignment,
    highImpactElectives: roleDef.recommendedElectives,
    estimatedTimeToJobMonths: baseMonths,
    simulatedTimeToJobMonths: simMonths,
    knownSkills,
    roleSummary: roleDef.summary
  };
}

export function getReadinessLabel(pct: number): string {
  if (pct >= 80) return "Job-Ready";
  if (pct >= 60) return "Almost There";
  if (pct >= 40) return "Progressing";
  return "Getting Started";
}

/**
 * Legacy compatibility wrapper
 */
export async function calculateCareerReadiness(userId: string, targetRole: string) {
  let knownSkills: string[] = [];
  try {
    const profile = await getStudentProfile(userId);
    knownSkills = [...(profile.strongAreas || []), ...(profile.weakAreas || [])];
  } catch (err) {
    console.warn("Could not fetch profile for legacy calculation", err);
  }

  const result = calculateLocalReadiness(targetRole, knownSkills);
  return {
    percentage: result.percentage,
    missingSkills: result.missingSkills.map(s => s.name),
    matchedSkills: result.matchedSkills.map(s => s.name),
    targetRole
  };
}

export async function saveCareerProfile(
  userId: string,
  profile: {
    targetRole: string;
    requiredSkills: string[];
    gapSkills: string[];
    alignedSubjects: string[];
    knownSkills?: string[];
    simulatedSkills?: string[];
    readinessScore?: number;
  }
): Promise<void> {
  if (!userId || !profile?.targetRole) return;

  const dbClient = supabaseAdmin || supabase;
  const payload = {
    user_id: userId,
    target_role: profile.targetRole,
    required_skills: profile.requiredSkills,
    gap_skills: profile.gapSkills,
    aligned_subjects: profile.alignedSubjects,
    updated_at: new Date().toISOString(),
  };

  try {
    const { error } = await dbClient.from('career_profiles').upsert(payload);
    if (error) throw error;
  } catch {
    const userProfile = getUserProfile(userId);
    updateUserProfile(userId, {
      ...userProfile,
      preferences: {
        ...(userProfile.preferences || {}),
        careerProfile: {
          targetRole: profile.targetRole,
          requiredSkills: profile.requiredSkills,
          gapSkills: profile.gapSkills,
          alignedSubjects: profile.alignedSubjects,
          knownSkills: profile.knownSkills || [],
          simulatedSkills: profile.simulatedSkills || [],
          readinessScore: profile.readinessScore,
          updatedAt: new Date().toISOString(),
        },
      },
    });
  }

  await saveUserInsights(userId, {
    targetRole: profile.targetRole,
    alignedSubjects: profile.alignedSubjects,
    gapSkills: profile.gapSkills,
  });
}

export async function getCareerProfile(userId: string): Promise<CareerProfile | null> {
  if (!userId) return null;
  const dbClient = supabaseAdmin || supabase;

  try {
    const { data, error } = await dbClient
      .from('career_profiles')
      .select('target_role,required_skills,gap_skills,aligned_subjects,updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      const row = data as {
        target_role?: string;
        required_skills?: string[];
        gap_skills?: string[];
        aligned_subjects?: string[];
        updated_at?: string;
      };
      return {
        targetRole: row.target_role || "",
        requiredSkills: row.required_skills || [],
        gapSkills: row.gap_skills || [],
        alignedSubjects: row.aligned_subjects || [],
        updatedAt: row.updated_at || new Date(0).toISOString(),
      };
    }
  } catch {
    // Fallback below.
  }

  try {
    const profile = getUserProfile(userId);
    const stored = profile.preferences?.careerProfile as CareerProfile | undefined;
    if (!stored?.targetRole) return null;
    return {
      targetRole: stored.targetRole,
      requiredSkills: stored.requiredSkills || [],
      gapSkills: stored.gapSkills || [],
      alignedSubjects: stored.alignedSubjects || [],
      knownSkills: stored.knownSkills || [],
      simulatedSkills: stored.simulatedSkills || [],
      readinessScore: stored.readinessScore,
      updatedAt: stored.updatedAt || new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}
