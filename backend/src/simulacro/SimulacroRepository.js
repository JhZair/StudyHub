const ISimulacroRepository = require('./model/ISimulacroRepository');
const Simulacro = require('./model/Simulacro');

class SimulacroRepository extends ISimulacroRepository {
  constructor(db) {
    super();
    this.db = db;
  }

  async findAll() {
    const [rows] = await this.db.query('SELECT * FROM simulacros_examenes');
    return rows.map((row) => new Simulacro(row));
  }

  async findById(id) {
    const [rows] = await this.db.query('SELECT * FROM simulacros_examenes WHERE id_examen = ?', [id]);
    return rows.length > 0 ? new Simulacro(rows[0]) : null;
  }

  async save(simulacro) {
    try {
      const [result] = await this.db.query(
        'INSERT INTO simulacros_examenes (duracion, preguntas, puntaje, id_curso, id_usuario) VALUES (?, ?, ?, ?, ?)',
        [simulacro.duracion, simulacro.preguntas, simulacro.puntaje, simulacro.id_curso, simulacro.id_usuario]
      );
      return new Simulacro({ ...simulacro, id_examen: result.insertId });
    } catch (err) {
      if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        throw Object.assign(new Error('El curso o el usuario no existe'), { codigo: 'REFERENCIA_INVALIDA' });
      }
      throw err;
    }
  }

  // Historial de intentos del usuario con el nombre del curso, del mas reciente al mas antiguo
  async obtenerPuntajesPorUsuario(idUsuario) {
    const query = `
      SELECT s.*, c.nombre AS nombre_curso
      FROM simulacros_examenes s
      JOIN curso c ON c.id_curso = s.id_curso
      WHERE s.id_usuario = ?
      ORDER BY s.fecha_realizacion DESC
    `;
    const [rows] = await this.db.query(query, [idUsuario]);
    return rows;
  }
}

module.exports = SimulacroRepository;