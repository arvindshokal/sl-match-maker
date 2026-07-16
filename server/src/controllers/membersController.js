import { Member } from '../models/Member.js';
import { ensureAdminCompany } from '../utils/companyScope.js';

export async function listMembers(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const members = await Member.find({ companyId, active: true }).sort({
      createdAt: -1,
    });

    return res.json({ members: members.map((m) => m.toSafeJSON()) });
  } catch (err) {
    next(err);
  }
}

export async function createMember(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const { name, skills } = req.body;
    const member = await Member.create({
      companyId,
      name,
      skills: {
        batting: skills.batting,
        bowling: skills.bowling,
      },
      active: true,
    });

    return res.status(201).json({ member: member.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function updateMember(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const member = await Member.findOne({
      _id: req.params.id,
      companyId,
      active: true,
    });

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    if (req.body.name !== undefined) {
      member.name = req.body.name;
    }
    if (req.body.skills) {
      member.skills = {
        batting: req.body.skills.batting,
        bowling: req.body.skills.bowling,
      };
    }

    await member.save();
    return res.json({ member: member.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function deleteMember(req, res, next) {
  try {
    const companyId = ensureAdminCompany(req, res);
    if (!companyId) return;

    const member = await Member.findOne({
      _id: req.params.id,
      companyId,
      active: true,
    });

    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }

    member.active = false;
    await member.save();

    return res.json({ member: member.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}
