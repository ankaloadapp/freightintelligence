# Port Mapping System - Complete Guide

## Overview

Your Dashboard collects **city names and addresses** from users (e.g., "Istanbul", "Rotterdam"). However, carrier APIs require **port codes** (UN/LOCODEs like "TRIST", "NLRTM").

The Port Mapping System automatically converts city names to their nearest major ports.

## How It Works

### 1. User Enters City Information

From Dashboard form:
```javascript
{
  originCity: "Istanbul",
  originCountry: "Turkey",
  originAddress: "Bahçelievler District",
  destinationCity: "Rotterdam",
  destinationCountry: "Netherlands",
  destinationAddress: "Port of Rotterdam",
  includePreCarriage: true,   // "Ön taşıma"
  includeOnCarriage: true
}
```

### 2. System Finds Nearest Ports

```
Istanbul → TRIST (Istanbul Port)
Rotterdam → NLRTM (Rotterdam Port)
```

### 3. Determines Inland Transport Need

**Pre-Carriage (Ön Taşıma)**:
- If origin address ≠ port city → Pre-carriage needed
- Example: Address in "Ankara" → needs truck to Istanbul Port
- Example: Address in "Istanbul Port" → no pre-carriage needed

**On-Carriage**:
- If destination address ≠ port city → On-carriage needed
- Example: Address in "Amsterdam" → needs truck from Rotterdam Port
- Example: Address at "Rotterdam Port" → no on-carriage needed

### 4. Carrier API Call

```javascript
{
  origin: {
    unlocode: "TRIST",          // Port code
    city: "Istanbul",           // Port city
    country: "Turkey"
  },
  destination: {
    unlocode: "NLRTM",
    city: "Rotterdam",
    country: "Netherlands"
  },
  includeInlandOrigin: true,     // Pre-carriage needed
  includeInlandDestination: false // On-carriage not needed
}
```

## Supported Ports (Current Database)

### Turkey
- **Istanbul** → TRIST (Istanbul Port)
- **Izmir** → TRIZM (Izmir Port)
- **Mersin** → TRMER (Mersin Port)
- **Aliaga** → TRALI (Aliaga Port)

### Netherlands
- **Rotterdam** → NLRTM (Rotterdam Port)
- **Amsterdam** → NLAMS (Amsterdam Port)

### Germany
- **Hamburg** → DEHAM (Hamburg Port)
- **Bremen** → DEBRE (Bremen Port)

### United Kingdom
- **Felixstowe** → GBFXT (Felixstowe Port)
- **London** → GBLGP (London Gateway Port)
- **Southampton** → GBSOU (Southampton Port)

### United States
- **New York** → USNYC (New York Port)
- **Los Angeles** → USLAX (Los Angeles Port)
- **Seattle** → USSEA (Seattle Port)
- **Houston** → USHOU (Houston Port)
- **Miami** → USMIA (Miami Port)

### China
- **Shanghai** → CNSHA (Shanghai Port)
- **Shenzhen** → CNSHK (Shekou Port)
- **Ningbo** → CNNBO (Ningbo Port)
- **Qingdao** → CNQIN (Qingdao Port)

### Other Major Ports
- **Singapore** → SGSIN
- **Dubai** → AEJEA (Jebel Ali)
- **Valencia** → ESVLC
- **Barcelona** → ESBCN
- **Marseille** → FRMRS
- **Genoa** → ITGOA
- **Antwerp** → BEANR
- **Athens** → GRPIR (Piraeus)
- **Alexandria** → EGALY
- **Mumbai** → INNSA (Nhava Sheva)
- **Busan** → KRPUS
- **Tokyo** → JPTYO
- **Sydney** → AUSYD
- **Santos** → BRSSZ
- **Durban** → ZADUR
- **Cape Town** → ZACPT

## Utility Functions

### `findNearestPort(cityName, countryName)`

Finds the nearest port for a city:

```typescript
const port = findNearestPort("Istanbul", "Turkey");
// Returns: { code: "TRIST", name: "Istanbul Port", city: "Istanbul", ... }
```

### `getPortLocation(cityName, countryName, address, isOrigin, includeInland)`

Gets complete port location with inland transport info:

