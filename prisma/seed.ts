/**
 * Prisma Database Seed Script - Enhanced with 100+ records per table
 *
 * This script populates the database with comprehensive test data for development and testing.
 * Run with: npx prisma db seed
 *
 * Seed data includes:
 * - 100+ Skills across multiple categories
 * - 100+ Companies
 * - 100+ Job Seekers with CVs
 * - 100+ Employers
 * - 100+ Job Postings
 * - 100+ Applications
 * - 100+ Job Matches with AI scoring
 * - 100+ CV Analyses with ratings
 * - Notifications, Audit Logs, and more
 */

import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

// Constants replacing Enums
const UserRole = {
  JOB_SEEKER: "JOB_SEEKER",
  EMPLOYER: "EMPLOYER",
  ADMIN: "ADMIN",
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
  PUBLISHED: "PUBLISHED",
  CLOSED: "CLOSED",
};

const ApplicationStatus = {
  SUBMITTED: "SUBMITTED",
  REVIEWING: "REVIEWING",
  INTERVIEW: "INTERVIEW",
  OFFER: "OFFER",
  REJECTED: "REJECTED",
  WITHDRAWN: "WITHDRAWN",
};

const CVStatus = {
  UPLOADED: "UPLOADED",
  PROCESSING: "PROCESSING",
  PROCESSED: "PROCESSED",
  FAILED: "FAILED",
};

const SkillLevel = {
  BEGINNER: "BEGINNER",
  INTERMEDIATE: "INTERMEDIATE",
  ADVANCED: "ADVANCED",
  EXPERT: "EXPERT",
};

