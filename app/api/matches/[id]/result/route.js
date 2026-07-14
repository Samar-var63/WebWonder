import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import Match from "@/models/Match";
import Player from "@/models/player";

// PATCH /api/matches/:id/result — report a match result (Organizer only)
export async function PATCH(request, { params }) {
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
    if (!decoded || decoded.role !== "Organizer") {
      return NextResponse.json(
        { success: false, message: "Only Organizers can report match results" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { winnerId } = body;

    if (!winnerId) {
      return NextResponse.json(
        { success: false, message: "winnerId is required" },
        { status: 400 }
      );
    }

    let updatedMatch;

    await session.withTransaction(async () => {
      const match = await Match.findById(id).session(session);

      if (!match) {
        throw new Error("MATCH_NOT_FOUND");
      }

      if (match.status === "Completed") {
        throw new Error("MATCH_ALREADY_COMPLETED");
      }

      const winnerIsParticipant = match.players.some(
        (p) => p.toString() === winnerId
      );
      if (!winnerIsParticipant) {
        throw new Error("WINNER_NOT_IN_MATCH");
      }

      match.winnerId = winnerId;
      match.status = "Completed";
      await match.save({ session });

      for (const playerId of match.players) {
        const isWinner = playerId.toString() === winnerId;
        await Player.findByIdAndUpdate(
          playerId,
          {
            $inc: {
              "stats.matches": 1,
              "stats.wins": isWinner ? 1 : 0,
            },
          },
          { session }
        );
      }

      updatedMatch = match;
    });

    return NextResponse.json({
      success: true,
      message: "Match result recorded",
      data: updatedMatch,
    });
  } catch (error) {
    console.error("PATCH /api/matches/:id/result error:", error);

    const errorMap = {
      MATCH_NOT_FOUND: { status: 404, message: "Match not found" },
      MATCH_ALREADY_COMPLETED: { status: 409, message: "This match result has already been recorded" },
      WINNER_NOT_IN_MATCH: { status: 400, message: "Winner must be one of the match participants" },
    };

    const mapped = errorMap[error.message];
    if (mapped) {
      return NextResponse.json(
        { success: false, message: mapped.message },
        { status: mapped.status }
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to report match result" },
      { status: 500 }
    );
  } finally {
    if (session) await session.endSession();
  }
}