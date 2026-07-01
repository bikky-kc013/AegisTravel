import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../../.env') });

async function seed() {
  const dataSource = new DataSource({
    type: 'mysql',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    username: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_DATABASE || 'tourist',
    entities: [__dirname + '/../**/*.entity{.ts,.js}'],
    synchronize: false,
  });

  await dataSource.initialize();
  const queryRunner = dataSource.createQueryRunner();

  console.log('Seeding database...');

  const hashedPassword = await bcrypt.hash('admin123', 10);
  const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

  const users = [
    {
      id: uuidv4(),
      name: 'Admin User',
      email: 'admin@touristsafety.com',
      phone: '+911234567890',
      emergency_contact: '+911234567890',
      role: 'admin',
      digital_id: 'AID1000000000001',
    },
    {
      id: uuidv4(),
      name: 'Police Control',
      email: 'police@touristsafety.com',
      phone: '+911234567891',
      role: 'police',
      digital_id: 'PID1000000000002',
    },
    {
      id: uuidv4(),
      name: 'Tourist One',
      email: 'tourist1@test.com',
      phone: '+911234567892',
      role: 'tourist',
      digital_id: 'TID1000000000003',
    },
    {
      id: uuidv4(),
      name: 'Tourist Two',
      email: 'tourist2@test.com',
      phone: '+911234567893',
      role: 'tourist',
      digital_id: 'TID1000000000004',
    },
  ];

  for (const u of users) {
    await queryRunner.query(
       `INSERT INTO users (id, name, email, password, phone, emergency_contact, role, digital_id, is_active, last_latitude, last_longitude, last_location_at, password_changed_at, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, true, NULL, NULL, NULL, ?, ?, ?)
        ON DUPLICATE KEY UPDATE email = email`,
      [u.id, u.name, u.email, hashedPassword, u.phone, u.emergency_contact || null, u.role, u.digital_id, now, now, now],
    );
  }

  await queryRunner.query(
    `UPDATE users SET last_latitude = 27.7215, last_longitude = 85.3265, last_location_at = ? WHERE email = ? AND last_latitude IS NULL`,
    [now, 'tourist1@test.com'],
  );
  await queryRunner.query(
    `UPDATE users SET last_latitude = 27.7120, last_longitude = 85.3180, last_location_at = ? WHERE email = ? AND last_latitude IS NULL`,
    [now, 'tourist2@test.com'],
  );
  await queryRunner.query(
    `UPDATE users SET last_latitude = 27.7185, last_longitude = 85.3315, last_location_at = ? WHERE email = ? AND last_latitude IS NULL`,
    [now, 'police@touristsafety.com'],
  );

  console.log('✅ Seed data inserted');
  console.log('   Admin: admin@touristsafety.com / admin123');
  console.log('   Police: police@touristsafety.com / admin123');
  console.log('   Tourist: tourist1@test.com / admin123');

  await queryRunner.release();
  await dataSource.destroy();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
