import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import Property from "./Property.js";

const baseProperty = {
  title: "Shared home near the market",
  description: "A comfortable place with a clear description of the rental arrangement.",
  furnishing: "furnished",
  rent: 18000,
  city: "Bengaluru",
  locality: "Indiranagar",
  location: { type: "Point", coordinates: [77.64, 12.97] },
  photos: [{ url: "/home.jpg", publicId: "home.jpg", provider: "external" }],
  owner: new mongoose.Types.ObjectId(),
};

test("property schema stores only the supported accommodation fields", () => {
  assert.ok(Property.schema.path("kitchen"));
  assert.ok(Property.schema.path("washroom"));
  assert.ok(Property.schema.path("entrance"));
  assert.equal(Property.schema.path("privacy"), undefined);
  assert.ok(Property.schema.indexes().some(([index]) => index.location === "2dsphere"));
});

test("non-shared property documents cannot retain accommodation values", async () => {
  const property = new Property({
    ...baseProperty,
    propertyType: "apartment",
    kitchen: "private",
    washroom: "shared",
    entrance: "separate",
  });
  await property.validate();
  assert.equal(property.kitchen, undefined);
  assert.equal(property.washroom, undefined);
  assert.equal(property.entrance, undefined);
});

test("shared accommodation values are optional and enum-validated", async () => {
  const property = new Property({ ...baseProperty, propertyType: "shared_house_portion" });
  await property.validate();
  assert.equal(property.kitchen, undefined);

  const invalid = new Property({
    ...baseProperty,
    propertyType: "shared_house_portion",
    entrance: "not_specified",
  });
  await assert.rejects(invalid.validate());
});
