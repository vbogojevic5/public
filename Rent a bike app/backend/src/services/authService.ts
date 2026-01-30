import bcrypt from 'bcrypt';
import jwt, { SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../config/database';
import env from '../config/env';
import { AppError } from '../utils/errors';

const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().optional(),
  dateOfBirth: z.string().optional().refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use YYYY-MM-DD'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export const register = async (data: z.infer<typeof registerSchema>) => {
  try {
    console.log('[authService] Validating registration data...');
    const validatedData = registerSchema.parse(data);
    console.log('[authService] Validation passed');

    // Check if user already exists
    console.log('[authService] Checking if user exists:', validatedData.email);
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email },
    });

    if (existingUser) {
      console.log('[authService] User already exists:', validatedData.email);
      throw new AppError('Email already registered', 400);
    }

    // Hash password
    console.log('[authService] Hashing password...');
    const passwordHash = await bcrypt.hash(
      validatedData.password,
      parseInt(env.BCRYPT_ROUNDS)
    );
    console.log('[authService] Password hashed successfully');

    // Create user
    console.log('[authService] Creating user in database...');
    const dateOfBirth =
      validatedData.dateOfBirth && validatedData.dateOfBirth.trim()
        ? new Date(validatedData.dateOfBirth)
        : undefined;
    const user = await prisma.user.create({
      data: {
        email: validatedData.email,
        passwordHash,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        phone: validatedData.phone,
        dateOfBirth,
        emailVerified: false, // TODO: Implement email verification
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        role: true,
        createdAt: true,
      },
    });
    console.log('[authService] User created:', user.id);

    // Create user credits account
    console.log('[authService] Creating user credits account...');
    await prisma.userCredits.create({
      data: {
        userId: user.id,
        balance: 0,
      },
    });
    console.log('[authService] User credits account created');

    return user;
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      console.error('[authService] Validation error:', error.errors);
      throw new AppError(`Validation failed: ${error.errors.map(e => e.message).join(', ')}`, 400);
    }
    console.error('[authService] Registration error:', {
      message: error.message,
      name: error.name,
      stack: error.stack,
    });
    throw error;
  }
};

export const login = async (data: z.infer<typeof loginSchema>) => {
  const validatedData = loginSchema.parse(data);

  // Find user
  const user = await prisma.user.findUnique({
    where: { email: validatedData.email },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is deactivated', 403);
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(
    validatedData.password,
    user.passwordHash
  );

  if (!isValidPassword) {
    throw new AppError('Invalid email or password', 401);
  }

  // Generate tokens
  const accessToken = jwt.sign(
    { userId: user.id, email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN } as SignOptions
  );

  const refreshToken = jwt.sign(
    { userId: user.id },
    env.JWT_REFRESH_SECRET,
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN } as SignOptions
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      dateOfBirth: user.dateOfBirth ?? null,
      role: user.role,
    },
    accessToken,
    refreshToken,
  };
};

export const refreshToken = async (token: string) => {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as {
      userId: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      throw new AppError('Invalid refresh token', 401);
    }

    const accessToken = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      env.JWT_SECRET,
      { expiresIn: env.JWT_ACCESS_EXPIRES_IN } as SignOptions
    );

    return { accessToken };
  } catch (error) {
    throw new AppError('Invalid refresh token', 401);
  }
};

export const changePassword = async (
  userId: string,
  oldPassword: string,
  newPassword: string
) => {
  if (newPassword.length < 8) {
    throw new AppError('Password must be at least 8 characters', 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Verify old password
  const isValidPassword = await bcrypt.compare(oldPassword, user.passwordHash);

  if (!isValidPassword) {
    throw new AppError('Current password is incorrect', 400);
  }

  // Hash new password
  const passwordHash = await bcrypt.hash(
    newPassword,
    parseInt(env.BCRYPT_ROUNDS)
  );

  // Update password
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  return { message: 'Password changed successfully' };
};
