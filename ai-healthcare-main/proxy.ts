import { NextResponse, type NextRequest } from "next/server";
import { readOrgSession } from "@/lib/admin-auth";
import { readPatientSession } from "@/lib/patient-auth";

function redirectToLogin(request: NextRequest, loginPath: string): NextResponse {
  const loginUrl = new URL(loginPath, request.url);
  const nextTarget = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  if (nextTarget && nextTarget !== "/") {
    loginUrl.searchParams.set("next", nextTarget);
  }
  return NextResponse.redirect(loginUrl);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }
    if (!readOrgSession(request)) {
      return redirectToLogin(request, "/admin/login");
    }
    return NextResponse.next();
  }

  if (pathname === "/patient" || pathname.startsWith("/patient/")) {
    if (
      pathname === "/patient/login" ||
      pathname === "/patient/emergency" ||
      pathname.startsWith("/patient/emergency/")
    ) {
      return NextResponse.next();
    }
    if (!readPatientSession(request)) {
      return redirectToLogin(request, "/patient/login");
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/patient", "/patient/:path*"],
};
