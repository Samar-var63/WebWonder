
import User from "@/models/User"; // registers the User schema so .populate() works
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import Tournament from "@/models/Tournament";

// GET /api/tournaments?game=Valorant&skillLevel=Pro&status=Open&page=1&limit=10
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const game = searchParams.get("game");
    const skillLevel = searchParams.get("skillLevel");
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page")) || 1;
    const limit = parseInt(searchParams.get("limit")) || 10;

    const filter = {};
    if (game) filter.game = game;
    if (skillLevel) filter.skillLevel = skillLevel;
    if (status) filter.status = status;

    const skip = (page - 1) * limit;

    const [tournaments, total] = await Promise.all([
      Tournament.find(filter)
        .sort({ startDate: 1 })
        .skip(skip)
        .limit(limit)
        .populate("organizerId", "name email"),
      Tournament.countDocuments(filter),
    ]);

    return NextResponse.json({
      success: true,
      data: tournaments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET /api/tournaments error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch tournaments" },
      { status: 500 }
    );
  }
}

// POST /api/tournaments — create a new tournament (Organizer only)
export async function POST(request) {
  try {
    await connectDB();

    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 401 }
      );
    }

    if (decoded.role !== "Organizer") {
      return NextResponse.json(
        { success: false, message: "Only Organizers can create tournaments" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      name,
      description,
      game,
      skillLevel,
      format,
      capacity,
      startDate,
      endDate,
      registrationDeadline,
    } = body;

    if (!name || !game || !capacity || !startDate) {
      return NextResponse.json(
        { success: false, message: "name, game, capacity, and startDate are required" },
        { status: 400 }
      );
    }

    const tournament = await Tournament.create({
      name,
      description,
      game,
      skillLevel,
      format,
      capacity,
      startDate,
      endDate,
      registrationDeadline,
      organizerId: decoded.id,
      status: "Draft",
    });

    return NextResponse.json({ success: true, data: tournament }, { status: 201 });
  } catch (error) {
    console.error("POST /api/tournaments error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create tournament" },
      { status: 500 }
    );
  }
}