// =============================================================================
// COMPREHENSIVE SKILL TAXONOMY - 100+ Skills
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
      { name: "C", subcategory: "Systems" },
      { name: "Go", subcategory: "Systems" },
      { name: "Rust", subcategory: "Systems" },
      { name: "Ruby", subcategory: "Web" },
      { name: "PHP", subcategory: "Web" },
      { name: "Swift", subcategory: "Mobile" },
      { name: "Kotlin", subcategory: "Mobile" },
      { name: "Dart", subcategory: "Mobile" },
      { name: "Scala", subcategory: "Functional" },
      { name: "Elixir", subcategory: "Functional" },
      { name: "Haskell", subcategory: "Functional" },
      { name: "R", subcategory: "Data Science" },
      { name: "MATLAB", subcategory: "Scientific" },
      { name: "Perl", subcategory: "Scripting" },
    ],
  },
  {
    category: "Frontend Development",
    skills: [
      { name: "React", subcategory: "Frameworks" },
      { name: "Vue.js", subcategory: "Frameworks" },
      { name: "Angular", subcategory: "Frameworks" },
      { name: "Next.js", subcategory: "Frameworks" },
      { name: "Nuxt.js", subcategory: "Frameworks" },
      { name: "Svelte", subcategory: "Frameworks" },
      { name: "HTML5", subcategory: "Core" },
      { name: "CSS3", subcategory: "Core" },
      { name: "Tailwind CSS", subcategory: "Styling" },
      { name: "Bootstrap", subcategory: "Styling" },
      { name: "Material UI", subcategory: "Styling" },
      { name: "Sass", subcategory: "Styling" },
      { name: "Less", subcategory: "Styling" },
      { name: "Webpack", subcategory: "Build Tools" },
      { name: "Vite", subcategory: "Build Tools" },
      { name: "Redux", subcategory: "State Management" },
      { name: "MobX", subcategory: "State Management" },
      { name: "Zustand", subcategory: "State Management" },
    ],
  },
  {
    category: "Backend Development",
    skills: [
      { name: "Node.js", subcategory: "Runtime" },
      { name: "Express", subcategory: "Frameworks" },
      { name: "NestJS", subcategory: "Frameworks" },
      { name: "Django", subcategory: "Frameworks" },
      { name: "Flask", subcategory: "Frameworks" },
      { name: "FastAPI", subcategory: "Frameworks" },
      { name: "Spring Boot", subcategory: "Frameworks" },
      { name: "Ruby on Rails", subcategory: "Frameworks" },
      { name: "Laravel", subcategory: "Frameworks" },
      { name: "ASP.NET Core", subcategory: "Frameworks" },
      { name: "GraphQL", subcategory: "API" },
      { name: "REST API", subcategory: "API" },
      { name: "gRPC", subcategory: "API" },
      { name: "Microservices", subcategory: "Architecture" },
    ],
  },
  {
    category: "Database",
    skills: [
      { name: "PostgreSQL", subcategory: "SQL" },
      { name: "MySQL", subcategory: "SQL" },
      { name: "SQL Server", subcategory: "SQL" },
      { name: "Oracle", subcategory: "SQL" },
      { name: "MongoDB", subcategory: "NoSQL" },
      { name: "Redis", subcategory: "NoSQL" },
      { name: "Cassandra", subcategory: "NoSQL" },
      { name: "DynamoDB", subcategory: "NoSQL" },
      { name: "Elasticsearch", subcategory: "Search" },
      { name: "Neo4j", subcategory: "Graph" },
      { name: "Prisma", subcategory: "ORM" },
      { name: "TypeORM", subcategory: "ORM" },
      { name: "Sequelize", subcategory: "ORM" },
    ],
  },
  {
    category: "DevOps & Cloud",
    skills: [
      { name: "Docker", subcategory: "Containerization" },
      { name: "Kubernetes", subcategory: "Orchestration" },
      { name: "AWS", subcategory: "Cloud Platforms" },
      { name: "Azure", subcategory: "Cloud Platforms" },
      { name: "Google Cloud", subcategory: "Cloud Platforms" },
      { name: "Terraform", subcategory: "Infrastructure as Code" },
      { name: "Ansible", subcategory: "Configuration Management" },
      { name: "Jenkins", subcategory: "CI/CD" },
      { name: "GitLab CI", subcategory: "CI/CD" },
      { name: "GitHub Actions", subcategory: "CI/CD" },
      { name: "CircleCI", subcategory: "CI/CD" },
      { name: "Nginx", subcategory: "Web Servers" },
      { name: "Apache", subcategory: "Web Servers" },
    ],
  },
  {
    category: "Data Science & AI",
    skills: [
      { name: "Machine Learning", subcategory: "AI" },
      { name: "Deep Learning", subcategory: "AI" },
      { name: "TensorFlow", subcategory: "Frameworks" },
      { name: "PyTorch", subcategory: "Frameworks" },
      { name: "Scikit-learn", subcategory: "Frameworks" },
      { name: "Pandas", subcategory: "Data Processing" },
      { name: "NumPy", subcategory: "Data Processing" },
      { name: "Data Analysis", subcategory: "Analytics" },
      { name: "Data Visualization", subcategory: "Analytics" },
      { name: "NLP", subcategory: "AI" },
      { name: "Computer Vision", subcategory: "AI" },
    ],
  },
  {
    category: "Mobile Development",
    skills: [
      { name: "React Native", subcategory: "Cross-Platform" },
      { name: "Flutter", subcategory: "Cross-Platform" },
      { name: "iOS Development", subcategory: "Native" },
      { name: "Android Development", subcategory: "Native" },
      { name: "SwiftUI", subcategory: "Native" },
      { name: "Jetpack Compose", subcategory: "Native" },
    ],
  },
  {
    category: "Testing & QA",
    skills: [
      { name: "Jest", subcategory: "Unit Testing" },
      { name: "Mocha", subcategory: "Unit Testing" },
      { name: "Pytest", subcategory: "Unit Testing" },
      { name: "JUnit", subcategory: "Unit Testing" },
      { name: "Cypress", subcategory: "E2E Testing" },
      { name: "Selenium", subcategory: "E2E Testing" },
      { name: "Playwright", subcategory: "E2E Testing" },
    ],
  },
  {
    category: "Tools & Methodologies",
    skills: [
      { name: "Git", subcategory: "Version Control" },
      { name: "Agile", subcategory: "Methodologies" },
      { name: "Scrum", subcategory: "Methodologies" },
      { name: "Jira", subcategory: "Project Management" },
      { name: "Figma", subcategory: "Design" },
      { name: "Adobe XD", subcategory: "Design" },
      { name: "Sketch", subcategory: "Design" },
    ],
  },
];

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randomElement<T>(array: T[]): T {
  return array[randomInt(0, array.length - 1)];
}

function randomElements<T>(array: T[], count: number): T[] {
  const shuffled = [...array].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, Math.min(count, array.length));
}

// =============================================================================
// DATA GENERATORS
// =============================================================================

