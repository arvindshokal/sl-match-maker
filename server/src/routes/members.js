import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../validators/auth.js';
import {
  createMemberSchema,
  updateMemberSchema,
} from '../validators/members.js';
import {
  listMembers,
  createMember,
  updateMember,
  deleteMember,
} from '../controllers/membersController.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/', listMembers);
router.post('/', validate(createMemberSchema), createMember);
router.put('/:id', validate(updateMemberSchema), updateMember);
router.delete('/:id', deleteMember);

export default router;
