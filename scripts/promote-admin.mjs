#!/usr/bin/env node
/**
 * Promotes an existing NotifyBuff user to role: "admin" by email.
 * Usage: MONGODB_URI="mongodb+srv://..." node scripts/promote-admin.mjs you@domain.com
 */
import mongoose from "mongoose";

const email = process.argv[2]?.trim().toLowerCase();
const uri = process.env.MONGODB_URI;

if (!email) {
  console.error("Usage: MONGODB_URI=... node scripts/promote-admin.mjs <email>");
  process.exit(1);
}
if (!uri) {
  console.error("Error: MONGODB_URI environment variable is required.");
  process.exit(1);
}

await mongoose.connect(uri);
const res = await mongoose.connection.db
  .collection("users")
  .findOneAndUpdate(
    { email },
    { $set: { role: "admin" } },
    { returnDocument: "after" }
  );

if (!res) {
  console.error(`No user found with email: ${email}`);
  await mongoose.disconnect();
  process.exit(1);
}

console.log(`Success: ${res.email} is now an admin.`);
await mongoose.disconnect();
