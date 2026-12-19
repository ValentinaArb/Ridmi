# Ridmi

## Traducción automática al español

El frontend traduce al español los títulos y géneros del catálogo a través del
backend. Para habilitarla, activa Cloud Translation API en un proyecto de Google
Cloud y configura una clave con acceso restringido a esa API en el entorno del
backend:

```text
GOOGLE_TRANSLATE_API_KEY=tu_clave
```

No agregues la clave al repositorio ni al frontend. Sin esta configuración, el
catálogo conserva los textos originales y muestra un aviso de traducción.