document.addEventListener('DOMContentLoaded', async () => {
    const db = await initDatabase();
    const form = document.getElementById('registro-form');
    const msg = document.getElementById('reg-message');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nombre = document.getElementById('reg-nombre').value.trim();
            const nacimiento = document.getElementById('reg-nacimiento').value;
            const email = document.getElementById('reg-email').value.trim();
            const pass = document.getElementById('reg-password').value;
            const confirm = document.getElementById('reg-confirm').value;

            if (pass !== confirm) {
                msg.textContent = 'Las contrasenas no coinciden.';
                msg.className = 'message-banner error';
                return;
            }

            // Edad >= 14
            const age = new Date().getFullYear() - new Date(nacimiento).getFullYear();
            if (age < 14) {
                msg.textContent = 'Debes ser mayor de 14 anos.';
                msg.className = 'message-banner error';
                return;
            }

            try {
                db.run("INSERT INTO usuarios (nombre, fecha_nacimiento, email, password) VALUES (?, ?, ?, ?)", [nombre, nacimiento, email, pass]);
                await saveDBToOPFS(db);
                msg.textContent = '¡Cuenta creada con exito!';
                msg.className = 'message-banner success';
                setTimeout(() => window.location.href = 'index.html', 1000);
            } catch (err) {
                msg.textContent = 'El correo ya existe.';
                msg.className = 'message-banner error';
            }
        });
    }
});
