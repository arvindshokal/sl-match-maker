import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../validators/auth.js';
import { upsertScheduleSchema } from '../validators/schedule.js';
import { getSchedule, upsertSchedule } from '../controllers/scheduleController.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', getSchedule);
router.put('/', validate(upsertScheduleSchema), upsertSchedule);

export default router;
