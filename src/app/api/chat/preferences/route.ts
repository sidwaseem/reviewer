import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Forward to AI service
    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/preferences?user_id=${session.user.id}`,
      { method: 'GET' }
    );

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to fetch preferences' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      id: data.id,
      userId: data.user_id,
      preferredRoles: data.preferred_roles,
      preferredLocations: data.preferred_locations,
      remotePreference: data.remote_preference,
      industries: data.industries,
      companySize: data.company_size,
      salaryMin: data.salary_min,
      salaryMax: data.salary_max,
      salaryCurrency: data.salary_currency,
      jobSearchStatus: data.job_search_status,
      experienceLevel: data.experience_level,
      employmentType: data.employment_type,
      mustHaveSkills: data.must_have_skills,
      niceToHaveSkills: data.nice_to_have_skills,
      dealBreakers: data.deal_breakers,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    });
  } catch (error) {
    console.error('Error fetching preferences:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();

    // Forward to AI service
    const response = await fetch(
      `${AI_SERVICE_URL}/api/chat/preferences?user_id=${session.user.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return NextResponse.json(
        { error: error.detail || 'Failed to update preferences' },
        { status: response.status }
      );
    }

    const data = await response.json();

    return NextResponse.json({
      id: data.id,
      userId: data.user_id,
      preferredRoles: data.preferred_roles,
      preferredLocations: data.preferred_locations,
      remotePreference: data.remote_preference,
      industries: data.industries,
      companySize: data.company_size,
      salaryMin: data.salary_min,
      salaryMax: data.salary_max,
      salaryCurrency: data.salary_currency,
      jobSearchStatus: data.job_search_status,
      experienceLevel: data.experience_level,
      employmentType: data.employment_type,
      mustHaveSkills: data.must_have_skills,
      niceToHaveSkills: data.nice_to_have_skills,
      dealBreakers: data.deal_breakers,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    });
  } catch (error) {
    console.error('Error updating preferences:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
