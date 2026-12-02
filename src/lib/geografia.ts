export interface CoordenadaOpcional {
  lat: number | null;
  lon: number | null;
}

export type ResultadoDistancia<T> = T & { distancia_km: number };

export function distanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const raioTerraKm = 6371.0088;
  const paraRadianos = (graus: number) => (graus * Math.PI) / 180;
  const deltaLat = paraRadianos(lat2 - lat1);
  const deltaLon = paraRadianos(lon2 - lon1);
  const lat1Rad = paraRadianos(lat1);
  const lat2Rad = paraRadianos(lat2);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(deltaLon / 2) ** 2;
  return raioTerraKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function buscarPorRaio<T extends CoordenadaOpcional>(
  itens: T[],
  lat: number,
  lon: number,
  raioKm: number,
): ResultadoDistancia<T>[] {
  return itens
    .filter((item): item is T & { lat: number; lon: number } => item.lat !== null && item.lon !== null)
    .map((item) => ({ ...item, distancia_km: distanciaKm(lat, lon, item.lat, item.lon) }))
    .filter((item) => item.distancia_km <= raioKm)
    .sort((a, b) => a.distancia_km - b.distancia_km)
    .map((item) => ({ ...item, distancia_km: Math.round(item.distancia_km * 100) / 100 }));
}
