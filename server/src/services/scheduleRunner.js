import cron from 'node-cron';
import { Match } from '../models/Match.js';
import { MatchSchedule } from '../models/MatchSchedule.js';
import { Team } from '../models/Team.js';
import {
  createCompanyMatch,
  autoGenerateTeamsForMatch,
} from './matchTeams.js';
import {
  zonedNow,
  zonedDateTime,
  minutesBetween,
} from '../utils/timezone.js';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function titleForDay(baseTitle, dayOfWeek) {
  const day = WEEKDAY_SHORT[dayOfWeek] || 'Match';
  return `${baseTitle}`.includes(day) ? baseTitle : `${day} ${baseTitle}`;
}

async function findTodaysScheduledMatch(companyId, matchDate, title) {
  const start = new Date(matchDate);
  start.setMinutes(start.getMinutes() - 1);
  const end = new Date(matchDate);
  end.setMinutes(end.getMinutes() + 1);

  return Match.findOne({
    companyId,
    matchDate: { $gte: start, $lte: end },
    title,
  });
}

async function processSchedule(schedule) {
  const tz = schedule.timezone || 'Asia/Kolkata';
  const nowParts = zonedNow(tz);
  const now = new Date();

  if (nowParts.weekday !== schedule.dayOfWeek) {
    return;
  }

  const matchDate = zonedDateTime(
    nowParts.year,
    nowParts.month,
    nowParts.day,
    schedule.hour,
    schedule.minute,
    tz
  );

  const title = titleForDay(schedule.title || 'Office Match', schedule.dayOfWeek);
  const dateKey = nowParts.dateKey;

  // 1) Ensure match exists for today (create early so squad can be tweaked)
  let match = await findTodaysScheduledMatch(
    schedule.companyId,
    matchDate,
    title
  );

  if (!match && schedule.lastCreatedDateKey !== dateKey) {
    match = await createCompanyMatch({
      companyId: schedule.companyId,
      title,
      matchDate,
    });
    schedule.lastCreatedDateKey = dateKey;
    await schedule.save();
    console.log(
      `[schedule] Created match "${title}" for company ${schedule.companyId} at ${matchDate.toISOString()}`
    );
  }

  if (!match) {
    match = await findTodaysScheduledMatch(
      schedule.companyId,
      matchDate,
      title
    );
  }
  if (!match) return;

  // 2) Auto-generate teams ~1 hour before kickoff
  const minutesUntil = minutesBetween(matchDate, now);
  // Window: from 60 min before until match start (retry-safe each minute)
  if (minutesUntil <= 60 && minutesUntil > 0) {
    const teamCount = await Team.countDocuments({ matchId: match._id });
    if (
      teamCount < 2 &&
      match.status !== 'generated' &&
      match.status !== 'finalized'
    ) {
      const result = await autoGenerateTeamsForMatch(match);
      if (result) {
        console.log(
          `[schedule] Auto-generated teams for match ${match._id} (${Math.round(minutesUntil)}m before start)`
        );
      }
    }
  }
}

export async function runScheduleTick() {
  const schedules = await MatchSchedule.find({ enabled: true });
  for (const schedule of schedules) {
    try {
      await processSchedule(schedule);
    } catch (err) {
      console.error(
        `[schedule] Error for company ${schedule.companyId}:`,
        err.message
      );
    }
  }
}

export function startScheduleRunner() {
  // Every minute
  cron.schedule('* * * * *', () => {
    runScheduleTick().catch((err) => {
      console.error('[schedule] tick failed:', err);
    });
  });
  console.log('[schedule] Runner started (every minute)');
  // Run once on boot
  runScheduleTick().catch((err) => {
    console.error('[schedule] initial tick failed:', err);
  });
}
