/**
 * Script to create an admin user in the database (JavaScript version)
 * 
 * Usage:
 *   node scripts/create-admin.js <email> <password> [firstName] [lastName]
 * 
 * Example:
 *   node scripts/create-admin.js admin@example.com admin123 "Admin" "User"
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
require('dotenv').config();

const prisma = new PrismaClient();

const email = process.argv[2];
const password = process.argv[3];
const firstName = process.argv[4] || 'Admin';
const lastName = process.argv[5] || 'User';

if (!email || !password) {
  console.error('Usage: node scripts/create-admin.js <email> <password> [firstName] [lastName]');
  console.error('Example: node scripts/create-admin.js admin@example.com admin123 "Admin" "User"');
  process.exit(1);
}

async function createAdmin() {
  try {
    console.log('Creating admin user...');
    console.log(`Email: ${email}`);
    console.log(`Name: ${firstName} ${lastName}`);

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    const bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');

    if (existingUser) {
      console.log(`\n⚠️  User with email ${email} already exists.`);
      console.log('Updating to admin role...');
      
      const passwordHash = await bcrypt.hash(password, bcryptRounds);
      
      const updatedUser = await prisma.user.update({
        where: { email },
        data: {
          role: 'ADMIN',
          passwordHash,
          firstName,
          lastName,
          isActive: true,
          emailVerified: true,
        },
      });

      console.log('\n✅ Admin user updated successfully!');
      console.log(`User ID: ${updatedUser.id}`);
      console.log(`Email: ${updatedUser.email}`);
      console.log(`Role: ${updatedUser.role}`);
    } else {
      // Hash password
      const passwordHash = await bcrypt.hash(password, bcryptRounds);

      // Create admin user
      const adminUser = await prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName,
          lastName,
          role: 'ADMIN',
          isActive: true,
          emailVerified: true,
        },
      });

      console.log('\n✅ Admin user created successfully!');
      console.log(`User ID: ${adminUser.id}`);
      console.log(`Email: ${adminUser.email}`);
      console.log(`Role: ${adminUser.role}`);
    }

    console.log('\n📝 You can now login with these credentials.');
  } catch (error) {
    console.error('\n❌ Error creating admin user:');
    console.error(error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAdmin();
