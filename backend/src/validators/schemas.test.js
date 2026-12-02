import test from "node:test";
import assert from "node:assert/strict";
import { loginSchema, propertyBodySchema, registerSchema, searchQuerySchema } from "./schemas.js";

const validProperty = {
  title: "Independent floor with a separate entrance",
  description: "A furnished floor with a private washroom and a clear note about shared areas.",
  propertyType: "complete_floor",
  furnishing: "furnished",
  rent: 18000,
  city: "Bengaluru",
  locality: "Indiranagar",
  location: { type: "Point", coordinates: [77.64, 12.97] },
  shareExactLocation: false,
  amenities: { wifi: true },
  photos: [{ url: "/uploads/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.jpg", publicId: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.jpg", provider: "local" }],
};

test("registration rejects a weak password and a bad email", () => {
  const result = registerSchema.safeParse({
    body: { name: "Asha", email: "not-an-email", password: "password", role: "tenant" },
  });
  assert.equal(result.success, false);
});

test("registration accepts a tenant with no phone number", () => {
  const result = registerSchema.safeParse({
    body: { name: "Asha Menon", email: "asha@example.com", password: "Password123", role: "tenant" },
  });
  assert.equal(result.success, true);
  assert.equal(result.data.body.phone, "");
});

test("login requires a valid email", () => {
  const result = loginSchema.safeParse({ body: { email: "asha@example.com", password: "Password123" } });
  assert.equal(result.success, true);
});

test("property payload requires a photo and a map point", () => {
  const missingPhoto = propertyBodySchema.safeParse({ body: { ...validProperty, photos: [] } });
  assert.equal(missingPhoto.success, false);
  const valid = propertyBodySchema.safeParse({ body: validProperty });
  assert.equal(valid.success, true);
  assert.equal(valid.data.body.amenities.wifi, true);
});

test("all four property types validate and shared arrangements stay conditional", () => {
  for (const propertyType of ["independent_house", "apartment", "complete_floor", "shared_house_portion"]) {
    const result = propertyBodySchema.safeParse({ body: { ...validProperty, propertyType } });
    assert.equal(result.success, true, `${propertyType} should be valid`);
  }

  const shared = propertyBodySchema.safeParse({
    body: {
      ...validProperty,
      propertyType: "shared_house_portion",
      kitchen: "shared",
      washroom: "not_available",
      entrance: "separate",
    },
  });
  assert.equal(shared.success, true);
  assert.equal(shared.data.body.entrance, "separate");

  const legacy = propertyBodySchema.safeParse({
    body: {
      ...validProperty,
      propertyType: "shared_house_portion",
      privacy: {
        kitchen: "private",
        washroom: "shared",
        entrance: "separate",
        additionalDetails: "The washroom is outside the room.",
      },
    },
  });
  assert.equal(legacy.success, true);
  assert.equal(legacy.data.body.kitchen, "private");
  assert.match(legacy.data.body.description, /washroom is outside the room/);
  assert.equal(legacy.data.body.privacy, undefined);
});

test("non-shared property payloads clear accommodation fields", () => {
  const result = propertyBodySchema.safeParse({
    body: {
      ...validProperty,
      propertyType: "apartment",
      kitchen: "private",
      washroom: "shared",
      entrance: "separate",
    },
  });
  assert.equal(result.success, true);
  assert.equal(result.data.body.kitchen, undefined);
  assert.equal(result.data.body.washroom, undefined);
  assert.equal(result.data.body.entrance, undefined);
});

test("search requires both coordinates together", () => {
  const result = searchQuerySchema.safeParse({ query: { lat: "12.97", propertyType: "apartment" } });
  assert.equal(result.success, false);
  const ok = searchQuerySchema.safeParse({
    query: { lat: "12.97", lng: "77.64", radius: "10", furnishing: "", page: "1" },
  });
  assert.equal(ok.success, true);
  assert.equal(ok.data.query.radius, 10);
  assert.equal(ok.data.query.furnishing, undefined);
});

import { passwordSchema, searchQuerySchema as _search } from "./schemas.js";

test("search only accepts location, type, furnishing, radius, sort, and pagination filters", () => {
  const parsed = _search.safeParse({
    query: { location: "Bengaluru", propertyType: "apartment", furnishing: "furnished", minRent: "5000", amenities: "wifi" },
  });
  assert.equal(parsed.success, true);
  assert.equal(parsed.data.query.location, "Bengaluru");
  assert.equal(parsed.data.query.minRent, undefined);
  assert.equal(parsed.data.query.amenities, undefined);
});

test("password change must differ and be strong", () => {
  assert.equal(passwordSchema.safeParse({ body: { currentPassword: "Password123", newPassword: "Password123" } }).success, false);
  assert.equal(passwordSchema.safeParse({ body: { currentPassword: "Password123", newPassword: "short1" } }).success, false);
  assert.equal(passwordSchema.safeParse({ body: { currentPassword: "Password123", newPassword: "NewPassword456" } }).success, true);
});