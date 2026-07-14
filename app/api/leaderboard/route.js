import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Player from "@/models/player";

// GET /api/leaderboard?game=Valorant&limit=50
// Ranks players by points (wins * 3), tie-broken by total matches played (fewer is better)
export async function GET(request) {
  try {
    await connectDB();

    const { searchParams } = new URL(request.url);
    const game = searchParams.get("game");
    const limit = parseInt(searchParams.get("limit")) || 50;

    const filter = {};
    if (game) filter.game = game;

    const players = await Player.find(filter)
      .populate("userId", "name")
      .lean();

    const leaderboard = players
      .map((player) => ({
        playerId: player._id,
        gamertag: player.gamertag,
        name: player.userId?.name,
        game: player.game,
        skillLevel: player.skillLevel,
        wins: player.stats?.wins || 0,
        matches: player.stats?.matches || 0,
        points: (player.stats?.wins || 0) * 3,
        winRate:
          player.stats?.matches > 0
            ? Number(((player.stats.wins / player.stats.matches) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return a.matches - b.matches;
      })
      .slice(0, limit)
      .map((entry, index) => ({ rank: index + 1, ...entry }));

    return NextResponse.json({ success: true, data: leaderboard });
  } catch (error) {
    console.error("GET /api/leaderboard error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch leaderboard" },
      { status: 500 }
    );
  }
}