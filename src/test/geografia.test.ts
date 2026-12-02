import { describe, expect, it } from "vitest";
import { buscarPorRaio, distanciaKm } from "@/lib/geografia";

describe("Busca geográfica de escolas", () => {
  it("calcula zero no mesmo ponto e distância aproximada entre Belém e Ananindeua", () => {
    expect(distanciaKm(-1.4558, -48.4902, -1.4558, -48.4902)).toBe(0);
    expect(distanciaKm(-1.4558, -48.4902, -1.3656, -48.3722)).toBeGreaterThan(10);
    expect(distanciaKm(-1.4558, -48.4902, -1.3656, -48.3722)).toBeLessThan(20);
  });

  it("retorna somente pontos com coordenadas dentro do raio, ordenados e com distância", () => {
    const resultado = buscarPorRaio(
      [
        { id: "perto", lat: -1.45, lon: -48.48 },
        { id: "longe", lat: -3.1, lon: -60.02 },
        { id: "sem_coordenada", lat: null, lon: null },
        { id: "mesmo_ponto", lat: -1.45, lon: -48.48 },
      ],
      -1.45,
      -48.48,
      15,
    );

    expect(resultado.map((item) => item.id)).toEqual(["perto", "mesmo_ponto"]);
    expect(resultado.every((item) => item.distancia_km === 0)).toBe(true);
  });
});
