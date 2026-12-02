import "dotenv/config";
import { pathToFileURL } from "node:url";
import { connectDB } from "./config/db.js";
import Property from "./models/Property.js";

const isApply = process.argv.includes("--apply");
const validOptions = {
  kitchen: new Set(["private", "shared", "not_available"]),
  washroom: new Set(["private", "shared", "not_available"]),
  entrance: new Set(["private", "shared", "separate"]),
};

export function migrationFor(property) {
  const legacy = property.privacy || {};
  const set = {};
  const unset = property.privacy == null ? {} : { privacy: "" };
  let description = typeof property.description === "string" ? property.description : "";

  if (
    typeof legacy.additionalDetails === "string" &&
    legacy.additionalDetails.trim() &&
    !description.includes(legacy.additionalDetails.trim())
  ) {
    const updated = description.trim()
      ? `${description.trim()}\n\n${legacy.additionalDetails.trim()}`
      : legacy.additionalDetails.trim();
    if (updated.length > 4000) return { blocked: true };
    description = updated;
  }
  if (description !== property.description) set.description = description;

  for (const field of Object.keys(validOptions)) {
    if (property.propertyType === "shared_house_portion") {
      const currentValue = property[field];
      const value = validOptions[field].has(currentValue) ? currentValue : legacy[field];
      if (validOptions[field].has(value)) {
        if (currentValue !== value) set[field] = value;
      } else if (currentValue != null) {
        unset[field] = "";
      }
    } else {
      if (property[field] != null) unset[field] = "";
    }
  }

  if (Object.keys(set).length === 0 && Object.keys(unset).length === 0) return null;
  return {
    operation: {
      updateOne: { filter: { _id: property._id }, update: { $set: set, $unset: unset } },
    },
  };
}

async function migrate() {
  await connectDB();
  const collection = Property.collection;
  const properties = await collection.find({}).toArray();
  const results = properties.map(migrationFor);
  const skipped = results.filter((result) => result?.blocked).length;
  const applicable = results.filter((result) => result?.operation).map((result) => result.operation);

  console.log(`Found ${properties.length} property documents; ${applicable.length} need migration; ${skipped} exceed the description limit.`);
  if (!isApply) {
    console.log("Dry run only. Review the counts; --apply creates a full backup before updating documents.");
    return;
  }

  if (!applicable.length) {
    console.log("No property documents need migration.");
    return;
  }

  if (skipped) {
    throw new Error("Migration stopped: some legacy arrangement notes do not fit the description limit. Resolve those documents before applying.");
  }

  const backupName = `properties_before_accommodation_${Date.now()}`;
  await collection.aggregate([{ $match: {} }, { $out: backupName }]).toArray();
  console.log(`Created full collection backup: ${backupName}`);
  if (applicable.length) await collection.bulkWrite(applicable, { ordered: true });
  console.log("Property accommodation migration complete.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  migrate()
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => {
      const mongoose = await import("mongoose");
      await mongoose.default.disconnect();
    });
}
