import mongoose from "mongoose";

const MatchSchema = new mongoose.Schema(
  {
    tournamentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Tournament",
      required: true,
    },
    players: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Player",
        required: true,
      },
    ],
    winnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      default: null,
    },
    status: {
      type: String,
      enum: ["Scheduled", "InProgress", "Completed", "Cancelled"],
      default: "Scheduled",
    },
    round: {
      type: Number,
      default: 1,
    },
    scheduledAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Match || mongoose.model("Match", MatchSchema);