let db = null;
let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
    currentUser = localStorage.getItem('usuario_activo');
    if (!currentUser) {
        window.location.href = 'index.html';
        return;
    }

    db = await initDatabase();
    document.getElementById('user-display').textContent = currentUser;

    document.getElementById('btn-logout').addEventListener('click', () => {
        localStorage.removeItem('usuario_activo');
        window.location.href = 'index.html';
    });

    document.getElementById('movimiento-form').addEventListener('submit', handleSave);
    document.getElementById('filter-cat').addEventListener('change', renderTable);

    render();
});

async function handleSave(e) {
    e.preventDefault();
    const id = document.getElementById('mov-id').value;
    const tipo = document.getElementById('mov-tipo').value;
    const monto = parseFloat(document.getElementById('mov-monto').value);
    const fecha = document.getElementById('mov-fecha').value;
    const categoria = document.getElementById('mov-categoria').value;
    const descripcion = document.getElementById('mov-descripcion').value.trim();
    const fileInput = document.getElementById('mov-comprobante');

    if (monto <= 0) return;

    let urlComp = null;
    if (fileInput.files.length > 0) {
        try {
            const formData = new FormData();
            formData.append('image', fileInput.files[0]);
            const res = await fetch(`${CONFIG.IMGBB_UPLOAD_URL}?key=${CONFIG.IMGBB_API_KEY}`, { method: 'POST', body: formData });
            const data = await res.json();
            if (data?.data?.url) urlComp = data.data.url;
        } catch (err) {
            console.warn('API REST no disponible, resiliencia activa:', err);
        }
    }

    if (id) {
        db.run(`UPDATE movimientos SET tipo_movimiento=?, monto=?, fecha=?, categoria=?, descripcion=? WHERE id=? AND email_usuario=?`,
               [tipo, monto, fecha, categoria, descripcion, id, currentUser]);
    } else {
        db.run(`INSERT INTO movimientos (email_usuario, tipo_movimiento, monto, fecha, categoria, descripcion, url_comprobante, activo) VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
               [currentUser, tipo, monto, fecha, categoria, descripcion, urlComp]);
    }

    await saveDBToOPFS(db);
    document.getElementById('movimiento-form').reset();
    document.getElementById('mov-id').value = '';
    render();
}

function render() {
    renderCards();
    renderTable();
}

function renderCards() {
    let ing = 0, egr = 0;
    const res = db.exec(`SELECT tipo_movimiento, SUM(monto) FROM movimientos WHERE email_usuario='${currentUser}' AND activo=1 GROUP BY tipo_movimiento`);
    if (res.length > 0) {
        res[0].values.forEach(r => {
            if (r[0] === 'ingreso') ing = r[1];
            if (r[0] === 'egreso') egr = r[1];
        });
    }
    document.getElementById('total-balance').textContent = `$${(ing - egr).toFixed(2)}`;
    document.getElementById('total-ingresos').textContent = `$${ing.toFixed(2)}`;
    document.getElementById('total-egresos').textContent = `$${egr.toFixed(2)}`;
}

function renderTable() {
    const filter = document.getElementById('filter-cat').value;
    const tbody = document.getElementById('tbody-movimientos');
    tbody.innerHTML = '';

    let q = `SELECT id, fecha, tipo_movimiento, categoria, descripcion, monto, url_comprobante FROM movimientos WHERE email_usuario='${currentUser}' AND activo=1`;
    if (filter !== 'ALL') q += ` AND categoria='${filter}'`;
    q += ` ORDER BY fecha DESC`;

    const res = db.exec(q);
    if (res.length > 0) {
        res[0].values.forEach(r => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${r[1]}</td>
                <td>${r[2]}</td>
                <td>${r[3]}</td>
                <td>${r[4]}</td>
                <td>${r[6] ? `<a href="${r[6]}" target="_blank">Ver</a>` : '-'}</td>
                <td>$${r[5].toFixed(2)}</td>
                <td>
                    <button onclick="editMov(${r[0]})">Editar</button>
                    <button onclick="deleteMov(${r[0]})">Eliminar</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    }
}

window.editMov = function(id) {
    const res = db.exec(`SELECT * FROM movimientos WHERE id=${id}`);
    if (res.length > 0) {
        const m = res[0].values[0];
        document.getElementById('mov-id').value = m[0];
        document.getElementById('mov-tipo').value = m[2];
        document.getElementById('mov-monto').value = m[3];
        document.getElementById('mov-fecha').value = m[4];
        document.getElementById('mov-categoria').value = m[5];
        document.getElementById('mov-descripcion').value = m[6];
    }
};

window.deleteMov = async function(id) {
    if (confirm('¿Desea ocultar este movimiento? (Soft Delete activo=0)')) {
        db.run(`UPDATE movimientos SET activo=0 WHERE id=?`, [id]);
        await saveDBToOPFS(db);
        render();
    }
};
