import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/authGuard";

export async function GET(request) {
  const auth = await requireAuth(request);

  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  return NextResponse.json({
    user: {
      id: auth.user.id,
      email: auth.user.email,
      role: auth.user.role,
    },
  });
}