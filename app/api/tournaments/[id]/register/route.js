import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import Tournament from "@/models/Tournament";
import Player from "@/models/player";

// POST /api/tournaments/:id/register — register the logged-in player for a tournament
export async function POST(request, { params }) {
  let session;

  try {
    await connectDB();
    session = await mongoose.startSession();
    const { id } = await params;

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

    const player = await Player.findOne({ userId: decoded.id });
    if (!player) {
      return NextResponse.json(
        { success: false, message: "You need a player profile to register for tournaments" },
        { status: 400 }
      );
    }

    let resultTournament;

    await session.withTransaction(async () => {
      const tournament = await Tournament.findById(id).session(session);

      if (!tournament) {
        throw new Error("TOURNAMENT_NOT_FOUND");
      }

      if (tournament.status !== "Open") {
        throw new Error("TOURNAMENT_NOT_OPEN");
      }

      const alreadyRegistered = tournament.registeredPlayers.some(
        (pId) => pId.toString() === player._id.toString()
      );
      if (alreadyRegistered) {
        throw new Error("ALREADY_REGISTERED");
      }

      if (tournament.registeredCount >= tournament.capacity) {
        throw new Error("TOURNAMENT_FULL");
      }

      tournament.registeredPlayers.push(player._id);
      tournament.registeredCount += 1;

      await tournament.save({ session });

      resultTournament = tournament;
    });

    return NextResponse.json({
      success: true,
      message: "Successfully registered for tournament",
      data: resultTournament,
    });
  } catch (error) {
    console.error("POST /api/tournaments/:id/register error:", error);

    const errorMap = {
      TOURNAMENT_NOT_FOUND: { status: 404, message: "Tournament not found" },
      TOURNAMENT_NOT_OPEN: { status: 400, message: "This tournament is not open for registration" },
      ALREADY_REGISTERED: { status: 409, message: "You are already registered for this tournament" },
      TOURNAMENT_FULL: { status: 409, message: "This tournament is already full" },
    };

    const mapped = errorMap[error.message];
    if (mapped) {
      return NextResponse.json(
        { success: false, message: mapped.message },
        { status: mapped.status }
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to register for tournament" },
      { status: 500 }
    );
  } finally {
    await session.endSession();
  }
}