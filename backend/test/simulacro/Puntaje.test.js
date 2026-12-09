const SimulacroService = require('../../src/simulacro/SimulacroService');
const Simulacro = require('../../src/simulacro/model/Simulacro');

// Un puntaje es un nuevo intento en simulacros_examenes: copia duracion, preguntas e id_curso
// del simulacro rendido (id_simulacro = su id_examen) y guarda el puntaje del usuario.
describe('Modulo Simulacro - Puntajes', () => {
    let mockRepository;
    let servicio;

    const simulacroBase = () => new Simulacro({
        id_examen: 2, duracion: 120, preguntas: 40, puntaje: 92, id_curso: 2, id_usuario: 2
    });

    beforeEach(() => {
        mockRepository = {
            findById: jest.fn(),
            save: jest.fn(),
            obtenerPuntajesPorUsuario: jest.fn()
        };
        servicio = new SimulacroService(mockRepository);
    });

    test('guarda el puntaje como un nuevo intento del usuario sobre el simulacro rendido', async () => {
        // Arrange
        const datos = { id_usuario: 1, id_simulacro: 2, puntaje: 85 };
        mockRepository.findById.mockResolvedValue(simulacroBase());
        mockRepository.save.mockImplementation(async (s) => new Simulacro({ ...s, id_examen: 10 }));

        // Act
        const resultado = await servicio.guardarPuntaje(datos);

        // Assert
        expect(mockRepository.findById).toHaveBeenCalledWith(2);
        const intento = mockRepository.save.mock.calls[0][0];
        expect(intento).toBeInstanceOf(Simulacro);
        expect(intento).toMatchObject({ duracion: 120, preguntas: 40, id_curso: 2, id_usuario: 1, puntaje: 85 });
        expect(resultado.id_examen).toBe(10);
        expect(resultado.puntaje).toBe(85);
    });

    test('rechaza con NO_ENCONTRADO si el simulacro no existe y no guarda', async () => {
        // Arrange
        mockRepository.findById.mockResolvedValue(null);

        // Act
        const guardado = servicio.guardarPuntaje({ id_usuario: 1, id_simulacro: 999, puntaje: 50 });

        // Assert
        await expect(guardado).rejects.toMatchObject({ codigo: 'NO_ENCONTRADO', message: 'El simulacro no existe' });
        expect(mockRepository.save).not.toHaveBeenCalled();
    });

    test.each([
        [150, 'fuera de rango'],
        [12.5, 'no entero']
    ])('rechaza un puntaje %p (%s) con VALIDACION y no guarda', async (puntaje) => {
        // Arrange
        mockRepository.findById.mockResolvedValue(simulacroBase());

        // Act
        const guardado = servicio.guardarPuntaje({ id_usuario: 1, id_simulacro: 2, puntaje });

        // Assert
        await expect(guardado).rejects.toMatchObject({ codigo: 'VALIDACION' });
        expect(mockRepository.save).not.toHaveBeenCalled();
    });

    test('rechaza sin id_usuario o id_simulacro con VALIDACION', async () => {
        // Arrange
        const datos = { puntaje: 85 };

        // Act
        const guardado = servicio.guardarPuntaje(datos);

        // Assert
        await expect(guardado).rejects.toMatchObject({ codigo: 'VALIDACION', message: 'El id_usuario e id_simulacro son obligatorios' });
        expect(mockRepository.findById).not.toHaveBeenCalled();
    });

    test('debe obtener los puntajes de un usuario', async () => {
        // Arrange
        const listaMock = [{ id_examen: 1, id_usuario: 1, puntaje: 90, nombre_curso: 'Matemáticas I' }];
        mockRepository.obtenerPuntajesPorUsuario.mockResolvedValue(listaMock);

        // Act
        const resultado = await servicio.obtenerPuntajesPorUsuario(1);

        // Assert
        expect(mockRepository.obtenerPuntajesPorUsuario).toHaveBeenCalledWith(1);
        expect(resultado).toEqual(listaMock);
    });
});
