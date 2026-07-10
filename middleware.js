import { NextResponse } from "next/server";
import { verifyToken } from "./lib/auth";

const PROTECTED_ROUTES = ["/dashboard", "/profile", "/teams", "/tournaments/manage"];

const ROLE_RESTRICTED_ROUTES = {
  "/tournaments/manage": ["Organizer"],
  "/teams/manage": ["Captain", "Organizer"],
};

export function middleware(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("token")?.value;

  const isProtected = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
  if (!isProtected) {
    return NextResponse.next();
  }

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  for (const [routePrefix, allowedRoles] of Object.entries(ROLE_RESTRICTED_ROUTES)) {
    if (pathname.startsWith(routePrefix) && !allowedRoles.includes(decoded.role)) {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/profile/:path*", "/teams/:path*", "/tournaments/manage/:path*"],
};