const firstNames = [
  "James",
  "Mary",
  "John",
  "Patricia",
  "Robert",
  "Jennifer",
  "Michael",
  "Linda",
  "William",
  "Barbara",
  "David",
  "Elizabeth",
  "Richard",
  "Susan",
  "Joseph",
  "Jessica",
  "Thomas",
  "Sarah",
  "Charles",
  "Karen",
  "Christopher",
  "Nancy",
  "Daniel",
  "Lisa",
  "Matthew",
  "Betty",
  "Anthony",
  "Margaret",
  "Mark",
  "Sandra",
  "Donald",
  "Ashley",
  "Steven",
  "Kimberly",
  "Paul",
  "Emily",
  "Andrew",
  "Donna",
  "Joshua",
  "Michelle",
  "Kenneth",
  "Carol",
  "Kevin",
  "Amanda",
  "Brian",
  "Dorothy",
  "George",
  "Melissa",
  "Edward",
  "Deborah",
  "Ronald",
  "Stephanie",
  "Timothy",
  "Rebecca",
  "Jason",
  "Sharon",
  "Jeffrey",
  "Laura",
  "Ryan",
  "Cynthia",
  "Jacob",
  "Kathleen",
  "Gary",
  "Amy",
  "Nicholas",
  "Shirley",
  "Eric",
  "Angela",
  "Jonathan",
  "Helen",
  "Stephen",
  "Anna",
  "Larry",
  "Brenda",
  "Justin",
  "Pamela",
  "Scott",
  "Nicole",
  "Brandon",
  "Emma",
  "Benjamin",
  "Samantha",
  "Samuel",
  "Katherine",
  "Raymond",
  "Christine",
  "Gregory",
  "Debra",
  "Frank",
  "Rachel",
  "Alexander",
  "Catherine",
  "Patrick",
  "Carolyn",
  "Raymond",
  "Janet",
  "JARVIS",
  "Ruth",
  "Dennis",
  "Maria",
  "Jerry",
  "Heather",
  "Tyler",
  "Diane",
];

const lastNames = [
  "Smith",
  "Johnson",
  "Williams",
  "Brown",
  "Jones",
  "Garcia",
  "Miller",
  "Davis",
  "Rodriguez",
  "Martinez",
  "Hernandez",
  "Lopez",
  "Gonzalez",
  "Wilson",
  "Anderson",
  "Thomas",
  "Taylor",
  "Moore",
  "JARVISson",
  "Martin",
  "Lee",
  "Perez",
  "Thompson",
  "White",
  "Harris",
  "Sanchez",
  "Clark",
  "Ramirez",
  "Lewis",
  "Robinson",
  "Walker",
  "Young",
  "Allen",
  "King",
  "Wright",
  "Scott",
  "Torres",
  "Nguyen",
  "Hill",
  "Flores",
  "Green",
  "Adams",
  "Nelson",
  "Baker",
  "Hall",
  "Rivera",
  "Campbell",
  "Mitchell",
  "Carter",
  "Roberts",
  "Gomez",
  "Phillips",
  "Evans",
  "Turner",
  "Diaz",
  "Parker",
  "Cruz",
  "Edwards",
  "Collins",
  "Reyes",
  "Stewart",
  "Morris",
  "Morales",
  "Murphy",
  "Cook",
  "Rogers",
  "Gutierrez",
  "Ortiz",
  "Morgan",
  "Cooper",
  "Peterson",
  "Bailey",
  "Reed",
  "Kelly",
  "Howard",
  "Ramos",
  "Kim",
  "Cox",
  "Ward",
  "Richardson",
];

const cities = [
  "New York",
  "Los Angeles",
  "Chicago",
  "Houston",
  "Phoenix",
  "Philadelphia",
  "San Antonio",
  "San Diego",
  "Dallas",
  "San Jose",
  "Austin",
  "JARVISsonville",
  "Fort Worth",
  "Columbus",
  "Charlotte",
  "San Francisco",
  "Indianapolis",
  "Seattle",
  "Denver",
  "Washington",
  "Boston",
  "Nashville",
  "Detroit",
  "Portland",
  "Las Vegas",
  "Memphis",
  "Louisville",
  "Baltimore",
  "Milwaukee",
  "Albuquerque",
  "Tucson",
  "Fresno",
  "Sacramento",
  "Kansas City",
  "Atlanta",
  "Miami",
  "Raleigh",
  "Omaha",
  "Minneapolis",
  "Cleveland",
  "Tampa",
  "Arlington",
];

