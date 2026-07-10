import mongoose from "mongoose";

const PlayerSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    gamertag: {
      type: String,
      required: [true, "Gamertag is required"],
      unique: true,
      trim: true,
      minlength: 3,
      maxlength: 20,
    },
    game: {
      type: String,
      required: [true, "Primary game is required"],
      trim: true,
    },
    skillLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced", "Pro"],
      default: "Beginner",
    },
    stats: {
      wins: { type: Number, default: 0 },
      matches: { type: Number, default: 0 },
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.models.Player || mongoose.model("Player", PlayerSchema);