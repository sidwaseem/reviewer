import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  createRouteContext,
  createTrackedErrorResponse,
  getProductionReport,
  recordRouteSuccess,
} from "@/lib/production";

function isAuthorized(sessionRole?: string | null, apiKey?: string | null) {
  if (apiKey && process.env.REPORTING_API_KEY && apiKey === process.env.REPORTING_API_KEY) {
    return true;
  }

  return sessionRole === "ADMIN";
}

export async function GET(request: NextRequest) {
  const context = createRouteContext(
    "admin-production-report",
    request.headers.get("x-request-id"),
  );

  try {
    const session = await getServerSession(authOptions);
    context.userId = session?.user?.id || null;

    const apiKey = request.headers.get("x-reporting-api-key");

    if (!isAuthorized(session?.user?.role, apiKey)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const windowHours = Number(request.nextUrl.searchParams.get("windowHours") || 24);
    const report = await getProductionReport(windowHours);

    await recordRouteSuccess(context, "Generated production report", {
      windowHours,
    });

    return NextResponse.json({
      success: true,
      report,
    });
  } catch (error) {
    return createTrackedErrorResponse(error, request, context);
  }
}
