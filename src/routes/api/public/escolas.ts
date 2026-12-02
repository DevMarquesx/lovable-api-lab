import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { buscarPorRaio } from "@/lib/geografia";
import {
  NORTE_UFS,
  getEscolas,
  jsonWithCors,
  optionsCors,
  type EscolaPublica,
  type NorteUf,
} from "@/lib/observatorio-data";

const geoSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  raio_km: z.coerce.number().positive().max(200).default(15),
});

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export const Route = createFileRoute("/api/public/escolas")({
  server: {
    handlers: {
      OPTIONS: async () => optionsCors(),
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const codigoMunicipio = url.searchParams.get("codigo_municipio")?.trim();
        const ufParam = url.searchParams.get("uf")?.trim().toUpperCase();
        const q = url.searchParams.get("q")?.trim();
        const limitParam = url.searchParams.get("limit");
        const offsetParam = url.searchParams.get("offset");
        const latParam = url.searchParams.get("lat");
        const lonParam = url.searchParams.get("lon");
        const raioParam = url.searchParams.get("raio_km");
        const geoRequested = latParam !== null || lonParam !== null || raioParam !== null;

        if (geoRequested && (!latParam || !lonParam)) {
          return jsonWithCors(
            {
              codigo: "COORDENADAS_INCOMPLETAS",
              motivo: "Para busca por distância, informe lat e lon; raio_km é opcional e vale 15 por padrão.",
            },
            422,
          );
        }

        const geoResult = geoRequested
          ? geoSchema.safeParse({ lat: latParam, lon: lonParam, ...(raioParam !== null ? { raio_km: raioParam } : {}) })
          : null;
        if (geoResult && !geoResult.success) {
          return jsonWithCors(
            {
              codigo: "GEOLOCALIZACAO_INVALIDA",
              motivo: "Use latitude entre -90 e 90, longitude entre -180 e 180 e raio_km entre 0 e 200.",
            },
            422,
          );
        }

        if (codigoMunicipio && !/^[0-9]{7}$/.test(codigoMunicipio)) {
          return jsonWithCors(
            {
              codigo: "CODIGO_INVALIDO",
              motivo: "codigo_municipio deve conter 7 dígitos numéricos (IBGE).",
            },
            422,
          );
        }

        if (ufParam && !NORTE_UFS.includes(ufParam as NorteUf)) {
          return jsonWithCors(
            {
              codigo: "UF_INVALIDA",
              motivo: `UF inválida. Use: ${NORTE_UFS.join(", ")}.`,
            },
            422,
          );
        }

        let lista: Array<EscolaPublica & { distancia_km?: number }> = getEscolas();
        if (geoResult?.success) {
          lista = buscarPorRaio(lista, geoResult.data.lat, geoResult.data.lon, geoResult.data.raio_km);
        }
        if (codigoMunicipio) {
          lista = lista.filter((e) => e.codigo_municipio === codigoMunicipio);
        }
        if (ufParam) {
          lista = lista.filter((e) => e.uf === ufParam);
        }
        if (q) {
          const termo = normalize(q);
          lista = lista.filter(
            (e) =>
              normalize(e.nome).includes(termo) ||
              normalize(e.municipio).includes(termo),
          );
        }

        const offset = Math.max(0, Number.parseInt(offsetParam ?? "0", 10) || 0);
        const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : 0;
        if (parsedLimit > 0) {
          lista = lista.slice(offset, offset + Math.min(parsedLimit, 5000));
        } else if (offset > 0) {
          lista = lista.slice(offset);
        }

        return jsonWithCors(lista);
      },
    },
  },
});