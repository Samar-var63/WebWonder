import mongoose from "mongoose";

const TournamentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tournament name is required"],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    game: {
      type: String,
      required: [true, "Game is required"],
      trim: true,
      index: true,
    },
    skillLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "Pro", "Open"],
      default: "Open",
      index: true,
    },
    organizerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["Draft", "Open", "InProgress", "Completed", "Cancelled"],
      default: "Draft",
      index: true,
    },
    format: {
      type: String,
      enum: ["SingleElimination", "DoubleElimination", "RoundRobin"],
      default: "SingleElimination",
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: [2, "Capacity must be at least 2"],
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    registeredPlayers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Player",
      },
    ],
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },
    endDate: {
      type: Date,
    },
    registrationDeadline: {
      type: Date,
    },
  },
  { timestamps: true }
);

TournamentSchema.index({ game: 1, status: 1 });

TournamentSchema.pre("save", function () {
  if (this.registeredCount > this.capacity) {
    throw new Error("Registered count cannot exceed capacity");
  }
});

export default mongoose.models.Tournament || mongoose.model("Tournament", TournamentSchema);