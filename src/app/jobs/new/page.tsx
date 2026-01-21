import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import JobPostingForm from "@/components/jobs/JobPostingForm";

export const metadata: Metadata = {
  title: "Post a Job - Reviewer",
  description: "Create a new job posting to find the best talent.",
};

export default async function NewJobPage() {
  const session = await getServerSession(authOptions);

  if (!session || !session.user) {
    redirect("/login?callbackUrl=/jobs/new");
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <JobPostingForm />
    </div>
  );
}
