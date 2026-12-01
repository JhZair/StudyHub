const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const swaggerUi = require('swagger-ui-express');

// docs/api/openapi.yaml en la raiz del repo (en Docker se monta en /docs/api)
const RUTA_POR_DEFECTO = path.join(__dirname, '..', '..', '..', 'docs', 'api', 'openapi.yaml');

// Sirve Swagger UI en /api-docs y la especificacion en /api-docs/openapi.json.
// Si el archivo no existe (p. ej. en un despliegue sin docs/) la API sigue funcionando.
module.exports = function montarDocumentacionApi(app, rutaEspecificacion = process.env.OPENAPI_PATH || RUTA_POR_DEFECTO) {
  if (!fs.existsSync(rutaEspecificacion)) {
    console.warn(`Documentacion de la API no disponible: no existe ${rutaEspecificacion}`);
    return false;
  }

  const especificacion = YAML.parse(fs.readFileSync(rutaEspecificacion, 'utf8'));

  app.get('/api-docs/openapi.json', (req, res) => {
    res.json(especificacion);
  });
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(especificacion));
  return true;
};
