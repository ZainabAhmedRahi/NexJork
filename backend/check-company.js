require("dotenv").config();
const mongoose = require("mongoose");
const Company = require("./src/models/company.model");
const User = require("./src/models/user.model");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const email = "zainabahmedrahi@gmail.com";
  const user = await User.findOne({ email });
  console.log("Logged-in user:", user ? { _id: user._id.toString(), email: user.email, role: user.role } : "NOT FOUND");

  const companyId = "6a4b5430e10d86d0ca6dfd8d";
  const company = await Company.findById(companyId);
  if (!company) {
    console.log(`Company ${companyId} NOT FOUND`);
  } else {
    console.log("Company:", company.name, company._id.toString());
    console.log("  owner:", company.owner.toString());
    console.log("  members:", company.members.map(m => ({ user: m.user.toString(), role: m.role })));
    console.log("  Does owner match logged-in user?", user && company.owner.toString() === user._id.toString());
  }

  // Also list ALL companies this user shows up in (owner or member)
  const allMatches = await Company.find({
    $or: [{ owner: user?._id }, { "members.user": user?._id }],
  }).select("name owner members");
  console.log("\nAll companies referencing this user:");
  allMatches.forEach(c => {
    console.log(` - ${c.name} (${c._id}) | owner=${c.owner.toString()} | isOwnerMatch=${user && c.owner.toString() === user._id.toString()}`);
  });

  await mongoose.disconnect();
})().catch(e => { console.error(e); process.exit(1); });