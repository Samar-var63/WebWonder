import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import Player from "@/models/player";

// POST /api/players — create a Player profile for the logged-in user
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

    const existingPlayer = await Player.findOne({ userId: decoded.id });
    if (existingPlayer) {
      return NextResponse.json(
        { success: false, message: "Player profile already exists for this user" },
        { status: 409 }
      );
    }

    const body = await request.json();
    const { gamertag, game, skillLevel } = body;

    if (!gamertag || !game) {
      return NextResponse.json(
        { success: false, message: "gamertag and game are required" },
        { status: 400 }
      );
    }

    const player = await Player.create({
      userId: decoded.id,
      gamertag,
      game,
      skillLevel,
    });

    return NextResponse.json({ success: true, data: player }, { status: 201 });
  } catch (error) {
    console.error("POST /api/players error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create player profile" },
      { status: 500 }
    );
  }
}

// GET /api/players — list players (basic, for testing/browsing)
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const game = searchParams.get("game");

    const filter = {};
    if (game) filter.game = game;

    const players = await Player.find(filter).populate("userId", "name email");

    return NextResponse.json({ success: true, data: players });
  } catch (error) {
    console.error("GET /api/players error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch players" },
      { status: 500 }
    );
  }
}