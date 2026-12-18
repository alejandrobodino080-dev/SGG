document.addEventListener('DOMContentLoaded', async () => {
    const db = await initDatabase();
    const form = document.getElementById('recuperar-form');
    const msg = document.getElementById('rec-message');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('rec-email').value.trim();
            const newPass = document.getElementById('rec-new-password').value;
            const confirm = document.getElementById('rec-confirm').value;

            if (newPass !== confirm) {
                msg.textContent = 'Las contrasenas no coinciden.';
                msg.className = 'message-banner error';
                return;
            }

            const stmt = db.prepare("SELECT password FROM usuarios WHERE email = ?");
            stmt.bind([email]);

            if (stmt.step()) {
                const cur = stmt.getAsObject().password;
                stmt.free();

                if (cur === newPass) {
                    msg.textContent = 'La nueva clave debe ser distinta de la actual.';
                    msg.className = 'message-banner error';
                    return;
                }

                db.run("UPDATE usuarios SET password = ? WHERE email = ?", [newPass, email]);
                await saveDBToOPFS(db);
                msg.textContent = 'Contrasena actualizada.';
                msg.className = 'message-banner success';
                setTimeout(() => window.location.href = 'index.html', 1000);
            } else {
                stmt.free();
                msg.textContent = 'Usuario no encontrado.';
                msg.className = 'message-banner error';
            }
        });
    }
});
