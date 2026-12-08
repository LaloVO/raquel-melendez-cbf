import type { ConsentimientoDeLaSolicitud } from "@/lib/consentimientoSolicitud";
const getBaseUrl = () => {
  const envUrl = import.meta.env.VITE_CBF_API_URL as string;
  if (envUrl && envUrl.trim() !== "" && envUrl.trim() !== "undefined") {
    return envUrl.trim();
  }
  if (typeof window !== "undefined") {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return "http://localhost:3000/api/cbf";
    }
  }
  return "https://homepty-cbf-tite-testing-chi.vercel.app/api/cbf";
};

const BASE_URL = getBaseUrl();
const API_KEY = (import.meta.env.VITE_CBF_API_KEY as string) || "cbf_live_PENDING_UUID";

export interface CBFImage {
  image_url: string;
}

export interface CBFProperty {
  id: string;
  nombre: string;
  descripcion?: string;
  tipo?: string;
  precio: number;
  area?: number;
  habitaciones?: number;
  banios?: number;
  estacionamientos?: number;
  direccion?: string;
  colonia?: string;
  ciudad_nombre?: string;
  estado_nombre?: string;
  id_tipo_accion?: number;
  latitud?: number;
  longitud?: number;
  caracteristicas?: string;
  imagenes_propiedades?: CBFImage[];
  // Campos de desarrollo
  is_unit?: boolean | null;
  parent_id?: number | null;
  development_verticals?: string[] | null;
  fecha_entrega?: string | null;
  fecha_inicio?: string | null;
  comision?: number | null;
  descripcion_estado?: string | null;
  descripcion_inversion?: string | null;
}

export interface CBFUser {
  id: string;
  nombre_usuario: string;
  email_usuario: string;
  telefono_usuario?: string;
  imagen_perfil_usuario?: string;
}

export interface CBFSite {
  id: string;
  site_name: string;
  subdomain?: string;
  theme_config?: { logo?: string; primaryColor?: string };
  platform_config?: { mapbox_token?: string | null };
}

const headers = () => ({
  Authorization: `Bearer ${API_KEY}`,
  "Content-Type": "application/json",
});

/** Para qué se sube un archivo: CBF decide con eso dónde se guarda y qué tipos acepta. */
export type UploadPurpose = "lead_document" | "seller_document" | "seller_image";

/**
 * Sube un archivo con permiso de CBF y devuelve su ruta (la que se registra en `/leads` o en `/seller-inquiries`). El sitio no
 * escribe en Supabase: CBF elige la ruta y firma una URL de subida de un solo uso, y el archivo va directo a esa URL. Así los
 * documentos quedan en buckets privados (migración 20261016000100 de la Suite) y entran al estatuto de borrado.
 */
export async function uploadFile(file: File, purpose: UploadPurpose): Promise<string> {
  const res = await fetch(`${BASE_URL}/uploads`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ purpose, file_name: file.name, content_type: file.type }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "No fue posible preparar la subida del archivo");
  const { path, upload_url, content_type } = json.data as { path: string; upload_url: string; content_type: string };
  const upload = await fetch(upload_url, { method: "PUT", headers: { "Content-Type": content_type }, body: file });
  if (!upload.ok) throw new Error(`No se pudo subir "${file.name}" (${upload.status}).`);
  return path;
}

/** Captación de propietarios: CBF la guarda a nombre del asesor del sitio (el asesor sale del token, no del cuerpo). */
export async function postSellerInquiry(payload: unknown): Promise<{ id: string }> {
  const res = await fetch(`${BASE_URL}/seller-inquiries`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "No fue posible registrar la captación");
  return json.data;
}

export async function fetchSiteUser(): Promise<{ user: CBFUser; site: CBFSite }> {
  const res = await fetch(`${BASE_URL}/user`, { headers: headers() });
  if (!res.ok) throw new Error("Error al cargar datos del sitio");
  const json = await res.json();
  return json.data;
}

