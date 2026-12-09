const IRecursoRepository = require('./model/IRecursoRepository');

class RecursoRepository extends IRecursoRepository {
    constructor(db) {
        super();
        this.db = db; 
    }

    async findAll() {
        const [rows] = await this.db.query('SELECT * FROM recursos');
        return rows;
    }

    async save(recurso) {
        // La ruta del archivo subido (recurso.url) se guarda en la columna archivo
        const query = `
            INSERT INTO recursos (titulo, descripcion, id_curso, id_usuario, archivo) 
            VALUES (?, ?, ?, ?, ?)
        `;
        const params = [
            recurso.titulo, 
            recurso.descripcion || '', 
            recurso.id_curso, 
            recurso.id_usuario, 
            recurso.url
        ];

        const [result] = await this.db.query(query, params);
        return result;
    }
}

module.exports = RecursoRepository;