const states = [
  "CA",
  "TX",
  "FL",
  "NY",
  "PA",
  "IL",
  "OH",
  "GA",
  "NC",
  "MI",
  "NJ",
  "VA",
  "WA",
  "AZ",
  "MA",
  "TN",
  "IN",
  "MO",
  "MD",
  "WI",
  "CO",
  "MN",
  "SC",
  "AL",
  "LA",
  "KY",
  "OR",
  "OK",
  "CT",
  "UT",
];

const industries = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "Retail",
  "Manufacturing",
  "Consulting",
  "Media",
  "Telecommunications",
  "Energy",
  "Real Estate",
  "Transportation",
  "Hospitality",
  "Entertainment",
  "Biotech",
  "Pharmaceuticals",
  "Aerospace",
  "Automotive",
  "E-commerce",
  "SaaS",
  "Cybersecurity",
  "Fintech",
  "Gaming",
  "Marketing",
];

const companySizes = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

const jobTitles = [
  "Software Engineer",
  "Senior Software Engineer",
  "Staff Software Engineer",
  "Principal Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "DevOps Engineer",
  "Data Scientist",
  "Data Engineer",
  "Machine Learning Engineer",
  "AI Researcher",
  "Product Manager",
  "Senior Product Manager",
  "Product Designer",
  "UX Designer",
  "UI Designer",
  "UX Researcher",
  "Engineering Manager",
  "Technical Lead",
  "Solutions Architect",
  "Cloud Architect",
  "Security Engineer",
  "QA Engineer",
  "Mobile Developer",
  "iOS Developer",
  "Android Developer",
  "Database Administrator",
  "System Administrator",
  "Network Engineer",
  "Business Analyst",
  "Scrum Master",
];

const experienceLevels = ["Entry", "Mid", "Senior", "Lead", "Principal"];

// =============================================================================
// SEED FUNCTIONS
// =============================================================================

/**
 * Seeds the skill taxonomy into the database
 */
async function seedSkills() {
  console.log("Seeding 100+ skills...");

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
  console.log(`  ✓ Created/updated ${count} skills`);
}

/**
 * Seeds system configuration values
 */
async function seedSystemConfig() {
  console.log("Seeding system configuration...");

  const systemConfigs = [
    {
      key: "site.maintenance_mode",
      value: false,
      description: "Enable/disable maintenance mode",
      category: "general",
      isPublic: true,
    },
    {
      key: "features.registration",
      value: true,
      description: "Enable/disable new user registration",
      category: "features",
      isPublic: true,
    },
    {
      key: "ai.model_version",
      value: "gemini-3-flash-preview",
      description: "AI model version for CV analysis",
      category: "ai",
      isPublic: false,
    },
    {
      key: "matching.threshold",
      value: 60,
      description: "Minimum match score threshold",
      category: "matching",
      isPublic: false,
    },
  ];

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
  console.log(`  ✓ Created/updated ${count} system configs`);
}

/**
 * Seeds 100+ companies
 */
async function seedCompanies() {
  console.log("Seeding 100+ companies...");

  const companies = [];
  for (let i = 0; i < 120; i++) {
    const companyName = `${randomElement(["Tech", "Innovative", "Global", "Digital", "Smart", "Future", "Next", "Quantum", "Cyber", "Cloud"])} ${randomElement(["Solutions", "Systems", "Labs", "Corp", "Industries", "Ventures", "Technologies", "Dynamics", "Innovations", "Group"])}`;
    const slug = `${companyName.toLowerCase().replace(/\s+/g, "-")}-${i}`;

    companies.push({
      name: companyName,
      slug,
      description: `${companyName} is a leading company in the ${randomElement(industries)} industry, providing innovative solutions to clients worldwide.`,
      industry: randomElement(industries),
      size: randomElement(companySizes),
      foundedYear: randomInt(1990, 2023),
      website: `https://${slug}.example.com`,
      city: randomElement(cities),
      state: randomElement(states),
      country: "USA",
      isVerified: Math.random() > 0.3,
    });
  }

  for (const company of companies) {
    await prisma.company.upsert({
      where: { slug: company.slug },
      update: {},
      create: company,
    });
  }

  const count = await prisma.company.count();
  console.log(`  ✓ Created ${count} companies`);
}

