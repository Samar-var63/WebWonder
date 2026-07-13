import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Player from "@/models/Player";
import { requireAuth } from "@/lib/authGuard";

export async function GET(request) {
  const auth = await requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    await connectDB();
    const player = await Player.findOne({ userId: auth.user.id });

    if (!player) {
      return NextResponse.json({ message: "No player profile found yet." }, { status: 404 });
    }

    return NextResponse.json({ player });
  } catch (error) {
    console.error("Get profile error:", error);
    return NextResponse.json({ message: "Something went wrong." }, { status: 500 });
  }
}

export async function POST(request) {
  const auth = await requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const { gamertag, game, skillLevel } = await request.json();

    if (!gamertag || !game) {
      return NextResponse.json({ message: "Gamertag and game are required." }, { status: 400 });
    }

    await connectDB();

    const existing = await Player.findOne({ userId: auth.user.id });
    if (existing) {
      return NextResponse.json({ message: "Profile already exists. Use PUT to update it." }, { status: 409 });
    }

    const player = await Player.create({
      userId: auth.user.id,
      gamertag,
      game,
      skillLevel: skillLevel || "Beginner",
    });

    return NextResponse.json({ message: "Player profile created.", player }, { status: 201 });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ message: "That gamertag is already taken." }, { status: 409 });
    }
    console.error("Create profile error:", error);
    return NextResponse.json({ message: "Something went wrong." }, { status: 500 });
  }
}

export async function PUT(request) {
  const auth = await requireAuth(request);
  if (auth.error) {
    return NextResponse.json({ message: auth.error }, { status: auth.status });
  }

  try {
    const updates = await request.json();

    const allowedFields = ["gamertag", "game", "skillLevel"];
    const safeUpdates = {};
    for (const field of allowedFields) {
      if (updates[field] !== undefined) safeUpdates[field] = updates[field];
    }

    await connectDB();
    const player = await Player.findOneAndUpdate(
      { userId: auth.user.id },
      { $set: safeUpdates },
      { new: true, runValidators: true }
    );

    if (!player) {
      return NextResponse.json({ message: "No player profile found." }, { status: 404 });
    }

    return NextResponse.json({ message: "Profile updated.", player });
  } catch (error) {
    if (error.code === 11000) {
      return NextResponse.json({ message: "That gamertag is already taken." }, { status: 409 });
    }
    console.error("Update profile error:", error);
    return NextResponse.json({ message: "Something went wrong." }, { status: 500 });
  }
}