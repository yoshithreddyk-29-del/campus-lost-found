// Run with: npm run seed   (wipes the DB collections and inserts demo data)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Item = require('./models/Item');
const Claim = require('./models/Claim');

const daysAgo = (n) => new Date(Date.now() - n * 86400000);

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([User.deleteMany(), Item.deleteMany(), Claim.deleteMany()]);

  const admin = await User.create({ name: 'Admin', email: 'admin@sai.edu', password: 'Admin@123', role: 'admin' });
  const rahul = await User.create({ name: 'Rahul Sharma', email: 'rahul@sai.edu', password: 'Student@123' });
  const priya = await User.create({ name: 'Priya Patel', email: 'priya@sai.edu', password: 'Student@123' });
  const aman = await User.create({ name: 'Aman Verma', email: 'aman@sai.edu', password: 'Student@123' });

  const items = await Item.insertMany([
    { type: 'lost',  title: 'Black Dell Laptop Charger', category: 'Electronics', description: '65W Dell charger with a small red tape on the cable. Left in the library reading hall.', location: 'Central Library', date: daysAgo(1), owner: rahul._id },
    { type: 'found', title: 'Blue Water Bottle', category: 'Other', description: 'Milton blue steel bottle with a sticker of a mountain on the side.', location: 'Cafeteria', date: daysAgo(2), owner: priya._id },
    { type: 'lost',  title: 'Student ID Card', category: 'ID & Cards', description: 'Sai University ID card in a transparent holder. Name starts with A.', location: 'Block A - Room 204', date: daysAgo(3), owner: aman._id },
    { type: 'found', title: 'Set of Keys with Keychain', category: 'Keys', description: 'Three keys on a ring with a football-shaped keychain. Found near the parking area.', location: 'Parking Lot', date: daysAgo(3), owner: rahul._id },
    { type: 'found', title: 'Calculus Textbook', category: 'Books & Stationery', description: 'Thomas Calculus 14th edition with name written in pencil inside the cover.', location: 'Block B - Classroom 105', date: daysAgo(4), owner: priya._id },
    { type: 'lost',  title: 'Wireless Earbuds Case', category: 'Electronics', description: 'White earbuds charging case, scratched on the lid. Lost after the evening lab session.', location: 'Computer Lab 2', date: daysAgo(5), owner: aman._id },
    { type: 'lost',  title: 'Grey Hoodie', category: 'Clothing', description: 'Grey zip-up hoodie, size M, with a small university logo on the chest.', location: 'Sports Complex', date: daysAgo(6), owner: priya._id },
    { type: 'found', title: 'Spectacles in Black Case', category: 'Accessories', description: 'Black rectangular frame spectacles inside a hard black case.', location: 'Auditorium', date: daysAgo(7), owner: aman._id },
    { type: 'lost',  title: 'Red Backpack', category: 'Bags', description: 'Red Wildcraft backpack with notebooks and a pencil box inside.', location: 'Hostel Gate', date: daysAgo(8), owner: rahul._id },
    { type: 'found', title: 'Casio Scientific Calculator', category: 'Electronics', description: 'Casio fx-991EX calculator found on a bench after the mid-sem exam.', location: 'Exam Hall', date: daysAgo(9), owner: priya._id },
    { type: 'lost',  title: 'Badminton Racket', category: 'Sports', description: 'Yonex racket in a black cover with initials R.S. on the handle.', location: 'Sports Complex', date: daysAgo(10), owner: rahul._id },
    { type: 'found', title: 'Silver Wrist Watch', category: 'Accessories', description: 'Silver analog watch with a brown leather strap, found near the washroom.', location: 'Block C - Ground Floor', date: daysAgo(12), owner: aman._id },
  ]);

  // a few sample claims
  await Claim.create({ item: items[1]._id, claimant: rahul._id, message: 'This is my bottle, the mountain sticker is from my Himachal trip.' });
  await Claim.create({ item: items[3]._id, claimant: aman._id, message: 'These are my hostel room keys; one has a green plastic cap.', status: 'pending' });

  console.log(`Seeded ${items.length} items, 4 users, 2 claims.`);
  console.log('Admin login:   admin@sai.edu / Admin@123');
  console.log('Student login: rahul@sai.edu / Student@123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
