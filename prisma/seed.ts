/**
 * Prisma Database Seed Script
 *
 * This script populates the database with initial data for development and testing.
 * Run with: npx prisma db seed
 *
 * Seed data includes:
 * - Default skills taxonomy
 * - System configuration
 * - Sample test users (development only)
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Constants replacing Enums
const UserRole = {
  JOB_SEEKER: "JOB_SEEKER",
  EMPLOYER: "EMPLOYER",
  ADMIN: "ADMIN",
};

const AuthProvider = {
  EMAIL: "EMAIL",
  GOOGLE: "GOOGLE",
  GITHUB: "GITHUB",
};

const SkillLevel = {
  BEGINNER: "BEGINNER",
  INTERMEDIATE: "INTERMEDIATE",
  ADVANCED: "ADVANCED",
  EXPERT: "EXPERT",
};

const EmploymentType = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  CONTRACT: "CONTRACT",
  FREELANCE: "FREELANCE",
  INTERNSHIP: "INTERNSHIP",
};

const JobStatus = {
  DRAFT: "DRAFT",
  ACTIVE: "ACTIVE",
  CLOSED: "CLOSED",
  EXPIRED: "EXPIRED",
};

const CVStatus = {
  UPLOADED: "UPLOADED",
  PARSING: "PARSING",
  PARSED: "PARSED",
  ANALYZED: "ANALYZED",
  ERROR: "ERROR",
};

const AnalysisType = {
  OVERALL_SCORE: "OVERALL_SCORE",
  SKILL_ASSESSMENT: "SKILL_ASSESSMENT",
  ATS_COMPATIBILITY: "ATS_COMPATIBILITY",
  IMPROVEMENT_TIPS: "IMPROVEMENT_TIPS",
};

// =============================================================================
// SKILL TAXONOMY - Comprehensive skill database
// =============================================================================

const skillCategories = [
  {
    category: "Programming Languages",
    skills: [
      { name: "JavaScript", subcategory: "Web" },
      { name: "TypeScript", subcategory: "Web" },
      { name: "Python", subcategory: "General Purpose" },
      { name: "Java", subcategory: "Enterprise" },
      { name: "C#", subcategory: "Enterprise" },
      { name: "C++", subcategory: "Systems" },
      { name: "Go", subcategory: "Systems" },
      { name: "Rust", subcategory: "Systems" },
      { name: "Ruby", subcategory: "Web" },
      { name: "PHP", subcategory: "Web" },
      { name: "Swift", subcategory: "Mobile" },
      { name: "Kotlin", subcategory: "Mobile" },
      { name: "Scala", subcategory: "Data" },
      { name: "R", subcategory: "Data" },
    ],
  },
  {
    category: "Frontend Development",
    skills: [
      { name: "React", subcategory: "Frameworks" },
      { name: "Vue.js", subcategory: "Frameworks" },
      { name: "Angular", subcategory: "Frameworks" },
      { name: "Next.js", subcategory: "Frameworks" },
      { name: "Svelte", subcategory: "Frameworks" },
      { name: "HTML5", subcategory: "Core" },
      { name: "CSS3", subcategory: "Core" },
      { name: "Tailwind CSS", subcategory: "Styling" },
      { name: "SASS/SCSS", subcategory: "Styling" },
      { name: "Redux", subcategory: "State Management" },
      { name: "GraphQL", subcategory: "Data Fetching" },
      { name: "Webpack", subcategory: "Build Tools" },
      { name: "Vite", subcategory: "Build Tools" },
    ],
  },
  {
    category: "Backend Development",
    skills: [
      { name: "Node.js", subcategory: "Runtime" },
      { name: "Express.js", subcategory: "Frameworks" },
      { name: "NestJS", subcategory: "Frameworks" },
      { name: "Django", subcategory: "Frameworks" },
      { name: "FastAPI", subcategory: "Frameworks" },
      { name: "Spring Boot", subcategory: "Frameworks" },
      { name: "ASP.NET Core", subcategory: "Frameworks" },
      { name: "Ruby on Rails", subcategory: "Frameworks" },
      { name: "Laravel", subcategory: "Frameworks" },
      { name: "REST API Design", subcategory: "Architecture" },
      { name: "Microservices", subcategory: "Architecture" },
    ],
  },
  {
    category: "Databases",
    skills: [
      { name: "PostgreSQL", subcategory: "Relational" },
      { name: "MySQL", subcategory: "Relational" },
      { name: "MongoDB", subcategory: "NoSQL" },
      { name: "Redis", subcategory: "Cache" },
      { name: "Elasticsearch", subcategory: "Search" },
      { name: "SQLite", subcategory: "Relational" },
      { name: "DynamoDB", subcategory: "NoSQL" },
      { name: "Cassandra", subcategory: "NoSQL" },
      { name: "Prisma", subcategory: "ORM" },
      { name: "SQL", subcategory: "Query Language" },
    ],
  },
  {
    category: "DevOps & Cloud",
    skills: [
      { name: "AWS", subcategory: "Cloud Platforms" },
      { name: "Google Cloud Platform", subcategory: "Cloud Platforms" },
      { name: "Microsoft Azure", subcategory: "Cloud Platforms" },
      { name: "Docker", subcategory: "Containerization" },
      { name: "Kubernetes", subcategory: "Orchestration" },
      { name: "Terraform", subcategory: "Infrastructure as Code" },
      { name: "CI/CD", subcategory: "Automation" },
      { name: "GitHub Actions", subcategory: "CI/CD" },
      { name: "Jenkins", subcategory: "CI/CD" },
      { name: "Linux", subcategory: "Operating Systems" },
      { name: "Nginx", subcategory: "Web Servers" },
    ],
  },
  {
    category: "AI & Machine Learning",
    skills: [
      { name: "Machine Learning", subcategory: "Core" },
      { name: "Deep Learning", subcategory: "Core" },
      { name: "Natural Language Processing", subcategory: "Specialization" },
      { name: "Computer Vision", subcategory: "Specialization" },
      { name: "TensorFlow", subcategory: "Frameworks" },
      { name: "PyTorch", subcategory: "Frameworks" },
      { name: "Scikit-learn", subcategory: "Libraries" },
      { name: "Pandas", subcategory: "Data Processing" },
      { name: "NumPy", subcategory: "Data Processing" },
      { name: "LLMs", subcategory: "AI Models" },
      { name: "Prompt Engineering", subcategory: "AI Models" },
    ],
  },
  {
    category: "Testing & Quality",
    skills: [
      { name: "Unit Testing", subcategory: "Testing Types" },
      { name: "Integration Testing", subcategory: "Testing Types" },
      { name: "E2E Testing", subcategory: "Testing Types" },
      { name: "Jest", subcategory: "Frameworks" },
      { name: "Cypress", subcategory: "Frameworks" },
      { name: "Playwright", subcategory: "Frameworks" },
      { name: "Selenium", subcategory: "Frameworks" },
      { name: "Test-Driven Development", subcategory: "Methodologies" },
    ],
  },
  {
    category: "Soft Skills",
    skills: [
      { name: "Communication", subcategory: "Interpersonal" },
      { name: "Leadership", subcategory: "Management" },
      { name: "Problem Solving", subcategory: "Analytical" },
      { name: "Team Collaboration", subcategory: "Interpersonal" },
      { name: "Project Management", subcategory: "Management" },
      { name: "Agile/Scrum", subcategory: "Methodologies" },
      { name: "Technical Writing", subcategory: "Communication" },
      { name: "Mentoring", subcategory: "Leadership" },
    ],
  },
];

// =============================================================================
// SYSTEM CONFIGURATION DEFAULTS
// =============================================================================

const systemConfigs = [
  {
    key: "matching.algorithm.version",
    value: { version: "1.0.0", lastUpdated: new Date().toISOString() },
    description: "Current version of the CV-Job matching algorithm",
    category: "matching",
    isPublic: false,
  },
  {
    key: "matching.weights",
    value: {
      skills: 0.4,
      experience: 0.3,
      education: 0.15,
      location: 0.1,
      other: 0.05,
    },
    description: "Weights for different matching factors",
    category: "matching",
    isPublic: false,
  },
  {
    key: "cv.maxFileSize",
    value: { bytes: 10485760, display: "10MB" },
    description: "Maximum allowed CV file size",
    category: "uploads",
    isPublic: true,
  },
  {
    key: "cv.allowedTypes",
    value: JSON.stringify([
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]),
    description: "Allowed MIME types for CV uploads",
    category: "uploads",
    isPublic: true,
  },
  {
    key: "job.defaultExpiryDays",
    value: { days: 30 },
    description: "Default number of days until a job posting expires",
    category: "jobs",
    isPublic: false,
  },
  {
    key: "analysis.types.enabled",
    value: [
      "OVERALL_SCORE",
      "SKILL_ASSESSMENT",
      "ATS_COMPATIBILITY",
      "IMPROVEMENT_TIPS",
    ],
    description: "Enabled analysis types for CV processing",
    category: "analysis",
    isPublic: false,
  },
];

// =============================================================================
// SEED FUNCTIONS
// =============================================================================

/**
 * Seeds the skill taxonomy into the database
 */
