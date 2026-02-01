import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import CVDetailView from "@/components/cv/CVDetailView";

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function CVDetailPage({ params }: PageProps) {
  const session = await getServerSession(authOptions);
  const resolvedParams = await params;

  if (!session || !session.user) {
    redirect("/login");
  }

  const cv = await prisma.cV.findUnique({
    where: {
      id: resolvedParams.id,
      deletedAt: null, // Don't show deleted CVs
    },
    include: {
      // Get the latest ATS analysis specifically (not SKILLS type)
      analyses: {
        where: {
          type: "ATS",
          isLatest: true,
        },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      skills: {
        include: {
          skill: true,
        },
      },
      jobMatches: {
        orderBy: { overallScore: "desc" },
        include: {
          job: {
            include: {
              company: true,
            },
          },
        },
      },
    },
  });

  if (!cv) {
    notFound();
  }

  if (cv.userId !== (session.user as any).id) {
    // For now, strict ownership check.
    // Later, employers might view candidates if public.
    if (!cv.isPublic) {
      return <div>Access Denied</div>;
    }
  }

  return <CVDetailView cv={cv} />;
}