/**
 * Seeds 100+ employers
 */
async function seedEmployers() {
  console.log("Seeding 100+ employers...");

  const passwordHash = await hash("password123", 10);
  const companies = await prisma.company.findMany();

  for (let i = 0; i < 120; i++) {
    const firstName = randomElement(firstNames);
    const lastName = randomElement(lastNames);
    const company = randomElement(companies);
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${i}@${company.slug}.com`;

    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: UserRole.EMPLOYER,
        companyId: company.id,
        jobTitle: randomElement([
          "Recruiter",
          "HR Manager",
          "Talent Acquisition",
          "Hiring Manager",
        ]),
        emailVerified: new Date(),
        isActive: true,
      },
    });
  }

  const count = await prisma.user.count({ where: { role: UserRole.EMPLOYER } });
  console.log(`  ✓ Created ${count} employers`);
}

/**
 * Seeds 100+ job seekers with CVs
 */
async function seedJobSeekers() {
  console.log("Seeding 100+ job seekers with CVs...");

  const passwordHash = await hash("password123", 10);
  const allSkills = await prisma.skill.findMany();

  for (let i = 0; i < 120; i++) {
    const firstName = randomElement(firstNames);
    const lastName = randomElement(lastNames);
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.seeker${i}@example.com`;
    const headline = randomElement(jobTitles);

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: UserRole.JOB_SEEKER,
        headline,
        bio: `Experienced ${headline} with a passion for technology and innovation. Looking for new opportunities to grow and contribute.`,
        location: `${randomElement(cities)}, ${randomElement(states)}`,
        emailVerified: new Date(),
        isActive: true,
      },
    });

    // Create 1-3 CVs per job seeker
    const cvCount = randomInt(1, 3);
    for (let j = 0; j < cvCount; j++) {
      const cv = await prisma.cV.create({
        data: {
          userId: user.id,
          fileName: `${firstName}_${lastName}_CV_${j + 1}.pdf`,
          fileUrl: `/uploads/cvs/${user.id}/cv_${j + 1}.pdf`,
          fileSize: randomInt(50000, 500000),
          mimeType: "application/pdf",
          status: CVStatus.PROCESSED,
          processedAt: new Date(),
          title: `${headline} - ${firstName} ${lastName}`,
          summary: `Highly skilled ${headline} with ${randomInt(2, 15)} years of experience in software development and team leadership.`,
          parsedEmail: email,
          parsedPhone: `+1-${randomInt(200, 999)}-${randomInt(100, 999)}-${randomInt(1000, 9999)}`,
          parsedLocation: user.location,
          rawText: `${firstName} ${lastName}\n${headline}\n\nExperience:\n- ${randomInt(2, 15)} years in software development\n- Expert in multiple technologies\n- Strong problem-solving skills`,
          isPrimary: j === 0,
          isPublic: true,
        },
      });

      // Add skills to CV
      const cvSkills = randomElements(allSkills, randomInt(5, 15));
      for (const skill of cvSkills) {
        await prisma.cVSkill.create({
          data: {
            cvId: cv.id,
            skillId: skill.id,
            level: randomElement(Object.values(SkillLevel)),
            yearsOfExperience: randomFloat(0.5, 10),
            confidence: randomFloat(0.7, 1.0),
            mentions: randomInt(1, 5),
            isVerified: Math.random() > 0.5,
          },
        });
      }

      // Add work experiences
      const expCount = randomInt(2, 5);
      for (let k = 0; k < expCount; k++) {
        const startYear = 2024 - randomInt(1, 15);
        const endYear = k === 0 ? null : startYear + randomInt(1, 4);

        await prisma.experience.create({
          data: {
            cvId: cv.id,
            jobTitle: randomElement(jobTitles),
            companyName: `${randomElement(["Tech", "Digital", "Global"])} ${randomElement(["Corp", "Solutions", "Systems"])}`,
            location: `${randomElement(cities)}, ${randomElement(states)}`,
            startDate: new Date(startYear, randomInt(0, 11), 1),
            endDate: endYear ? new Date(endYear, randomInt(0, 11), 1) : null,
            isCurrent: k === 0 && endYear === null,
            description:
              "Developed and maintained software applications, collaborated with cross-functional teams, and delivered high-quality solutions.",
            employmentType: randomElement(Object.values(EmploymentType)),
            displayOrder: k,
          },
        });
      }

      // Add education
      const eduCount = randomInt(1, 3);
      for (let k = 0; k < eduCount; k++) {
        await prisma.education.create({
          data: {
            cvId: cv.id,
            institution: `${randomElement(["State", "Tech", "National"])} University of ${randomElement(cities)}`,
            degree: randomElement(["Bachelor's", "Master's", "PhD"]),
            fieldOfStudy: randomElement([
              "Computer Science",
              "Software Engineering",
              "Information Technology",
              "Data Science",
            ]),
            startDate: new Date(2010 + k * 4, 8, 1),
            endDate: new Date(2014 + k * 4, 5, 1),
            isCompleted: true,
            gpa: randomFloat(3.0, 4.0),
            displayOrder: k,
          },
        });
      }

      // Add certifications
      if (Math.random() > 0.5) {
        const certCount = randomInt(1, 3);
        for (let k = 0; k < certCount; k++) {
          await prisma.certification.create({
            data: {
              cvId: cv.id,
              name: randomElement([
                "AWS Certified",
                "Google Cloud Professional",
                "Microsoft Azure",
                "Certified Scrum Master",
                "PMP",
              ]),
              issuingOrg: randomElement([
                "AWS",
                "Google",
                "Microsoft",
                "Scrum Alliance",
                "PMI",
              ]),
              issueDate: new Date(2020 + k, randomInt(0, 11), 1),
              expiryDate: new Date(2023 + k, randomInt(0, 11), 1),
              isExpired: false,
            },
          });
        }
      }
    }
  }

  const count = await prisma.user.count({
    where: { role: UserRole.JOB_SEEKER },
  });
  const cvCount = await prisma.cV.count();
  console.log(`  ✓ Created ${count} job seekers with ${cvCount} CVs`);
}

