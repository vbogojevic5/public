import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import { PaymentType } from '@prisma/client';
import * as notificationService from './notificationService';
// @ts-ignore - decimal.js types not available
import Decimal from 'decimal.js';

// Note: Stripe integration would go here
// For now, we'll create the structure for payment methods and credit system

const addPaymentMethodSchema = z.object({
  paymentType: z.nativeEnum(PaymentType),
  token: z.string().optional(),
  // Card fields (for dev; cards not used until production)
  cardNumber: z.string().optional(),
  expiryMonth: z.number().min(1).max(12).optional(),
  expiryYear: z.number().min(2020).max(2100).optional(),
  cvc: z.string().min(3).max(4).optional(),
});

export const addPaymentMethod = async (
  userId: string,
  data: z.infer<typeof addPaymentMethodSchema>
) => {
  const validatedData = addPaymentMethodSchema.parse(data);

  let token: string;
  let cardLast4: string | null = null;
  let expiryMonth: number | null = null;
  let expiryYear: number | null = null;

  if (validatedData.paymentType === PaymentType.CARD && validatedData.cardNumber) {
    const num = validatedData.cardNumber.replace(/\D/g, '');
    if (num.length < 13) {
      throw new AppError('Invalid card number', 400);
    }
    cardLast4 = num.slice(-4);
    expiryMonth = validatedData.expiryMonth ?? null;
    expiryYear = validatedData.expiryYear ?? null;
    // Dev only: store number + cvc in token (never use in production)
    token = JSON.stringify({
      number: num,
      cvc: validatedData.cvc ?? '',
    });
  } else if (validatedData.token) {
    token = validatedData.token;
  } else {
    throw new AppError('Either token or card details are required', 400);
  }

  const existingMethods = await prisma.userPaymentMethod.findMany({
    where: { userId },
  });
  const isDefault = existingMethods.length === 0;

  const paymentMethod = await prisma.userPaymentMethod.create({
    data: {
      userId,
      paymentType: validatedData.paymentType,
      token,
      cardLast4,
      expiryMonth,
      expiryYear,
      isDefault,
    },
  });

  return {
    id: paymentMethod.id,
    paymentType: paymentMethod.paymentType,
    cardLast4: paymentMethod.cardLast4,
    expiryMonth: paymentMethod.expiryMonth,
    expiryYear: paymentMethod.expiryYear,
    isDefault: paymentMethod.isDefault,
    createdAt: paymentMethod.createdAt,
  };
};

export const getUserPaymentMethods = async (userId: string) => {
  const methods = await prisma.userPaymentMethod.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return methods.map((method) => ({
    id: method.id,
    paymentType: method.paymentType,
    cardLast4: method.cardLast4,
    expiryMonth: method.expiryMonth,
    expiryYear: method.expiryYear,
    isDefault: method.isDefault,
    createdAt: method.createdAt,
  }));
};

export const deletePaymentMethod = async (userId: string, methodId: string) => {
  const method = await prisma.userPaymentMethod.findUnique({
    where: { id: methodId },
  });
  if (!method || method.userId !== userId) {
    throw new AppError('Payment method not found', 404);
  }
  await prisma.userPaymentMethod.delete({
    where: { id: methodId },
  });
  return { message: 'Payment method removed' };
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

  // Notify user that credits were added
  await notificationService
    .createNotification(
      userId,
      'CREDITS_ADDED',
      'Credits added',
      `$${amount.toFixed(2)} added to your account. New balance: $${newBalance.toFixed(2)}.`
    )
    .catch((err) => console.error('Failed to create credits-added notification:', err));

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
