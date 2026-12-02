# Property Contract

## Fields

Property documents use `title`, `description`, `propertyType`, `furnishing`,
`rent`, `city`, `locality`, `location`, `shareExactLocation`, `amenities`,
`photos`, `owner`, `availabilityStatus`, and `sample`, plus Mongoose
timestamps.

`propertyType` is one of `independent_house`, `apartment`, `complete_floor`,
or `shared_house_portion`. `furnishing` is `furnished` or `unfurnished`.
`location` is a GeoJSON `Point` with coordinates in
`[longitude, latitude]` order.

Only `shared_house_portion` documents may contain the optional top-level
`kitchen`, `washroom`, and `entrance` fields:

- `kitchen`, `washroom`: `private`, `shared`, or `not_available`
- `entrance`: `private`, `shared`, or `separate`

These fields are absent for other property types. `amenities` remains an
object keyed by the existing amenity identifiers and boolean values.
`shareExactLocation` remains part of the existing location consent workflow.
Public property responses expose approximate coordinates only.

## Property API responses

Single-property endpoints return:

```json
{ "success": true, "data": { "property": {} } }
```

Search returns:

```json
{
  "success": true,
  "data": {
    "properties": [],
    "page": 1,
    "limit": 12,
    "total": 0,
    "totalPages": 0
  }
}
```

Search accepts `location` (matched against city and locality), `propertyType`,
`furnishing`, `lat`, `lng`, `radius`, `sort`, `page`, and `limit`. Only
available listings are returned by default. `sort` accepts `newest`,
`rent_asc`, `rent_desc`, or `distance`.

The authenticated `GET /api/properties/my-listings` endpoint returns
`{ "success": true, "data": { "properties": [], "total": 0, "available": 0, "unavailable": 0 } }`.

## Legacy data migration

The migration reads legacy nested `privacy` fields, moves supported values to
the top-level fields, appends legacy arrangement notes to `description`, and
removes the old subdocument. It defaults to a dry run:

```powershell
npm --prefix backend run migrate:property-accommodation
npm --prefix backend run migrate:property-accommodation -- --apply
```

Applying creates a full backup collection named
`properties_before_accommodation_<timestamp>` before modifying any property.
The migration stops without writing if legacy notes would exceed the
description length limit.
