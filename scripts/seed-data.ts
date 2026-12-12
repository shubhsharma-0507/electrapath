import { connectToDatabase } from '../lib/db';
import { User } from '../models/User';
import { Vehicle } from '../models/Vehicle';
import { Station } from '../models/Station';
import { Charger } from '../models/Charger';
import { hashPassword } from '../lib/auth';

async function seed() {
  await connectToDatabase();
  console.log('Connected to database. Starting seed...');

  const defaultPassword = await hashPassword('electrapath123');

  // 1. Users
  const testUser = await User.findOneAndUpdate(
    { email: 'user@electrapath.app' },
    {
      name: 'Alex EV Driver',
      email: 'user@electrapath.app',
      passwordHash: defaultPassword,
      role: 'USER',
      languagePreference: 'en',
    },
    { upsert: true, new: true }
  );

  const testOwner = await User.findOneAndUpdate(
    { email: 'owner@electrapath.app' },
    {
      name: 'Rajiv Charge Hub Operator',
      email: 'owner@electrapath.app',
      passwordHash: defaultPassword,
      role: 'OWNER',
      languagePreference: 'en',
    },
    { upsert: true, new: true }
  );

  const testAdmin = await User.findOneAndUpdate(
    { email: 'admin@electrapath.app' },
    {
      name: 'Super Admin',
      email: 'admin@electrapath.app',
      passwordHash: defaultPassword,
      role: 'ADMIN',
      languagePreference: 'en',
    },
    { upsert: true, new: true }
  );

  console.log('Created/Updated Users:');
  console.log(' - User:', testUser.email);
  console.log(' - Owner:', testOwner.email);
  console.log(' - Admin:', testAdmin.email);

  // 2. Vehicles
  await Vehicle.findOneAndUpdate(
    { userId: testUser._id, make: 'Tata' },
    {
      userId: testUser._id,
      make: 'Tata',
      vehicleModel: 'Nexon EV Max',
      year: 2024,
      batteryCapacityKwh: 40.5,
      currentBatteryPercent: 24,
      vehicleEfficiencyKmPerKwh: 6.8,
      maxChargingPowerKw: 50,
      connectorTypes: ['CCS2', 'Type 2'],
      isDefault: true,
    },
    { upsert: true, new: true }
  );

  await Vehicle.findOneAndUpdate(
    { userId: testUser._id, make: 'Hyundai' },
    {
      userId: testUser._id,
      make: 'Hyundai',
      vehicleModel: 'Ioniq 5',
      year: 2025,
      batteryCapacityKwh: 72.6,
      currentBatteryPercent: 45,
      vehicleEfficiencyKmPerKwh: 6.2,
      maxChargingPowerKw: 150,
      connectorTypes: ['CCS2'],
      isDefault: false,
    },
    { upsert: true, new: true }
  );
  console.log('Created sample vehicles.');

  // 3. Ensure Station 2dsphere index
  await Station.createIndexes();

  // 4. Sample verified Stations
  const stationsData = [
    {
      name: 'ElectraPath Superhub Connaught Place',
      address: 'Outer Circle, Connaught Place, Near Metro Gate 4',
      city: 'New Delhi',
      location: { type: 'Point', coordinates: [77.2167, 28.6315] },
      operator: 'ElectraPath Network',
      contactPhone: '+91 98765 43210',
      ownerId: testOwner._id,
      verificationStatus: 'APPROVED',
      isPublic: true,
      operatingHours: '24/7',
      amenities: ['Café', 'Restroom', 'WiFi', 'Shopping Mall', 'Waiting Lounge'],
      rating: 4.8,
      reviewCount: 38,
      chargers: [
        { name: 'Bay 1 - DC Hypercharger 150kW', connectorType: 'CCS2', powerKw: 150, pricingPerKwh: 18, fixedFee: 50, status: 'AVAILABLE' },
        { name: 'Bay 2 - DC Fast Charger 60kW', connectorType: 'CCS2', powerKw: 60, pricingPerKwh: 16, fixedFee: 30, status: 'AVAILABLE' },
        { name: 'Bay 3 - AC Destination 22kW', connectorType: 'Type 2', powerKw: 22, pricingPerKwh: 12, fixedFee: 0, status: 'AVAILABLE' },
      ],
    },
    {
      name: 'ElectraPath Cyber City Hub',
      address: 'Building 10, DLF Cyber City, Phase 2',
      city: 'Gurugram',
      location: { type: 'Point', coordinates: [77.0895, 28.4950] },
      operator: 'ElectraPath Network',
      contactPhone: '+91 98765 43211',
      ownerId: testOwner._id,
      verificationStatus: 'APPROVED',
      isPublic: true,
      operatingHours: '24/7',
      amenities: ['Café', 'Restroom', 'Food Court', 'ATM'],
      rating: 4.7,
      reviewCount: 29,
      chargers: [
        { name: 'Bay 1 - DC Fast 120kW', connectorType: 'CCS2', powerKw: 120, pricingPerKwh: 19, fixedFee: 40, status: 'AVAILABLE' },
        { name: 'Bay 2 - Fast 50kW', connectorType: 'CCS2', powerKw: 50, pricingPerKwh: 15, fixedFee: 20, status: 'AVAILABLE' },
      ],
    },
    {
      name: 'ElectraPath Freeganj Charging Point',
      address: 'Madhhav Club Road, Freeganj',
      city: 'Ujjain',
      location: { type: 'Point', coordinates: [75.7885, 23.1765] },
      operator: 'Rajiv EV Services',
      contactPhone: '+91 98765 43212',
      ownerId: testOwner._id,
      verificationStatus: 'APPROVED',
      isPublic: true,
      operatingHours: '06:00 - 23:00',
      amenities: ['Restroom', 'Tea Stall', 'Convenience Store'],
      rating: 4.6,
      reviewCount: 15,
      chargers: [
        { name: 'Bay 1 - DC Ultra Fast 60kW', connectorType: 'CCS2', powerKw: 60, pricingPerKwh: 15, fixedFee: 20, status: 'AVAILABLE' },
        { name: 'Bay 2 - AC Type 2 11kW', connectorType: 'Type 2', powerKw: 11, pricingPerKwh: 11, fixedFee: 0, status: 'AVAILABLE' },
      ],
    },
    {
      name: 'ElectraPath Indiranagar EV Hub',
      address: '100 Feet Road, HAL 2nd Stage, Indiranagar',
      city: 'Bengaluru',
      location: { type: 'Point', coordinates: [77.6408, 12.9784] },
      operator: 'ElectraPath Network',
      contactPhone: '+91 98765 43213',
      ownerId: testOwner._id,
      verificationStatus: 'APPROVED',
      isPublic: true,
      operatingHours: '24/7',
      amenities: ['Café', 'Restroom', 'WiFi', 'Park Access'],
      rating: 4.9,
      reviewCount: 52,
      chargers: [
        { name: 'Bay 1 - DC Hyper 150kW', connectorType: 'CCS2', powerKw: 150, pricingPerKwh: 19, fixedFee: 50, status: 'AVAILABLE' },
        { name: 'Bay 2 - AC Type 2 22kW', connectorType: 'Type 2', powerKw: 22, pricingPerKwh: 13, fixedFee: 0, status: 'AVAILABLE' },
      ],
    },
    {
      name: 'ElectraPath BKC Fast Charging Plaza',
      address: 'G Block, Bandra Kurla Complex',
      city: 'Mumbai',
      location: { type: 'Point', coordinates: [72.8687, 19.0657] },
      operator: 'ElectraPath Network',
      contactPhone: '+91 98765 43214',
      ownerId: testOwner._id,
      verificationStatus: 'APPROVED',
      isPublic: true,
      operatingHours: '24/7',
      amenities: ['Café', 'Restroom', 'Shopping Mall', 'Dining'],
      rating: 4.8,
      reviewCount: 44,
      chargers: [
        { name: 'Bay 1 - DC Fast 100kW', connectorType: 'CCS2', powerKw: 100, pricingPerKwh: 20, fixedFee: 50, status: 'AVAILABLE' },
        { name: 'Bay 2 - AC Type 2 22kW', connectorType: 'Type 2', powerKw: 22, pricingPerKwh: 14, fixedFee: 0, status: 'AVAILABLE' },
      ],
    },
  ];

  for (const sData of stationsData) {
    const { chargers, ...stInfo } = sData;
    const station = await Station.findOneAndUpdate(
      { name: stInfo.name },
      stInfo,
      { upsert: true, new: true }
    );

    // Delete existing chargers for this station and re-insert
    await Charger.deleteMany({ stationId: station._id });
    const inserted = await Charger.insertMany(
      chargers.map((c) => ({ ...c, stationId: station._id }))
    );
    console.log(` - Station "${station.name}" (${station.city}) with ${inserted.length} chargers`);
  }

  console.log('Seeding completed successfully!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});

