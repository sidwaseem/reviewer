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
 * - Companies and Jobs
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
    ],
  },
  {
    category: "Backend Development",
    skills: [
      { name: "Node.js", subcategory: "Runtime" },
      { name: "Express", subcategory: "Frameworks" },
      { name: "Django", subcategory: "Frameworks" },
      { name: "Spring Boot", subcategory: "Frameworks" },
      { name: "PostgreSQL", subcategory: "Database" },
      { name: "MongoDB", subcategory: "Database" },
      { name: "Redis", subcategory: "Database" },
      { name: "Docker", subcategory: "DevOps" },
      { name: "Kubernetes", subcategory: "DevOps" },
      { name: "AWS", subcategory: "Cloud" },
    ],
  },
];

// =============================================================================
// SYSTEM CONFIGURATION
// =============================================================================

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
  const passwordHash = await hash("password123", 10);

  // 1. Create Companies
  const companies = [
    {
      name: "TechCorp Inc.",
      slug: "techcorp",
      description: "A leading technology company specializing in AI solutions.",
      industry: "Technology",
      size: "51-200",
      city: "San Francisco",
      state: "CA",
      website: "https://techcorp.example.com",
    },
    {
      name: "InnovateLabs",
      slug: "innovatelabs",
      description: "Pushing the boundaries of what's possible in biotech.",
      industry: "Biotech",
      size: "11-50",
      city: "Boston",
      state: "MA",
      website: "https://innovatelabs.example.com",
    },
    {
      name: "Global Systems",
      slug: "globalsystems",
      description: "Enterprise software solutions for the modern world.",
      industry: "Software",
      size: "1000+",
      city: "New York",
      state: "NY",
      website: "https://globalsystems.example.com",
    },
  ];

  const createdCompanies = [];
  for (const companyData of companies) {
    const company = await prisma.company.upsert({
      where: { slug: companyData.slug },
      update: {},
      create: companyData,
    });
    createdCompanies.push(company);
    console.log(`  Created company: ${company.name}`);
  }

  // 2. Create Employers (linked to companies)
  const employers = [
    {
      email: "recruiter@techcorp.com",
      firstName: "Sarah",
      lastName: "Connor",
      companyIndex: 0,
      jobTitle: "Senior Recruiter",
    },
    {
      email: "hr@innovatelabs.com",
      firstName: "John",
      lastName: "Doe",
      companyIndex: 1,
      jobTitle: "HR Manager",
    },
    {
      email: "talent@globalsystems.com",
      firstName: "Emily",
      lastName: "Smith",
      companyIndex: 2,
      jobTitle: "Talent Acquisition Lead",
    },
  ];

  const createdEmployers = [];
  for (const emp of employers) {
    const employer = await prisma.user.upsert({
      where: { email: emp.email },
      update: {
        companyId: createdCompanies[emp.companyIndex].id,
      },
      create: {
        email: emp.email,
        passwordHash,
        firstName: emp.firstName,
        lastName: emp.lastName,
        role: UserRole.EMPLOYER,
        companyId: createdCompanies[emp.companyIndex].id,
        jobTitle: emp.jobTitle,
        emailVerified: new Date(),
      },
    });
    createdEmployers.push(employer);
    console.log(`  Created employer: ${employer.email}`);
  }

  // 3. Create Jobs
  const jobs = [
    {
      title: "Senior Full Stack Engineer",
      slug: "senior-full-stack-engineer",
      employerIndex: 0,
      description:
        "We are looking for an experienced Full Stack Engineer to join our core team. You will be working with React, Node.js, and PostgreSQL.",
      requirements:
        "5+ years of experience with React and Node.js.\nExperience with cloud platforms (AWS/GCP).\nStrong understanding of database design.",
      location: "San Francisco, CA",
      employmentType: EmploymentType.FULL_TIME,
      salaryMin: 140000,
      salaryMax: 180000,
      skills: ["React", "Node.js", "PostgreSQL", "AWS"],
    },
    {
      title: "Product Designer",
      slug: "product-designer",
      employerIndex: 0,
      description:
        "Join our design team to create beautiful and intuitive user experiences.",
      requirements:
        "Portfolio demonstrating strong UI/UX skills.\nProficiency in Figma.",
      location: "Remote",
      employmentType: EmploymentType.FULL_TIME,
      salaryMin: 100000,
      salaryMax: 150000,
      skills: ["Figma", "CSS3", "HTML5"],
    },
    {
      title: "Bioinformatics Researcher",
      slug: "bioinformatics-researcher",
      employerIndex: 1,
      description:
        "Analyze large biological datasets to discover new patterns.",
      requirements:
        "PhD in Bioinformatics or related field.\nExperience with Python and R.",
      location: "Boston, MA",
      employmentType: EmploymentType.FULL_TIME,
      salaryMin: 120000,
      salaryMax: 160000,
      skills: ["Python", "R", "Data Analysis"],
    },
    {
      title: "DevOps Engineer",
      slug: "devops-engineer",
      employerIndex: 2,
      description: "Manage our cloud infrastructure and CI/CD pipelines.",
      requirements:
        "Experience with Docker and Kubernetes.\nStrong scripting skills.",
      location: "New York, NY",
      employmentType: EmploymentType.CONTRACT,
      salaryMin: 130000,
      salaryMax: 170000,
      skills: ["Docker", "Kubernetes", "AWS", "Go"],
    },
  ];

  for (const jobData of jobs) {
    const employer = createdEmployers[jobData.employerIndex];

    // Find skill IDs
    const jobSkills = [];
    for (const skillName of jobData.skills) {
      const skill = await prisma.skill.findUnique({
        where: { name: skillName },
      });
      if (skill) jobSkills.push(skill);
    }

    await prisma.job.upsert({
      where: { slug: jobData.slug },
      update: {},
      create: {
        title: jobData.title,
        slug: jobData.slug,
        description: jobData.description,
        requirements: jobData.requirements,
        location: jobData.location,
        employmentType: jobData.employmentType,
        salaryMin: jobData.salaryMin,
        salaryMax: jobData.salaryMax,
        status: JobStatus.PUBLISHED,
        employerId: employer.id,
        companyId: employer.companyId!,
        skills: {
          create: jobSkills.map((skill) => ({
            skillId: skill.id,
            isRequired: true,
          })),
        },
      },
    });
    console.log(`  Created job: ${jobData.title}`);
  }

  // 4. Create Job Seekers
  const jobSeekers = [
    {
      email: "alice@example.com",
      firstName: "Alice",
      lastName: "Wonderland",
      headline: "Frontend Developer",
      bio: "Passionate about building accessible web applications.",
      location: "Austin, TX",
    },
    {
      email: "bob@example.com",
      firstName: "Bob",
      lastName: "Builder",
      headline: "DevOps Engineer",
      bio: "Automating everything.",
      location: "Seattle, WA",
    },
  ];

  for (const seeker of jobSeekers) {
    await prisma.user.upsert({
      where: { email: seeker.email },
      update: {},
      create: {
        email: seeker.email,
        passwordHash,
        firstName: seeker.firstName,
        lastName: seeker.lastName,
        headline: seeker.headline,
        bio: seeker.bio,
        location: seeker.location,
        role: UserRole.JOB_SEEKER,
        emailVerified: new Date(),
      },
    });
    console.log(`  Created job seeker: ${seeker.email}`);
  }
}

/**
 * Main seed function
 */
async function main() {
  try {
    await seedSkills();
    await seedSystemConfig();
    await seedDevelopmentData();
  } catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
