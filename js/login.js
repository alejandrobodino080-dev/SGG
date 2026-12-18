let intentos = 0;
document.addEventListener('DOMContentLoaded', async () => {
    const db = await initDatabase();
    const form = document.getElementById('login-form');
    const msg = document.getElementById('login-message');
    const btn = document.getElementById('btn-login');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const pass = document.getElementById('login-password').value.trim();

            if (intentos >= 3) {
                msg.textContent = 'Bloqueo activo por 30 segundos.';
                msg.className = 'message-banner error';
                return;
            }

            const stmt = db.prepare("SELECT * FROM usuarios WHERE (email = :email OR nombre = :email) AND password = :pass");
            stmt.bind({ ':email': email, ':pass': pass });

            if (stmt.step()) {
                const user = stmt.getAsObject();
                stmt.free();
                intentos = 0;
                localStorage.setItem('usuario_activo', user.email);
                msg.textContent = '¡Acceso exitoso!';
                msg.className = 'message-banner success';
                setTimeout(() => window.location.href = 'dashboard.html', 1000);
            } else {
                stmt.free();
                intentos++;
                if (intentos >= 3) {
                    btn.disabled = true;
                    msg.textContent = '3 intentos fallidos. Bloqueado por 30s.';
                    msg.className = 'message-banner error';
                    setTimeout(() => { btn.disabled = false; intentos = 0; msg.style.display = 'none'; }, 30000);
                } else {
                    msg.textContent = `Credenciales incorrectas (Intento ${intentos}/3).`;
                    msg.className = 'message-banner error';
                }
            }
        });
    }
});
