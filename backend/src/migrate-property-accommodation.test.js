import test from "node:test";
import assert from "node:assert/strict";
import { migrationFor } from "./migrate-property-accommodation.js";

test("legacy shared arrangements migrate to top-level values and description", () => {
  const result = migrationFor({
    _id: "property-id",
    propertyType: "shared_house_portion",
    description: "Shared portion.",
    privacy: {
      kitchen: "shared",
      washroom: "private",
      entrance: "not_specified",
      additionalDetails: "The washroom is outside the room.",
    },
  });

  assert.deepEqual(result.operation.updateOne.update.$set, {
    description: "Shared portion.\n\nThe washroom is outside the room.",
    kitchen: "shared",
    washroom: "private",
  });
  assert.deepEqual(result.operation.updateOne.update.$unset, { privacy: "" });
});

test("non-shared types discard legacy arrangements but preserve their notes", () => {
  const result = migrationFor({
    _id: "property-id",
    propertyType: "apartment",
    description: "Apartment.",
    kitchen: "private",
    privacy: { additionalDetails: "Kitchen is shared with the owner." },
  });
  assert.deepEqual(result.operation.updateOne.update.$set, {
    description: "Apartment.\n\nKitchen is shared with the owner.",
  });
  assert.deepEqual(result.operation.updateOne.update.$unset, {
    privacy: "",
    kitchen: "",
  });
});

test("migration skips unchanged records and blocks notes beyond the description limit", () => {
  assert.equal(migrationFor({ _id: "property-id", propertyType: "apartment", description: "Apartment." }), null);
  assert.equal(
    migrationFor({
      _id: "property-id",
      propertyType: "shared_house_portion",
      description: "a".repeat(3990),
      privacy: { additionalDetails: "Legacy note." },
    }).blocked,
    true
  );
});
