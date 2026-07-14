import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import Match from "@/models/Match";
import Player from "@/models/player";
import Tournament from "@/models/Tournament";

// POST /api/matches — create a match (Organizer only)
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
    if (!decoded || decoded.role !== "Organizer") {
      return NextResponse.json(
        { success: false, message: "Only Organizers can create matches" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { tournamentId, players, round, scheduledAt } = body;

    if (!tournamentId || !players || players.length < 2) {
      return NextResponse.json(
        { success: false, message: "tournamentId and at least 2 players are required" },
        { status: 400 }
      );
    }

    const tournament = await Tournament.findById(tournamentId);
    if (!tournament) {
      return NextResponse.json(
        { success: false, message: "Tournament not found" },
        { status: 404 }
      );
    }

    const match = await Match.create({
      tournamentId,
      players,
      round,
      scheduledAt,
      status: "Scheduled",
    });

    return NextResponse.json({ success: true, data: match }, { status: 201 });
  } catch (error) {
    console.error("POST /api/matches error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create match" },
      { status: 500 }
    );
  }
}

// GET /api/matches?tournamentId=... — list matches
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const tournamentId = searchParams.get("tournamentId");

    const filter = {};
    if (tournamentId) filter.tournamentId = tournamentId;

    const matches = await Match.find(filter)
      .populate("players", "gamertag")
      .populate("winnerId", "gamertag");

    return NextResponse.json({ success: true, data: matches });
  } catch (error) {
    console.error("GET /api/matches error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch matches" },
      { status: 500 }
    );
  }
}