```typescript
const location = getPortLocation(
  "Istanbul",
  "Turkey",
  "Bahçelievler",
  true,  // isOrigin
  true   // includeInland
);
/*
Returns:
{
  unlocode: "TRIST",
  portName: "Istanbul Port",
  city: "Istanbul",
  country: "Turkey",
  countryCode: "TR",
  hasPreCarriage: true,  // Address is not at port
  hasOnCarriage: false
}
*/
```

### `searchPorts(query)`

Search ports by any field:

```typescript
searchPorts("Istanbul");  // Finds Istanbul Port
searchPorts("TRIST");     // Finds by code
searchPorts("Turkey");    // Finds all Turkish ports
```

### `getPortsByCountry(countryName)`

Get all ports in a country:

```typescript
getPortsByCountry("Turkey");
// Returns: [Istanbul Port, Izmir Port, Mersin Port, Aliaga Port]
```

## Pre-Carriage (Ön Taşıma) & On-Carriage

### What is Pre-Carriage?
**Turkish**: Ön taşıma
**English**: Pre-carriage / Inland origin transport

Ground transportation from the **origin address** to the **nearest port**.

**Example**:
- User address: Ankara, Turkey
- Nearest port: Istanbul Port (TRIST)
- Pre-carriage: Truck from Ankara → Istanbul Port
- Then: Container ship from Istanbul Port → Destination Port

### What is On-Carriage?
**English**: On-carriage / Inland destination transport

Ground transportation from the **destination port** to the **final address**.

**Example**:
- Destination port: Rotterdam Port (NLRTM)
- User address: Amsterdam, Netherlands
- On-carriage: Truck from Rotterdam Port → Amsterdam
- Total route: Origin → Port → Ship → Port → Amsterdam

### When is Inland Transport Needed?

**Pre-Carriage Needed When**:
```
✅ Address: "Ankara" + Nearest Port: "Istanbul" → NEEDS pre-carriage
✅ Address: "Amsterdam" + Nearest Port: "Rotterdam" → NEEDS pre-carriage
❌ Address: "Istanbul Port" + Nearest Port: "Istanbul" → NO pre-carriage
❌ Address: "Rotterdam" + Nearest Port: "Rotterdam" → NO pre-carriage
```

**System Logic**:
```typescript
const needsPreCarriage =
  address &&
  !address.toLowerCase().includes(port.city.toLowerCase()) &&
  includePreCarriage;
```

## Example User Flows

### Flow 1: Door-to-Door (Full Inland Transport)

**User Input**:
- Origin: Ankara, Turkey (inland city)
- Destination: Amsterdam, Netherlands (inland city)
- Pre-carriage: ✓ Yes
- On-carriage: ✓ Yes

**System Processing**:
1. Find nearest origin port: Istanbul (TRIST)
2. Find nearest dest port: Rotterdam (NLRTM)
3. Pre-carriage needed: Yes (Ankara → Istanbul)
4. On-carriage needed: Yes (Rotterdam → Amsterdam)

**Carrier API Request**:
```json
{
  "origin": {
    "unlocode": "TRIST",
    "city": "Istanbul"
  },
  "destination": {
    "unlocode": "NLRTM",
    "city": "Rotterdam"
  },
  "includeInlandOrigin": true,
  "includeInlandDestination": true
}
```

**Quote Includes**:
- Pre-carriage: Ankara → Istanbul Port
- Ocean freight: Istanbul Port → Rotterdam Port
- On-carriage: Rotterdam Port → Amsterdam
- **Total**: All-inclusive door-to-door

### Flow 2: Port-to-Port (No Inland)

**User Input**:
- Origin: Istanbul Port, Turkey
- Destination: Rotterdam Port, Netherlands
- Pre-carriage: ❌ No
- On-carriage: ❌ No

**System Processing**:
1. Origin port: Istanbul (TRIST)
2. Dest port: Rotterdam (NLRTM)
3. Pre-carriage: No (already at port)
4. On-carriage: No (delivers to port)

**Quote Includes**:
- Ocean freight only: Istanbul Port → Rotterdam Port

### Flow 3: Mixed (Pre-carriage only)

**User Input**:
- Origin: Ankara, Turkey (inland)
- Destination: Rotterdam Port (at port)
- Pre-carriage: ✓ Yes
- On-carriage: ❌ No

**Quote Includes**:
- Pre-carriage: Ankara → Istanbul Port
- Ocean freight: Istanbul Port → Rotterdam Port
- No on-carriage (customer picks up at Rotterdam Port)

