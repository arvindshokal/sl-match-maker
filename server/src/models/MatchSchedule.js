import mongoose from 'mongoose';

const matchScheduleSchema = new mongoose.Schema(
  {
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      unique: true,
      index: true,
    },
    enabled: {
      type: Boolean,
      default: false,
    },
    dayOfWeek: {
      type: Number,
      required: true,
      min: 0,
      max: 6,
      default: 4, // Thursday
    },
    hour: {
      type: Number,
      required: true,
      min: 0,
      max: 23,
      default: 18,
    },
    minute: {
      type: Number,
      required: true,
      min: 0,
      max: 59,
      default: 30,
    },
    title: {
      type: String,
      trim: true,
      default: 'Office Match',
    },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
    },
    /** YYYY-MM-DD in schedule timezone — last day a match was auto-created */
    lastCreatedDateKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

matchScheduleSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    companyId: this.companyId.toString(),
    enabled: this.enabled,
    dayOfWeek: this.dayOfWeek,
    hour: this.hour,
    minute: this.minute,
    title: this.title,
    timezone: this.timezone,
    lastCreatedDateKey: this.lastCreatedDateKey,
  };
};

export const MatchSchedule = mongoose.model('MatchSchedule', matchScheduleSchema);

export const WEEKDAY_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