/**
 * Seeds 100+ job postings
 */
async function seedJobs() {
  console.log("Seeding 100+ jobs...");

  const employers = await prisma.user.findMany({
    where: { role: UserRole.EMPLOYER },
    include: { company: true },
  });
  const allSkills = await prisma.skill.findMany();

  for (let i = 0; i < 150; i++) {
    const employer = randomElement(employers);
    const title = randomElement(jobTitles);
    const slug = `${title.toLowerCase().replace(/\s+/g, "-")}-${employer.company?.slug}-${i}`;

    const job = await prisma.job.create({
      data: {
        employerId: employer.id,
        companyId: employer.companyId!,
        title,
        slug,
        description: `We are looking for a talented ${title} to join our team. You will work on exciting projects and collaborate with a diverse team of professionals.`,
        requirements: `- ${randomInt(2, 10)}+ years of experience\n- Strong technical skills\n- Excellent communication\n- Team player`,
        responsibilities: `- Design and develop software solutions\n- Collaborate with team members\n- Participate in code reviews\n- Mentor junior developers`,
        employmentType: randomElement(Object.values(EmploymentType)),
        experienceLevel: randomElement(experienceLevels),
        location: employer.company?.city || randomElement(cities),
        isRemote: Math.random() > 0.5,
        salaryMin: randomInt(60000, 120000),
        salaryMax: randomInt(120000, 200000),
        status: randomElement([
          JobStatus.PUBLISHED,
          JobStatus.PUBLISHED,
          JobStatus.PUBLISHED,
          JobStatus.DRAFT,
        ]),
        publishedAt: new Date(),
        viewCount: randomInt(10, 500),
      },
    });

    // Add required skills
    const jobSkills = randomElements(allSkills, randomInt(3, 8));
    for (const skill of jobSkills) {
      await prisma.jobSkill.create({
        data: {
          jobId: job.id,
          skillId: skill.id,
          isRequired: Math.random() > 0.3,
          minimumLevel: randomElement(Object.values(SkillLevel)),
          yearsRequired: randomInt(1, 5),
          priority: randomInt(1, 5),
        },
      });
    }
  }

  const count = await prisma.job.count();
  console.log(`  ✓ Created ${count} jobs`);
}

/**
 * Seeds CV analyses with AI ratings
 */
