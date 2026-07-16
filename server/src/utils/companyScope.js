export function ensureAdminCompany(req, res) {
  if (!req.user?.companyId) {
    res.status(403).json({ error: 'Admin must belong to a company' });
    return null;
  }
  return req.user.companyId;
}
