const Simulacro = require('./model/Simulacro');

// Errores de negocio: los controllers/manejadorErrores deciden el status HTTP segun `codigo`
const errorDeNegocio = (codigo, mensaje) => Object.assign(new Error(mensaje), { codigo });

class SimulacroService {
  constructor(simulacroRepository) {
    this.simulacroRepository = simulacroRepository;
  }

  async listar() {
    return this.simulacroRepository.findAll();
  }

  async registrar({ duracion, preguntas, puntaje, id_curso, id_usuario }) {
    let simulacro;
    try {
      simulacro = new Simulacro({ duracion, preguntas, puntaje: puntaje ?? null, id_curso, id_usuario });
    } catch (err) {
      throw errorDeNegocio('VALIDACION', err.message);
    }

    return this.simulacroRepository.save(simulacro);
  }

  // Fix #41: Guardar puntaje de intento.
  // El intento es una nueva fila de simulacros_examenes que copia duracion, preguntas e id_curso
  // del simulacro rendido (id_simulacro = su id_examen) con el puntaje del usuario.
  async guardarPuntaje(datosPuntaje) {
    const { id_usuario, id_simulacro, puntaje } = datosPuntaje || {};

    if (!id_usuario || !id_simulacro) {
      throw errorDeNegocio('VALIDACION', 'El id_usuario e id_simulacro son obligatorios');
    }
    if (typeof puntaje !== 'number' || Number.isNaN(puntaje)) {
      throw errorDeNegocio('VALIDACION', 'El puntaje debe ser un número válido');
    }

    const simulacro = await this.simulacroRepository.findById(id_simulacro);
    if (!simulacro) {
      throw errorDeNegocio('NO_ENCONTRADO', 'El simulacro no existe');
    }

    let intento;
    try {
      intento = new Simulacro({
        duracion: simulacro.duracion,
        preguntas: simulacro.preguntas,
        puntaje,
        id_curso: simulacro.id_curso,
        id_usuario
      });
    } catch (err) {
      throw errorDeNegocio('VALIDACION', err.message);
    }

    return this.simulacroRepository.save(intento);
  }

  // Fix #41: Obtener historial de puntajes por usuario
  async obtenerPuntajesPorUsuario(idUsuario) {
    if (!idUsuario) {
      throw errorDeNegocio('VALIDACION', 'El id_usuario es obligatorio');
    }
    return await this.simulacroRepository.obtenerPuntajesPorUsuario(idUsuario);
  }
}

module.exports = SimulacroService;