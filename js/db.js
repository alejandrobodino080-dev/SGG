let dbInstance = null;

async function initDatabase() {
    if (dbInstance) return dbInstance;
    try {
        const SQL = await initSqlJs({
            locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
        });

        const root = await navigator.storage.getDirectory();
        let fileBytes = null;
        try {
            const fileHandle = await root.getFileHandle(CONFIG.DB_NAME, { create: false });
            const file = await fileHandle.getFile();
            const arrayBuffer = await file.arrayBuffer();
            fileBytes = new Uint8Array(arrayBuffer);
        } catch (e) {
            console.log('Creando nueva base de datos SQLite en OPFS...');
        }

        if (fileBytes && fileBytes.length > 0) {
            dbInstance = new SQL.Database(fileBytes);
        } else {
            dbInstance = new SQL.Database();
            createTables(dbInstance);
            await saveDBToOPFS(dbInstance);
        }

        return dbInstance;
    } catch (err) {
        console.error('Error al inicializar SQLite/OPFS:', err);
        throw err;
    }
}

function createTables(db) {
    db.run(`
        CREATE TABLE IF NOT EXISTS usuarios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nombre TEXT NOT NULL,
            fecha_nacimiento TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        );
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS movimientos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email_usuario TEXT NOT NULL,
            tipo_movimiento TEXT CHECK(tipo_movimiento IN ('ingreso', 'egreso')) NOT NULL,
            monto REAL CHECK(monto > 0) NOT NULL,
            fecha TEXT NOT NULL,
            categoria TEXT NOT NULL,
            descripcion TEXT NOT NULL,
            url_comprobante TEXT,
            activo INTEGER DEFAULT 1 NOT NULL,
            FOREIGN KEY (email_usuario) REFERENCES usuarios(email)
        );
    `);

    try {
        db.run(`INSERT OR IGNORE INTO usuarios (nombre, fecha_nacimiento, email, password) VALUES ('Admin', '1995-01-01', 'admin@sgg.com', 'Pass123!');`);
    } catch (e) {}
}

async function saveDBToOPFS(db) {
    if (!db) return;
    try {
        const data = db.export();
        const root = await navigator.storage.getDirectory();
        const fileHandle = await root.getFileHandle(CONFIG.DB_NAME, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(data);
        await writable.close();
        console.log('SQLite guardado exitosamente en OPFS.');
    } catch (err) {
        console.error('Error al guardar en OPFS:', err);
    }
}