export async function fetchProperties(params?: {
  limit?: number;
  offset?: number;
  tipo?: string;
  id_tipo_accion?: number;
  is_unit?: boolean;
}): Promise<{ data: CBFProperty[]; pagination: { limit: number; offset: number; total: number } }> {
  const query = new URLSearchParams();
  if (params?.limit) query.set("limit", String(params.limit));
  if (params?.offset) query.set("offset", String(params.offset));
  if (params?.tipo) query.set("tipo", params.tipo);
  if (params?.id_tipo_accion !== undefined)
    query.set("id_tipo_accion", String(params.id_tipo_accion));
  if (params?.is_unit !== undefined)
    query.set("is_unit", String(params.is_unit));

  const res = await fetch(`${BASE_URL}/properties?${query}`, { headers: headers() });
  if (!res.ok) throw new Error("Error al cargar propiedades");
  return res.json();
}

export async function fetchProperty(id: string): Promise<CBFProperty> {
  const res = await fetch(`${BASE_URL}/properties/${id}`, { headers: headers() });
  if (!res.ok) throw new Error("Propiedad no encontrada");
  const json = await res.json();
  return json.data ?? json;
}

export function formatPrice(precio: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(precio);
}

export interface LeadSubmission {
  nombre_completo: string;
  email: string;
  telefono: string;
  tipo_operacion: "compra" | "renta";
  tipo_propiedad: string;
  num_habitaciones?: string;
  num_banos?: string;
  num_estacionamientos?: string;
  metros_cuadrados_min?: string;
  metros_cuadrados_max?: string;
  estados_deseados: string[];
  ciudades_deseadas?: string[];
  zonas_especificas?: string;
  estilo_vida_descripcion: string;
  presupuesto_min: string;
  presupuesto_max: string;
  metodo_pago: string[];
  tiene_precalificacion_crediticia?: boolean;
  institucion_crediticia?: string;
  uso_destino: "vivienda_propia" | "inversion" | "negocio" | "vacacional" | "otro";
  detalles_uso?: string;
  documentos_disponibles?: string[];
  /** Documentos subidos con `uploadFile(…, "lead_document")`: `{ <documento>: <ruta> }`. */
  documentos?: Record<string, string>;
  cita_virtual_solicitada?: boolean;
  cita_virtual_fecha_hora?: string;
  /** HPY-195 (IMPL-CBF-2): el aviso aceptado, el consentimiento expreso y los canales autorizados, en el mismo POST (`consentimientoDeLaSolicitud`). */
  consentimiento: ConsentimientoDeLaSolicitud;
}

export async function submitLead(lead: LeadSubmission): Promise<{ success: boolean; data: any }> {
  const res = await fetch(`${BASE_URL}/leads`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(lead),
  });
  if (!res.ok) {
    const errorJson = await res.json().catch(() => ({}));
    throw new Error(errorJson.error || "Error al enviar la solicitud");
  }
  return res.json();
}

export async function fetchBusySlots(): Promise<Array<{ start: string; end: string }>> {
  const res = await fetch(`${BASE_URL}/calendar/busy-slots`, { headers: headers() });
  if (!res.ok) throw new Error("Error al cargar horarios ocupados");
  const json = await res.json();
  return json.busySlots || [];
}

export function actionLabel(id?: number): string {
  const map: Record<number, string> = {
    1: "Venta",
    2: "Renta",
    3: "Traspaso",
    4: "Pre-Venta",
    5: "Aportación",
    6: "Remate"
  };
  return id ? (map[id] ?? "Venta") : "Venta";
}

/**
 * Un catálogo de CBF (`estados`, `ciudades` con `id_estado`, `amenidades`, `tipos-propiedad`, `operaciones`) con el token del
 * sitio, como en la plantilla. Owner, 2026-10-16: los sitios no leen Supabase. Rotación de llaves de la Suite (2026-11-13): la anon
 * heredada que `sellerInquiry.ts` traía escrita se desactiva, y sin esto el formulario de venta se quedaría sin estados, ciudades
 * ni amenidades.
 */
export async function fetchCatalog<T>(catalog: string, params?: Record<string, string>): Promise<T[]> {
  const query = params ? `?${new URLSearchParams(params)}` : "";
  const res = await fetch(`${BASE_URL}/catalogs/${encodeURIComponent(catalog)}${query}`, { headers: headers() });
  if (!res.ok) throw new Error(`No fue posible cargar el catálogo (${res.status}).`);
  const json = await res.json();
  return json.data ?? [];
}
