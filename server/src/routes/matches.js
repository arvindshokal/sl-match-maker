import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../validators/auth.js';
import {
  createMatchSchema,
  updateMatchSchema,
  selectionSchema,
  generateTeamsSchema,
  manualTeamsSchema,
  swapSchema,
  captainSchema,
} from '../validators/matches.js';
import {
  listMatches,
  createMatch,
  getMatch,
  updateMatch,
  updateSelection,
  deleteMatch,
  listTeams,
  generateMatchTeams,
  regenerateMatchTeams,
  createManualTeams,
  swapTeamMembers,
  setTeamCaptain,
} from '../controllers/matchesController.js';
import { exportMatchImage } from '../controllers/imageController.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', listMatches);
router.post('/', validate(createMatchSchema), createMatch);
router.get('/:id', getMatch);
router.put('/:id', validate(updateMatchSchema), updateMatch);
router.put('/:id/selection', validate(selectionSchema), updateSelection);
router.delete('/:id', deleteMatch);

router.get('/:id/teams', listTeams);
router.post(
  '/:id/teams/generate',
  validate(generateTeamsSchema),
  generateMatchTeams
);
router.post(
  '/:id/teams/regenerate',
  validate(generateTeamsSchema),
  regenerateMatchTeams
);
router.post('/:id/teams/manual', validate(manualTeamsSchema), createManualTeams);
router.put(
  '/:id/teams/:teamId/swap',
  validate(swapSchema),
  swapTeamMembers
);
router.put(
  '/:id/teams/:teamId/captain',
  validate(captainSchema),
  setTeamCaptain
);

router.get('/:id/image', exportMatchImage);

export default router;
