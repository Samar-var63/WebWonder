import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { verifyToken } from "@/lib/auth";
import Tournament from "@/models/Tournament";

// GET /api/tournaments/:id
export async function GET(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;

    const tournament = await Tournament.findById(id).populate("organizerId", "name email");

    if (!tournament) {
      return NextResponse.json(
        { success: false, message: "Tournament not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: tournament });
  } catch (error) {
    console.error("GET /api/tournaments/:id error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch tournament" },
      { status: 500 }
    );
  }
}

// PATCH /api/tournaments/:id — update (Organizer who owns it only)
export async function PATCH(request, { params }) {
  try {
    await connectDB();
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

    const tournament = await Tournament.findById(id);
    if (!tournament) {
      return NextResponse.json(
        { success: false, message: "Tournament not found" },
        { status: 404 }
      );
    }

    if (tournament.organizerId.toString() !== decoded.id) {
      return NextResponse.json(
        { success: false, message: "Only the organizer who created this tournament can update it" },
        { status: 403 }
      );
    }

    const body = await request.json();

    delete body.organizerId;
    delete body.registeredCount;
    delete body.registeredPlayers;

    Object.assign(tournament, body);
    await tournament.save();

    return NextResponse.json({ success: true, data: tournament });
  } catch (error) {
    console.error("PATCH /api/tournaments/:id error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to update tournament" },
      { status: 500 }
    );
  }
}

// DELETE /api/tournaments/:id — (Organizer who owns it only)
export async function DELETE(request, { params }) {
  try {
    await connectDB();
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

    const tournament = await Tournament.findById(id);
    if (!tournament) {
      return NextResponse.json(
        { success: false, message: "Tournament not found" },
        { status: 404 }
      );
    }

    if (tournament.organizerId.toString() !== decoded.id) {
      return NextResponse.json(
        { success: false, message: "Only the organizer who created this tournament can delete it" },
        { status: 403 }
      );
    }

    await tournament.deleteOne();

    return NextResponse.json({ success: true, message: "Tournament deleted" });
  } catch (error) {
    console.error("DELETE /api/tournaments/:id error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to delete tournament" },
      { status: 500 }
    );
  }
}