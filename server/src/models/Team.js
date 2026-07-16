import mongoose from 'mongoose';

const teamSchema = new mongoose.Schema(
  {
    matchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Match',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    captainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Member',
      default: null,
    },
    memberIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Member',
      },
    ],
    generationMethod: {
      type: String,
      enum: ['auto', 'manual'],
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

teamSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    matchId: this.matchId.toString(),
    name: this.name,
    captainId: this.captainId ? this.captainId.toString() : null,
    memberIds: (this.memberIds || []).map((id) => id.toString()),
    generationMethod: this.generationMethod,
    createdAt: this.createdAt,
  };
};

export const Team = mongoose.model('Team', teamSchema);
