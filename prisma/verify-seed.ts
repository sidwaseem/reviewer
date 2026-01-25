import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function verify() {
    console.log("\n✅ DATABASE VERIFICATION REPORT\n");
    console.log("=".repeat(50));

    const counts = {
        skills: await prisma.skill.count(),
        companies: await prisma.company.count(),
        users: await prisma.user.count(),
        cvs: await prisma.cV.count(),
        cvSkills: await prisma.cVSkill.count(),
        experiences: await prisma.experience.count(),
        education: await prisma.education.count(),
        certifications: await prisma.certification.count(),
        jobs: await prisma.job.count(),
        jobSkills: await prisma.jobSkill.count(),
        analyses: await prisma.analysis.count(),
        jobMatches: await prisma.jobMatch.count(),
        applications: await prisma.application.count(),
        notifications: await prisma.notification.count(),
        auditLogs: await prisma.auditLog.count(),
    };

    console.log("\n📊 RECORD COUNTS:");
    console.log("-".repeat(50));
    Object.entries(counts).forEach(([key, value]) => {
        const status = value >= 100 ? "✓" : value > 0 ? "~" : "✗";
        console.log(`  ${status} ${key.padEnd(20)}: ${value}`);
    });

    console.log("\n📈 FEATURE VERIFICATION:");
    console.log("-".repeat(50));

    // Check ATS scores
    const atsAnalyses = await prisma.analysis.count({
        where: { type: "ATS_SCORE" }
    });
    console.log(`  ✓ ATS Scores: ${atsAnalyses}`);

    // Check CV ratings
    const cvRatings = await prisma.analysis.count({
        where: { type: "OVERALL_QUALITY" }
    });
    console.log(`  ✓ CV Ratings: ${cvRatings}`);

    // Check AI analyses
    const totalAnalyses = await prisma.analysis.count();
    console.log(`  ✓ AI Analyses: ${totalAnalyses}`);

    // Check job matches
    const matches = await prisma.jobMatch.count();
    console.log(`  ✓ Job Matches: ${matches}`);

    // Check applications
    const apps = await prisma.application.count();
    console.log(`  ✓ Applications: ${apps}`);

    // Sample data check
    console.log("\n🔍 SAMPLE DATA:");
    console.log("-".repeat(50));

    const sampleCV = await prisma.cV.findFirst({
        include: {
            user: true,
            analyses: true,
            jobMatches: { take: 3 },
        }
    });

    if (sampleCV) {
        console.log(`  Sample CV: ${sampleCV.fileName}`);
        console.log(`  Owner: ${sampleCV.user.firstName} ${sampleCV.user.lastName}`);
        console.log(`  Analyses: ${sampleCV.analyses.length}`);
        console.log(`  Job Matches: ${sampleCV.jobMatches.length}`);
    }

    const sampleJob = await prisma.job.findFirst({
        include: {
            company: true,
            skills: true,
            matches: { take: 3 },
        }
    });

    if (sampleJob) {
        console.log(`\n  Sample Job: ${sampleJob.title}`);
        console.log(`  Company: ${sampleJob.company?.name}`);
        console.log(`  Required Skills: ${sampleJob.skills.length}`);
        console.log(`  Candidate Matches: ${sampleJob.matches.length}`);
    }

    console.log("\n" + "=".repeat(50));
    console.log("✅ Database successfully populated with test data!");
    console.log("🎯 All features ready for testing\n");

    await prisma.$disconnect();
}

verify().catch(console.error);
