// Simplified zone lookup using 3-digit ZIP prefix pairs
// For production accuracy use USPS Zone Chart lookup (pe.usps.com/text/imm/usps-zone-chart.htm)
// or UPS/FedEx zone locator tools.
//
// This implementation uses geographic distance approximations grouped by US region.

type Region =
  | "northeast"   // 010-079, 100-149
  | "southeast"   // 300-399
  | "midwest"     // 450-499, 600-649
  | "plains"      // 570-588, 680-693
  | "south"       // 700-799
  | "mountain"    // 800-846
  | "west"        // 850-899, 900-961
  | "northwest";  // 970-994

function getRegion(prefix: number): Region {
  if ((prefix >= 10 && prefix <= 79) || (prefix >= 100 && prefix <= 149)) return "northeast";
  if (prefix >= 300 && prefix <= 399) return "southeast";
  if ((prefix >= 450 && prefix <= 499) || (prefix >= 600 && prefix <= 649)) return "midwest";
  if ((prefix >= 570 && prefix <= 588) || (prefix >= 680 && prefix <= 693)) return "plains";
  if (prefix >= 700 && prefix <= 799) return "south";
  if (prefix >= 800 && prefix <= 846) return "mountain";
  if ((prefix >= 850 && prefix <= 899) || (prefix >= 900 && prefix <= 961)) return "west";
  if (prefix >= 970 && prefix <= 994) return "northwest";
  // Default fallback: map remaining prefixes to nearest region
  if (prefix >= 80 && prefix <= 99) return "northeast";
  if (prefix >= 150 && prefix <= 299) return "northeast";
  if (prefix >= 400 && prefix <= 449) return "southeast";
  if (prefix >= 500 && prefix <= 569) return "midwest";
  if (prefix >= 962 && prefix <= 969) return "west";
  return "midwest";
}

const ZONE_MATRIX: Record<Region, Record<Region, number>> = {
  northeast: { northeast: 2, southeast: 4, midwest: 4, plains: 5, south: 5, mountain: 6, west: 8, northwest: 8 },
  southeast: { northeast: 4, southeast: 2, midwest: 4, plains: 4, south: 3, mountain: 5, west: 7, northwest: 7 },
  midwest:   { northeast: 4, southeast: 4, midwest: 2, plains: 3, south: 4, mountain: 5, west: 7, northwest: 6 },
  plains:    { northeast: 5, southeast: 4, midwest: 3, plains: 2, south: 3, mountain: 4, west: 6, northwest: 5 },
  south:     { northeast: 5, southeast: 3, midwest: 4, plains: 3, south: 2, mountain: 4, west: 6, northwest: 6 },
  mountain:  { northeast: 6, southeast: 5, midwest: 5, plains: 4, south: 4, mountain: 2, west: 4, northwest: 4 },
  west:      { northeast: 8, southeast: 7, midwest: 7, plains: 6, south: 6, mountain: 4, west: 2, northwest: 3 },
  northwest: { northeast: 8, southeast: 7, midwest: 6, plains: 5, south: 6, mountain: 4, west: 3, northwest: 2 },
};

export function getZone(originZip: string, destZip: string): number {
  const originPrefix = parseInt(originZip.substring(0, 3), 10);
  const destPrefix = parseInt(destZip.substring(0, 3), 10);
  if (isNaN(originPrefix) || isNaN(destPrefix)) return 4;
  const originRegion = getRegion(originPrefix);
  const destRegion = getRegion(destPrefix);
  return ZONE_MATRIX[originRegion][destRegion];
}

// UPS uses zones 2-8 (no zone 1). Map zone 1 → 2.
export function getUPSZone(originZip: string, destZip: string): number {
  const z = getZone(originZip, destZip);
  return Math.max(z, 2);
}
