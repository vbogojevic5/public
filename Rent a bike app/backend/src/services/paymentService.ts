import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { PaymentType } from '@prisma/client';
// @ts-ignore - decimal.js types not available
import Decimal from 'decimal.js';

// Note: Stripe integration would go here
// For now, we'll create the structure for payment methods and credit system

const addPaymentMethodSchema = z.object({
  paymentType: z.nativeEnum(PaymentType),
  token: z.string().min(1, 'Token is required'), // Encrypted token from payment provider
});

export const addPaymentMethod = async (
  userId: string,
  data: z.infer<typeof addPaymentMethodSchema>
) => {
  const validatedData = addPaymentMethodSchema.parse(data);

  // Check if this is the first payment method (set as default)
  const existingMethods = await prisma.userPaymentMethod.findMany({
    where: { userId },
  });

  const isDefault = existingMethods.length === 0;

  const paymentMethod = await prisma.userPaymentMethod.create({
    data: {
      userId,
      paymentType: validatedData.paymentType,
      token: validatedData.token, // In production, encrypt this
      isDefault,
    },
  });

  return paymentMethod;
};

export const getUserPaymentMethods = async (userId: string) => {
  const methods = await prisma.userPaymentMethod.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  // Don't return the actual token for security
  return methods.map((method) => ({
    id: method.id,
    paymentType: method.paymentType,
    isDefault: method.isDefault,
    createdAt: method.createdAt,
  }));
};

export const processPayment = async (
  userId: string,
  rentalId: string,
  amount: Decimal
) => {
  // Find rental
  const rental = await prisma.rental.findUnique({
    where: { id: rentalId },
  });

  if (!rental) {
    throw new AppError('Rental not found', 404);
  }

  if (rental.userId !== userId) {
    throw new AppError('Unauthorized', 403);
  }

  if (rental.status !== 'COMPLETED') {
    throw new AppError('Rental is not completed', 400);
  }

  // Get default payment method
  const paymentMethod = await prisma.userPaymentMethod.findFirst({
    where: {
      userId,
      isDefault: true,
    },
  });

  if (!paymentMethod) {
    throw new AppError('No payment method found', 400);
  }

  // TODO: Integrate with Stripe here
  // For now, we'll just mark the payment as processed
  // In production, you would:
  // 1. Use Stripe API to charge the card
  // 2. Handle webhooks for payment confirmation
  // 3. Update rental with payment status

  // Simulate payment processing
  const paymentProcessed = true; // In production, this would be the result from Stripe

  if (!paymentProcessed) {
    throw new AppError('Payment processing failed', 400);
  }

  return {
    success: true,
    message: 'Payment processed successfully',
    amount: amount.toString(),
  };
};

export const depositCredits = async (
  userId: string,
  amount: number
) => {
  if (amount <= 0) {
    throw new AppError('Amount must be positive', 400);
  }

  // Get or create user credits
  let userCredits = await prisma.userCredits.findUnique({
    where: { userId },
  });

  if (!userCredits) {
    userCredits = await prisma.userCredits.create({
      data: {
        userId,
        balance: 0,
      },
    });
  }

  // Update balance
  const newBalance = new Decimal(userCredits.balance).plus(amount);

  await prisma.userCredits.update({
    where: { userId },
    data: { balance: newBalance },
  });

  // Create transaction record
  await prisma.creditTransaction.create({
    data: {
      userId,
      amount: new Decimal(amount),
      type: 'deposit',
    },
  });

  return {
    success: true,
    message: 'Credits deposited successfully',
    newBalance: newBalance.toString(),
  };
};

export const getCreditBalance = async (userId: string) => {
  let userCredits = await prisma.userCredits.findUnique({
    where: { userId },
  });

  if (!userCredits) {
    // Create credits account if it doesn't exist
    userCredits = await prisma.userCredits.create({
      data: {
        userId,
        balance: 0,
      },
    });
  }

  return {
    balance: userCredits.balance.toString(),
  };
};

export const useCreditsForRental = async (
  userId: string,
  rentalId: string,
  amount: Decimal
) => {
  // Get user credits
  const userCredits = await prisma.userCredits.findUnique({
    where: { userId },
  });

  if (!userCredits) {
    throw new AppError('User credits account not found', 404);
  }

  const currentBalance = new Decimal(userCredits.balance);

  if (currentBalance.lessThan(amount)) {
    throw new AppError('Insufficient credits', 400);
  }

  // Deduct credits
  const newBalance = currentBalance.minus(amount);

  await prisma.userCredits.update({
    where: { userId },
    data: { balance: newBalance },
  });

  // Create transaction record
  await prisma.creditTransaction.create({
    data: {
      userId,
      amount,
      type: 'withdrawal',
      rentalId,
    },
  });

  return {
    success: true,
    message: 'Credits used successfully',
    newBalance: newBalance.toString(),
  };
};
