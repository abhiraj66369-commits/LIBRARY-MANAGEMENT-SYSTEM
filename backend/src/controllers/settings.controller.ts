import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

export async function getSettings(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    let settings = await prisma.librarySettings.findFirst();
    if (!settings) {
      settings = await prisma.librarySettings.create({ data: {} });
    }
    res.json(settings);
  } catch (err) { next(err); }
}

export async function updateSettings(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.librarySettings.findFirst();
    const data = {
      libraryName: req.body.libraryName,
      address: req.body.address,
      phone: req.body.phone,
      email: req.body.email,
      website: req.body.website,
      openingTime: req.body.openingTime,
      closingTime: req.body.closingTime,
      workingDays: req.body.workingDays,
      defaultLoanDays: req.body.defaultLoanDays ? parseInt(req.body.defaultLoanDays, 10) : undefined,
      maxBooksPerMember: req.body.maxBooksPerMember ? parseInt(req.body.maxBooksPerMember, 10) : undefined,
      finePerDay: req.body.finePerDay ? parseFloat(req.body.finePerDay) : undefined,
      maxRenewalCount: req.body.maxRenewalCount ? parseInt(req.body.maxRenewalCount, 10) : undefined,
      renewalDays: req.body.renewalDays ? parseInt(req.body.renewalDays, 10) : undefined,
      gracePeriodDays: req.body.gracePeriodDays ? parseInt(req.body.gracePeriodDays, 10) : undefined,
      theme: req.body.theme,
      updatedBy: req.user!.id,
    };

    const settings = existing
      ? await prisma.librarySettings.update({ where: { id: existing.id }, data })
      : await prisma.librarySettings.create({ data });

    res.json(settings);
  } catch (err) { next(err); }
}
