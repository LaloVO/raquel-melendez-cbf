# Raquel Meléndez - Portal Inmobiliario CBF

Sitio web y portafolio profesional de Raquel Meléndez, Asesora Inmobiliaria.

## Tecnologías Utilizadas

- **Vite**
- **React 18**
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui**

## Desarrollo Local

```bash
# Instalar dependencias
pnpm install

# Iniciar servidor de desarrollo
pnpm dev

# Compilar para producción
pnpm build
```

## Google Ads (conversiones)

El sitio carga la etiqueta de Google (gtag.js) con la cuenta de Google Ads de su dueño en todas las páginas y envía su
conversión cuando alguien contacta: cada formulario enviado con éxito a CBF y el primer clic de la visita en WhatsApp a
un número, en un teléfono o en un correo. Es el paquete `google-ads` 1.0.0: `src/lib/googleAds.ts`, igual en todos los
sitios y descrito en `CBF-Sites/capability-packs/google-ads/`.

Sin cuenta conectada todavía: no se carga nada hasta conectar la de Raquel.

Para conectar la cuenta, del correo de Google Ads «te ha enviado una etiqueta de seguimiento de conversiones» se toman
el ID (`AW-…`, el de `gtag('config', 'AW-…')`) y la etiqueta de la acción (lo que sigue a la barra en
`'send_to': 'AW-…/<etiqueta>'`). Van en el entorno del despliegue (`VITE_GOOGLE_ADS_ID` y `VITE_GOOGLE_ADS_CONVERSION_LABEL`) o en `SITE_GOOGLE_ADS_ID` y `SITE_GOOGLE_ADS_CONVERSION_LABEL` de `src/lib/tracking.ts`, junto con la cuenta esperada de `tests/tracking.test.ts`. El entorno, si define el ID, manda.

Pruebas: `npm test`.
