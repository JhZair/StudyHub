const RecursoRepository = require('../../src/recurso/RecursoRepository');
const Recurso = require('../../src/recurso/model/Recurso');
const { columnasInexistentes } = require('../helpers/esquemaSql');

describe('Repositorio: RecursoRepository', () => {
    let mockDb;
    let repositorio;

    beforeEach(() => {
        mockDb = {
            query: jest.fn()
        };
        repositorio = new RecursoRepository(mockDb);
    });

    test('debe devolver la lista de recursos al buscar existentes', async () => {
        // // Arrange
        const filasEsperadas = [
            { id: 1, titulo: 'Apuntes BD', id_curso: 1, id_usuario: 2, url: '/uploads/apuntes.pdf' }
        ];
        mockDb.query.mockResolvedValue([filasEsperadas]);

        // // Act
        const resultado = await repositorio.findAll();

        // // Assert
        expect(mockDb.query).toHaveBeenCalledWith('SELECT * FROM recursos');
        expect(resultado).toEqual(filasEsperadas);
    });

    test('debe devolver un arreglo vacío cuando no hay recursos', async () => {
        // // Arrange
        mockDb.query.mockResolvedValue([[]]);

        // // Act
        const resultado = await repositorio.findAll();

        // // Assert
        expect(resultado).toEqual([]);
    });

    test('debe ejecutar la consulta SQL insertando id_curso e id_usuario correctamente', async () => {
        // // Arrange
        const insertResult = { insertId: 5, affectedRows: 1 };
        mockDb.query.mockResolvedValue([insertResult]);

        const nuevoRecurso = new Recurso({
            titulo: 'Guía de Refactoring',
            descripcion: 'Material de estudio TDD',
            id_curso: 10,
            id_usuario: 5,
            url: '/uploads/guia.pdf'
        });

        // // Act
        const resultado = await repositorio.save(nuevoRecurso);

        // // Assert
        expect(mockDb.query).toHaveBeenCalledWith(
            expect.stringMatching(/INSERT INTO recursos.*id_curso.*id_usuario/i),
            expect.arrayContaining([
                nuevoRecurso.titulo,
                nuevoRecurso.descripcion,
                nuevoRecurso.id_curso,
                nuevoRecurso.id_usuario,
                nuevoRecurso.url
            ])
        );
        expect(resultado).toEqual(insertResult);
    });

    test('save guarda la ruta del archivo subido en la columna archivo', async () => {
        // Arrange
        mockDb.query.mockResolvedValue([{ insertId: 8, affectedRows: 1 }]);
        const recurso = new Recurso({ titulo: 'Guía', id_curso: 1, id_usuario: 1, url: '/uploads/123-456.pdf' });

        // Act
        await repositorio.save(recurso);

        // Assert
        const [sql, parametros] = mockDb.query.mock.calls[0];
        const columnas = sql.match(/INSERT INTO recursos\s*\(([^)]*)\)/i)[1].split(',').map((c) => c.trim());
        expect(parametros[columnas.indexOf('archivo')]).toBe('/uploads/123-456.pdf');
    });

    test('las consultas solo usan columnas que existen en recursos', async () => {
        // Arrange
        mockDb.query.mockResolvedValue([{ insertId: 9, affectedRows: 1 }]);
        const recurso = new Recurso({ titulo: 'Guía', id_curso: 1, id_usuario: 1, url: '/uploads/a.pdf' });

        // Act
        await repositorio.save(recurso);

        // Assert
        const [sql] = mockDb.query.mock.calls[0];
        expect(columnasInexistentes(sql, 'recursos')).toEqual([]);
    });
});
