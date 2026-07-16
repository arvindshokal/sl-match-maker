import mongoose from 'mongoose';

const MATCH_STATUSES = ['draft', 'selecting', 'generated', 'finalized'];

const matchSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    matchDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: MATCH_STATUSES,
      default: 'selecting',
    },
    selectedMemberIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Member',
      },
    ],
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

matchSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    companyId: this.companyId.toString(),
    title: this.title,
    matchDate: this.matchDate,
    status: this.status,
    selectedMemberIds: (this.selectedMemberIds || []).map((id) => id.toString()),
    createdAt: this.createdAt,
  };
};

export const Match = mongoose.model('Match', matchSchema);
export { MATCH_STATUSES };
