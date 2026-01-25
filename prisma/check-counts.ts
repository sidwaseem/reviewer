import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function checkCounts() {
    console.log("\n📊 Database Record Counts:\n");
    console.log("  Skills:", await prisma.skill.count());
    console.log("  Companies:", await prisma.company.count());
    console.log("  Users:", await prisma.user.count());
    console.log("  CVs:", await prisma.cV.count());
    console.log("  CV Skills:", await prisma.cVSkill.count());
    console.log("  Experiences:", await prisma.experience.count());
    console.log("  Education:", await prisma.education.count());
    console.log("  Certifications:", await prisma.certification.count());
    console.log("  Jobs:", await prisma.job.count());
    console.log("  Job Skills:", await prisma.jobSkill.count());
    console.log("  Analyses:", await prisma.analysis.count());
    console.log("  Job Matches:", await prisma.jobMatch.count());
    console.log("  Applications:", await prisma.application.count());
    console.log("  Notifications:", await prisma.notification.count());
    console.log("  Audit Logs:", await prisma.auditLog.count());

    await prisma.$disconnect();
}

checkCounts();