async function seedAnalyses() {
  console.log("Seeding 100+ CV analyses with AI ratings...");

  const cvs = await prisma.cV.findMany();

  for (const cv of cvs) {
    // Create multiple analysis types per CV
    const analysisTypes = [
      { type: "ATS_SCORE", grade: "A" },
      { type: "OVERALL_QUALITY", grade: "B+" },
      { type: "SKILLS_ASSESSMENT", grade: "A-" },
      { type: "EXPERIENCE_REVIEW", grade: "B" },
    ];

    for (const analysisType of analysisTypes) {
      const score = randomFloat(65, 98);

      await prisma.analysis.create({
        data: {
          cvId: cv.id,
          type: analysisType.type,
          version: 1,
          score,
          grade: analysisType.grade,
          summary: `This CV demonstrates ${score > 85 ? "excellent" : score > 75 ? "strong" : "good"} ${analysisType.type.toLowerCase().replace(/_/g, " ")} with well-structured content.`,
          findings: JSON.stringify({
            strengths: [
              "Clear professional summary",
              "Relevant work experience",
              "Strong technical skills",
              "Well-formatted document",
            ],
            weaknesses: [
              "Could add more quantifiable achievements",
              "Missing some keywords for ATS optimization",
            ],
            keywords: randomElements(
              ["leadership", "agile", "cloud", "API", "database", "testing"],
              3,
            ),
          }),
          recommendations: JSON.stringify([
            "Add more quantifiable achievements with metrics",
            "Include industry-specific keywords",
            "Highlight leadership experience",
            "Add certifications section",
          ]),
          modelVersion: "gemini-3-flash-preview",
          processingTime: randomInt(1000, 5000),
          confidence: randomFloat(0.85, 0.98),
          isLatest: true,
        },
      });
    }
  }

  const count = await prisma.analysis.count();
  console.log(`  ✓ Created ${count} CV analyses`);
}

/**
 * Seeds job matches with AI scoring
 */
async function seedJobMatches() {
  console.log("Seeding 100+ job matches...");

  const cvs = await prisma.cV.findMany({ where: { isPrimary: true } });
  const jobs = await prisma.job.findMany({
    where: { status: JobStatus.PUBLISHED },
  });

  let matchCount = 0;
  for (const cv of cvs) {
    // Create 3-8 matches per CV
    const matchJobs = randomElements(jobs, randomInt(3, 8));

    for (const job of matchJobs) {
      // Check if match already exists
      const existingMatch = await prisma.jobMatch.findUnique({
        where: {
          cvId_jobId: {
            cvId: cv.id,
            jobId: job.id,
          },
        },
      });

      if (existingMatch) continue;

      const overallScore = randomFloat(55, 95);
      const skillScore = randomFloat(50, 100);
      const experienceScore = randomFloat(50, 100);
      const educationScore = randomFloat(60, 100);

      try {
        await prisma.jobMatch.create({
          data: {
            cvId: cv.id,
            jobId: job.id,
            overallScore,
            skillScore,
            experienceScore,
            educationScore,
            matchDetails: JSON.stringify({
              matchedSkills: randomInt(3, 10),
              totalSkills: randomInt(5, 12),
              experienceYears: randomInt(2, 10),
              requiredYears: randomInt(2, 8),
            }),
            strengths: JSON.stringify([
              "Strong technical skill match",
              "Relevant industry experience",
              "Educational background aligns well",
            ]),
            gaps: JSON.stringify([
              "Missing some preferred certifications",
              "Could benefit from more leadership experience",
            ]),
            status: randomElement([
              "SUGGESTED",
              "SUGGESTED",
              "SUGGESTED",
              "VIEWED",
              "INTERESTED",
              "APPLIED",
            ]),
            employerViewed: Math.random() > 0.6,
            candidateViewed: Math.random() > 0.4,
          },
        });
        matchCount++;
      } catch (error) {
        // Skip if duplicate
        continue;
      }
    }
  }

  console.log(`  ✓ Created ${matchCount} job matches`);
}

/**
 * Seeds job applications
 */
