import mongoose from 'mongoose';

const skillValue = {
  type: Number,
  required: true,
  min: 0,
  max: 100,
};

const memberSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    skills: {
      batting: skillValue,
      bowling: skillValue,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

memberSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    companyId: this.companyId.toString(),
    name: this.name,
    skills: {
      batting: this.skills.batting,
      bowling: this.skills.bowling,
    },
    active: this.active,
    createdAt: this.createdAt,
  };
};

export const Member = mongoose.model('Member', memberSchema);
