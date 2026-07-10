import { verifyToken } from "./auth";

export async function requireAuth(request, allowedRoles = []) {
  const token = request.cookies.get("token")?.value;

  if (!token) {
    return { error: "Not authenticated. Please log in.", status: 401 };
  }

  const decoded = verifyToken(token);

  if (!decoded) {
    return { error: "Invalid or expired session. Please log in again.", status: 401 };
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
    return { error: "You do not have permission to perform this action.", status: 403 };
  }

  return { user: decoded };
}