async function seedApplications() {
  console.log("Seeding 100+ applications...");

  const jobSeekers = await prisma.user.findMany({
    where: { role: UserRole.JOB_SEEKER },
  });
  const jobs = await prisma.job.findMany({
    where: { status: JobStatus.PUBLISHED },
  });

  let appCount = 0;
  for (let i = 0; i < 150; i++) {
    const jobSeeker = randomElement(jobSeekers);
    const job = randomElement(jobs);

    // Get user's primary CV
    const cv = await prisma.cV.findFirst({
      where: { userId: jobSeeker.id, isPrimary: true },
    });

    if (!cv) continue;

    try {
      await prisma.application.create({
        data: {
          jobId: job.id,
          cvId: cv.id,
          userId: jobSeeker.id,
          status: randomElement(Object.values(ApplicationStatus)),
          coverLetter: `Dear Hiring Manager,\n\nI am writing to express my strong interest in the ${job.title} position. With my background and skills, I believe I would be a great fit for your team.\n\nBest regards,\n${jobSeeker.firstName} ${jobSeeker.lastName}`,
          answers: JSON.stringify({
            question1: "Yes, I am authorized to work in the US",
            question2: "I can start within 2 weeks",
          }),
        },
      });
      appCount++;
    } catch (error) {
      // Skip if duplicate (user already applied to this job)
      continue;
    }
  }

  console.log(`  ✓ Created ${appCount} applications`);
}

/**
 * Seeds notifications
 */
async function seedNotifications() {
  console.log("Seeding notifications...");

  const users = await prisma.user.findMany();

  for (let i = 0; i < 200; i++) {
    const user = randomElement(users);
    const types = [
      {
        type: "NEW_MATCH",
        title: "New Job Match!",
        message: "We found a job that matches your profile",
      },
      {
        type: "CV_ANALYZED",
        title: "CV Analysis Complete",
        message: "Your CV has been analyzed with a score of 85/100",
      },
      {
        type: "APPLICATION_UPDATE",
        title: "Application Status Update",
        message: "Your application status has been updated",
      },
      {
        type: "NEW_MESSAGE",
        title: "New Message",
        message: "You have received a new message from an employer",
      },
    ];
    const notification = randomElement(types);

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        isRead: Math.random() > 0.5,
        readAt: Math.random() > 0.5 ? new Date() : null,
      },
    });
  }

  const count = await prisma.notification.count();
  console.log(`  ✓ Created ${count} notifications`);
}

/**
 * Seeds audit logs
 */
async function seedAuditLogs() {
  console.log("Seeding audit logs...");

  const users = await prisma.user.findMany();
  const actions = ["CREATE", "UPDATE", "DELETE", "LOGIN", "LOGOUT", "VIEW"];
  const entityTypes = ["User", "CV", "Job", "Application", "Company"];

  for (let i = 0; i < 150; i++) {
    const user = randomElement(users);

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        userEmail: user.email,
        action: randomElement(actions),
        entityType: randomElement(entityTypes),
        entityId: `entity_${randomInt(1, 1000)}`,
        ipAddress: `${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`,
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        metadata: JSON.stringify({ timestamp: new Date().toISOString() }),
      },
    });
  }

  const count = await prisma.auditLog.count();
  console.log(`  ✓ Created ${count} audit logs`);
}

/**
 * Main seed function
 */
async function main() {
  console.log("🌱 Starting comprehensive database seeding...\n");

  try {
    await seedSkills();
    await seedSystemConfig();
    await seedCompanies();
    await seedEmployers();
    await seedJobSeekers();
    await seedJobs();
    await seedAnalyses();
    await seedJobMatches();
    await seedApplications();
    await seedNotifications();
    await seedAuditLogs();

    console.log("\n✅ Database seeding completed successfully!");
    console.log("\n📊 Summary:");
    console.log(`   - Skills: ${await prisma.skill.count()}`);
    console.log(`   - Companies: ${await prisma.company.count()}`);
    console.log(`   - Users: ${await prisma.user.count()}`);
    console.log(`   - CVs: ${await prisma.cV.count()}`);
    console.log(`   - Jobs: ${await prisma.job.count()}`);
    console.log(`   - Analyses: ${await prisma.analysis.count()}`);
    console.log(`   - Job Matches: ${await prisma.jobMatch.count()}`);
    console.log(`   - Applications: ${await prisma.application.count()}`);
    console.log(`   - Notifications: ${await prisma.notification.count()}`);
    console.log(`   - Audit Logs: ${await prisma.auditLog.count()}`);
  } catch (e) {
    console.error("❌ Error during seeding:", e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
