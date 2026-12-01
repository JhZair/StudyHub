const path = require('node:path');
const express = require('express');
const montarDocumentacionApi = require('../../src/shared/documentacionApi');

const RUTA_ESPECIFICACION = path.join(__dirname, '..', '..', '..', 'docs', 'api', 'openapi.yaml');

// Rutas que registran index.js y los controladores
const RUTAS_DEL_BACKEND = [
  ['post', '/api/auth/signup'],
  ['post', '/api/auth/login'],
  ['get', '/api/auth/perfil'],
  ['post', '/api/auth/logout'],
  ['get', '/api/usuarios'],
  ['post', '/api/usuarios'],
  ['get', '/api/cursos'],
  ['post', '/api/cursos'],
  ['get', '/api/simulacros'],
  ['post', '/api/simulacros'],
  ['post', '/api/simulacros/puntajes/guardar'],
  ['get', '/api/simulacros/puntajes/usuario/{id}'],
  ['get', '/api/recursos'],
  ['post', '/api/recursos'],
  ['get', '/uploads/{archivo}'],
  ['get', '/rdf']
];

const levantar = async (app) => {
  const servidor = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  return { servidor, base: `http://localhost:${servidor.address().port}` };
};

describe('montarDocumentacionApi', () => {
  let servidor;
  let base;

  afterEach(async () => {
    if (servidor) {
      await new Promise((resolve) => servidor.close(resolve));
      servidor = null;
    }
  });

  test('sirve Swagger UI en /api-docs', async () => {
    // Arrange
    const app = express();
    montarDocumentacionApi(app, RUTA_ESPECIFICACION);
    ({ servidor, base } = await levantar(app));

    // Act
    const respuesta = await fetch(`${base}/api-docs/`);
    const html = await respuesta.text();

    // Assert
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get('content-type')).toMatch(/text\/html/);
    expect(html).toContain('swagger-ui');
  });

  test('expone la especificacion OpenAPI 3 en /api-docs/openapi.json', async () => {
    // Arrange
    const app = express();
    montarDocumentacionApi(app, RUTA_ESPECIFICACION);
    ({ servidor, base } = await levantar(app));

    // Act
    const respuesta = await fetch(`${base}/api-docs/openapi.json`);
    const especificacion = await respuesta.json();

    // Assert
    expect(respuesta.status).toBe(200);
    expect(especificacion.openapi).toMatch(/^3\./);
    expect(especificacion.info.title).toBe('StudyHub API');
  });

  test.each(RUTAS_DEL_BACKEND)('la especificacion documenta %s %s con sus respuestas', async (metodo, ruta) => {
    // Arrange
    const app = express();
    montarDocumentacionApi(app, RUTA_ESPECIFICACION);
    ({ servidor, base } = await levantar(app));

    // Act
    const especificacion = await (await fetch(`${base}/api-docs/openapi.json`)).json();
    const operacion = especificacion.paths[ruta]?.[metodo];

    // Assert
    expect(operacion).toBeDefined();
    expect(Object.keys(operacion.responses).length).toBeGreaterThan(0);
  });

  test('si no encuentra el archivo no monta la ruta y devuelve false', async () => {
    // Arrange
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const app = express();

    // Act
    const montada = montarDocumentacionApi(app, path.join(__dirname, 'no-existe.yaml'));
    ({ servidor, base } = await levantar(app));
    const respuesta = await fetch(`${base}/api-docs/`);

    // Assert
    expect(montada).toBe(false);
    expect(respuesta.status).toBe(404);
    console.warn.mockRestore();
  });
});
