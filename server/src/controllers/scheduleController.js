import { MatchSchedule, WEEKDAY_LABELS } from '../models/MatchSchedule.js';
import { ensureAdminCompany } from '../utils/companyScope.js';

export async function getSchedule(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    let schedule = await MatchSchedule.findOne({ companyId });
    if (!schedule) {
      schedule = await MatchSchedule.create({
        companyId,
        enabled: false,
        dayOfWeek: 4,
        hour: 18,
        minute: 30,
        title: 'Office Match',
        timezone: process.env.SCHEDULE_TZ || 'Asia/Kolkata',
      });
    }

    return res.json({
      schedule: schedule.toSafeJSON(),
      weekdays: WEEKDAY_LABELS,
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertSchedule(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const {
      enabled,
      dayOfWeek,
      hour,
      minute,
      title,
      timezone,
    } = req.body;

    const schedule = await MatchSchedule.findOneAndUpdate(
      { companyId },
      {
        $set: {
          enabled,
          dayOfWeek,
          hour,
          minute,
          title: title || 'Office Match',
          timezone: timezone || process.env.SCHEDULE_TZ || 'Asia/Kolkata',
        },
        $setOnInsert: { companyId },
      },
      { new: true, upsert: true }
    );

    return res.json({
      schedule: schedule.toSafeJSON(),
      weekdays: WEEKDAY_LABELS,
    });
  } catch (err) {
    next(err);
  }
}
