import { Router } from 'express';
import mongoose from 'mongoose';
import { Company } from '../models/Company.js';
import { User } from '../models/User.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../validators/auth.js';
import { createCompanySchema } from '../validators/companies.js';

const router = Router();

router.use(requireAuth, requireRole('superadmin'));

router.get('/', async (_req, res, next) => {
  try {
    const companies = await Company.find().sort({ createdAt: -1 }).lean();
    const companyIds = companies.map((c) => c._id);

    const admins = await User.find({
      role: 'admin',
      companyId: { $in: companyIds },
    })
      .select('name email companyId createdAt')
      .lean();

    const adminByCompany = new Map(
      admins.map((a) => [a.companyId.toString(), a])
    );

    return res.json({
      companies: companies.map((company) => {
        const admin = adminByCompany.get(company._id.toString());
        return {
          id: company._id.toString(),
          name: company.name,
          createdAt: company.createdAt,
          admin: admin
            ? {
                id: admin._id.toString(),
                name: admin.name,
                email: admin.email,
                createdAt: admin.createdAt,
              }
            : null,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(createCompanySchema), async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { name, adminName, adminEmail, adminPassword } = req.body;
    const email = adminEmail.toLowerCase();

    const existingUser = await User.findOne({ email }).session(session);
    if (existingUser) {
      await session.abortTransaction();
      return res.status(409).json({ error: 'Admin email is already in use' });
    }

    const [company] = await Company.create([{ name }], { session });
    const passwordHash = await User.hashPassword(adminPassword);

    const [admin] = await User.create(
      [
        {
          name: adminName,
          email,
          passwordHash,
          role: 'admin',
          companyId: company._id,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    return res.status(201).json({
      company: {
        id: company._id.toString(),
        name: company.name,
        createdAt: company.createdAt,
        admin: {
          id: admin._id.toString(),
          name: admin.name,
          email: admin.email,
          createdAt: admin.createdAt,
        },
      },
    });
  } catch (err) {
    await session.abortTransaction().catch(() => {});
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'Admin email is already in use' });
    }
    next(err);
  } finally {
    session.endSession();
  }
});

export default router;
