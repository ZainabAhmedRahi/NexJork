/**
 * One-off migration: fixes existing "New Application" notifications that
 * were saved with the old broken link `/employer/applications/:applicationId`.
 * Rewrites them to the correct route `/employer/jobs/:jobId/applications`.
 *
 * Run from the backend folder:
 *   node scripts/fix-notification-links.js
 */
require("dotenv").config();
const mongoose = require("mongoose");
const Notification = require("../src/models/notification.model");
const Application = require("../src/models/application.model");

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");

  const broken = await Notification.find({
    link: { $regex: "^/employer/applications/" },
  });

  console.log(`Found ${broken.length} notification(s) with the old broken link`);

  let fixed = 0;
  let skipped = 0;

  for (const n of broken) {
    const applicationId = n.data?.applicationId || n.link.split("/employer/applications/")[1];

    const application = await Application.findById(applicationId).select("job");
    if (!application) {
      console.log(`  ⚠️  Skipping ${n._id} — application ${applicationId} no longer exists`);
      skipped++;
      continue;
    }

    n.link = `/employer/jobs/${application.job}/applications`;
    await n.save();
    fixed++;
  }

  console.log(`✅ Fixed ${fixed} notification(s)`);
  if (skipped) console.log(`⚠️  Skipped ${skipped} (underlying application was deleted)`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});