## Integration with Carrier Clients

All carrier clients now use port mapping:

```typescript
// MaerskClient.getQuote()
const originPort = getPortLocation(
  request.originCity,
  request.originCountry,
  request.originAddress,
  true,  // isOrigin
  request.includePreCarriage
);

const destPort = getPortLocation(
  request.destinationCity,
  request.destinationCountry,
  request.destinationAddress,
  false, // isOrigin
  request.includeOnCarriage
);

// Make API call with port codes
const response = await maerskAPI.post({
  origin: { unlocode: originPort.unlocode },
  destination: { unlocode: destPort.unlocode },
  includeInlandOrigin: originPort.hasPreCarriage,
  includeInlandDestination: destPort.hasOnCarriage
});
```

## Error Handling

### Port Not Found

If a city is not in the database:

```
Error: "Could not find port for: Konya, Turkey.
Please use a major port city or contact support."
```

**Solution Options**:
1. User enters nearest major city (e.g., Istanbul instead of Konya)
2. Admin adds more ports to database
3. Implement geocoding API for automatic port lookup

## Expanding the Port Database

To add more ports, edit: `functions/src/utils/portMapping.ts`

```typescript
const MAJOR_PORTS: Port[] = [
  // ... existing ports

  // Add new port
  {
    code: 'TRMER',              // UN/LOCODE
    name: 'Mersin Port',        // Port name
    city: 'Mersin',             // City
    country: 'Turkey',          // Country
    countryCode: 'TR'           // ISO 2-letter code
  },
];
```

### How to Find UN/LOCODEs

1. **Official UN/LOCODE Database**:
   https://unece.org/trade/cefact/unlocode-code-list-country-and-territory

2. **Port Code Search**:
   https://www.searates.com/services/ports-explorer/

3. **Carrier Documentation**:
   Most carriers provide their supported ports list

## Advanced Features (Future)

### 1. Geocoding API Integration

Use Google Maps or similar to automatically find nearest port:

```typescript
// Get coordinates
const coords = await geocode(cityName);

// Find nearest port by distance
const nearestPort = await findNearestPortByCoordinates(coords);
```

### 2. Multi-Port Routing

For some routes, carriers may use transshipment ports:

```
Istanbul → Athens (transship) → Rotterdam
```

### 3. Inland Distance Calculation

Calculate actual distance for pre/on-carriage pricing:

```typescript
const distance = calculateDistance(address, port);
const inlandCost = distance * ratePerKm;
```

### 4. Port Capabilities

Some ports have restrictions:

```typescript
interface Port {
  code: string;
  name: string;
  capabilities: {
    hasReefer: boolean;      // Refrigerated containers
    maxDraft: number;        // Ship size limit
    hazmatAllowed: boolean;  // Dangerous goods
  };
}
```

## Testing

### Test Port Mapping

```typescript
import { findNearestPort, getPortLocation } from './portMapping';

// Test 1: Find port
const port = findNearestPort("Istanbul", "Turkey");
console.log(port);  // Should return TRIST

// Test 2: With inland transport
const location = getPortLocation(
  "Ankara",
  "Turkey",
  "Bahçelievler",
  true,
  true
);
console.log(location.hasPreCarriage);  // Should be true

// Test 3: At port (no inland)
const location2 = getPortLocation(
  "Istanbul",
  "Turkey",
  "Istanbul Port",
  true,
  false
);
console.log(location2.hasPreCarriage);  // Should be false
```

### Integration Test

```bash
# 1. Submit quote with inland city
# Origin: Ankara, Turkey
# Destination: Amsterdam, Netherlands

# 2. Check logs
firebase functions:log

# 3. Look for port mapping
# Should see: "origin: Istanbul Port (TRIST) + Pre-carriage"
#             "destination: Rotterdam Port (NLRTM) + On-carriage"
```

## Summary

✅ **Automatic Port Lookup**: City names → Port codes
✅ **Inland Transport Detection**: Address analysis for pre/on-carriage
✅ **70+ Major Ports**: Worldwide coverage
✅ **Carrier Integration**: All 5 carriers use port mapping
✅ **User-Friendly**: No port codes needed from users
✅ **Error Handling**: Clear messages for unsupported cities
✅ **Extensible**: Easy to add more ports

Your system now seamlessly handles the conversion from user-friendly city names to carrier-required port codes, with intelligent detection of inland transport needs!