async function seedSkills() {
  console.log("Seeding skills...");

  for (const categoryData of skillCategories) {
    for (const skill of categoryData.skills) {
      await prisma.skill.upsert({
        where: { name: skill.name },
        update: {
          category: categoryData.category,
          subcategory: skill.subcategory,
          isVerified: true,
        },
        create: {
          name: skill.name,
          slug: skill.name
            .toLowerCase()
            .replace(/#/g, "sharp")
            .replace(/\+/g, "plus")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, ""),
          category: categoryData.category,
          subcategory: skill.subcategory,
          isVerified: true,
        },
      });
    }
  }

  const count = await prisma.skill.count();
  console.log(`  Created/updated ${count} skills`);
}

/**
 * Seeds system configuration values
 */
async function seedSystemConfig() {
  console.log("Seeding system configuration...");

  for (const config of systemConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: {
        value: JSON.stringify(config.value),
        description: config.description,
        category: config.category,
        isPublic: config.isPublic,
      },
      create: {
        ...config,
        value: JSON.stringify(config.value),
      },
    });
  }

  const count = await prisma.systemConfig.count();
  console.log(`  Created/updated ${count} system configs`);
}

/**
 * Seeds sample data for development environment
 */
async function seedDevelopmentData() {
  if (process.env.NODE_ENV === "production") {
    console.log("Skipping development data in production");
    return;
  }

  console.log("Seeding development data...");

  // Create a sample company
  const company = await prisma.company.upsert({
    where: { slug: "techcorp" },
    update: {},
    create: {
      name: "TechCorp Inc.",
      slug: "techcorp",
      description: "A leading technology company specializing in AI solutions.",
      industry: "Technology",
      size: "51-200",
      website: "https://techcorp.example.com",
      city: "San Francisco",
      state: "CA",
      country: "USA",
      isVerified: true,
      verifiedAt: new Date(),
    },
  });

  // Create a sample employer
  const employer = await prisma.user.upsert({
    where: { email: "employer@example.com" },
    update: {},
    create: {
      email: "employer@example.com",
      emailVerified: new Date(),
      passwordHash: "$2b$10$dummyhashfordevemployer", // Note: Use proper hashing in production
      authProvider: "EMAIL",
      firstName: "Jane",
      lastName: "Employer",
      role: "EMPLOYER",
      companyId: company.id,
      jobTitle: "HR Manager",
      isActive: true,
    },
  });

  // Create a sample job seeker
  const jobSeeker = await prisma.user.upsert({
    where: { email: "seeker@example.com" },
    update: {},
    create: {
      email: "seeker@example.com",
      emailVerified: new Date(),
      passwordHash: "$2b$10$dummyhashfordevseeker",
      authProvider: "EMAIL",
      firstName: "John",
      lastName: "Seeker",
      role: "JOB_SEEKER",
      headline: "Full Stack Developer",
      bio: "Passionate developer with 5 years of experience in web technologies.",
      location: "New York, NY",
      isActive: true,
    },
  });

  // Create a sample job posting
  const job = await prisma.job.upsert({
    where: { slug: "senior-full-stack-developer" },
    update: {},
    create: {
      employerId: employer.id,
      companyId: company.id,
      title: "Senior Full Stack Developer",
      slug: "senior-full-stack-developer",
      description: `We are looking for an experienced Full Stack Developer to join our team.

## Responsibilities
- Design and implement scalable web applications
- Collaborate with product and design teams
- Mentor junior developers
- Participate in code reviews

## What we offer
- Competitive salary and equity
- Remote-friendly environment
- Health insurance and benefits
- Learning and development budget`,
      employmentType: EmploymentType.FULL_TIME,
      experienceLevel: "Senior",
      location: "San Francisco, CA",
      isRemote: true,
      remoteType: "Hybrid",
      salaryMin: 150000,
      salaryMax: 200000,
      salaryCurrency: "USD",
      salaryPeriod: "yearly",
      showSalary: true,
      benefits: JSON.stringify([
        "Health Insurance",
        "401k",
        "Remote Work",
        "Unlimited PTO",
      ]),
      status: JobStatus.ACTIVE,
      publishedAt: new Date(),
    },
  });

  // Link skills to the job
  const requiredSkills = ["React", "Node.js", "TypeScript", "PostgreSQL"];
  const niceToHaveSkills = ["AWS", "Docker", "GraphQL"];

  for (const skillName of requiredSkills) {
    const skill = await prisma.skill.findUnique({ where: { name: skillName } });
    if (skill) {
      await prisma.jobSkill.upsert({
        where: { jobId_skillId: { jobId: job.id, skillId: skill.id } },
        update: {},
        create: {
          jobId: job.id,
          skillId: skill.id,
          isRequired: true,
          minimumLevel: "ADVANCED",
          priority: 1,
        },
      });
    }
  }

  for (const skillName of niceToHaveSkills) {
    const skill = await prisma.skill.findUnique({ where: { name: skillName } });
    if (skill) {
      await prisma.jobSkill.upsert({
        where: { jobId_skillId: { jobId: job.id, skillId: skill.id } },
        update: {},
        create: {
          jobId: job.id,
          skillId: skill.id,
          isRequired: false,
          minimumLevel: "INTERMEDIATE",
          priority: 2,
        },
      });
    }
  }

  // Create a sample CV
  const cv = await prisma.cV.create({
    data: {
      userId: jobSeeker.id,
      fileName: "john_seeker_resume.pdf",
      fileUrl: "https://storage.example.com/cvs/sample.pdf",
      fileSize: 245678,
      mimeType: "application/pdf",
      status: "ANALYZED",
      processedAt: new Date(),
      title: "John Seeker - Full Stack Developer",
      summary:
        "Experienced full stack developer with expertise in React, Node.js, and cloud technologies.",
      parsedEmail: "seeker@example.com",
      parsedLocation: "New York, NY",
      isPrimary: true,
      isPublic: true,
    },
  });

  // Add skills to CV
  const cvSkills = [
    "JavaScript",
    "TypeScript",
    "React",
    "Node.js",
    "PostgreSQL",
  ];
  for (const skillName of cvSkills) {
    const skill = await prisma.skill.findUnique({ where: { name: skillName } });
    if (skill) {
      await prisma.cVSkill.create({
        data: {
          cvId: cv.id,
          skillId: skill.id,
          level: SkillLevel.ADVANCED,
          yearsOfExperience: 4,
          confidence: 0.95,
          isVerified: true,
        },
      });
    }
  }

  // Add experience to CV
  await prisma.experience.create({
    data: {
      cvId: cv.id,
      jobTitle: "Senior Software Engineer",
      companyName: "Previous Tech Co.",
      location: "New York, NY",
      startDate: new Date("2020-01-01"),
      isCurrent: true,
      description: "Lead developer for customer-facing web applications.",
      achievements: JSON.stringify([
        "Improved application performance by 40%",
        "Led migration to microservices architecture",
        "Mentored team of 3 junior developers",
      ]),
      employmentType: "FULL_TIME",
      displayOrder: 0,
    },
  });

  // Add education to CV
  await prisma.education.create({
    data: {
      cvId: cv.id,
      institution: "State University",
      location: "New York, NY",
      degree: "Bachelor's",
      fieldOfStudy: "Computer Science",
      startDate: new Date("2012-09-01"),
      endDate: new Date("2016-05-01"),
      isCompleted: true,
      gpa: 3.7,
      displayOrder: 0,
    },
  });

  // Create an analysis for the CV
  await prisma.analysis.create({
    data: {
      cvId: cv.id,
      type: "OVERALL_SCORE",
      score: 85,
      grade: "A",
      summary: "Strong candidate with relevant experience and skills.",
      findings: JSON.stringify({
        strengths: [
          "Strong technical skills",
          "Relevant experience",
          "Good education",
        ],
        weaknesses: ["Could add more certifications"],
      }),
      recommendations: JSON.stringify([
        "Add AWS or cloud certifications",
        "Include more quantifiable achievements",
        "Consider adding a portfolio link",
      ]),
      modelVersion: "1.0.0",
      confidence: 0.92,
      isLatest: true,
    },
  });

  // Create a job match
  await prisma.jobMatch.create({
    data: {
      cvId: cv.id,
      jobId: job.id,
      overallScore: 87.5,
      skillScore: 90,
      experienceScore: 85,
      educationScore: 80,
      matchDetails: JSON.stringify({
        matchedSkills: ["React", "Node.js", "TypeScript", "PostgreSQL"],
        missingSkills: ["AWS"],
        experienceMatch: "Exceeds minimum requirements",
      }),
      strengths: JSON.stringify([
        "Strong skill match",
        "Relevant experience level",
        "Remote work compatible",
      ]),
      gaps: JSON.stringify(["Missing AWS certification"]),
      statusHistory: JSON.stringify([
        { status: "SUGGESTED", timestamp: new Date().toISOString() },
      ]),
    },
  });

  console.log("  Development data seeded successfully");
}

// =============================================================================
// MAIN SEED FUNCTION
// =============================================================================

async function main() {
  console.log("Starting database seed...\n");

  try {
    await seedSkills();
    await seedSystemConfig();
    await seedDevelopmentData();

    console.log("\nDatabase seeding completed successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
