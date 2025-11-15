document.addEventListener('DOMContentLoaded', () => {
    // --- Referencias a elementos del DOM ---

    // Contenedores
    const loginContainer   = document.getElementById('login-container');
    const messageContainer = document.getElementById('message-container');

    // Serie I: Login
    const loginForm       = document.getElementById('login-form');
    const usernameInput   = document.getElementById('username');
    const passwordInput   = document.getElementById('password');
    const loginButton     = document.getElementById('login-button');
    const loginMessageDiv = document.getElementById('login-message');

    // Serie II: Envío de mensajes
    const messageForm         = document.getElementById('message-form');
    const messageContentInput = document.getElementById('message-content');
    const sendButton          = document.getElementById('send-button');
    const sendMessageDiv      = document.getElementById('send-message');
    const userDisplay         = document.getElementById('user-display');
    const logoutButton        = document.getElementById('logout-button');

    // Serie III: Vista de chat
    const chatView = document.getElementById('chat-view');

    // --- URLs de la API oficial (login + envío de mensajes) ---
    const API_LOGIN         = 'https://backcvbgtmdesa.azurewebsites.net/api/login/authenticate';
    const API_MENSAJES_POST = 'https://backcvbgtmdesa.azurewebsites.net/api/Mensajes';

    // --- URL de la API local (Node + SQL Server) SOLO para leer mensajes ---
    const API_MENSAJES_DB   = 'http://localhost:3001/api/chat-mensajes';

    // --------------------------------------------------------------------
    // Utilidades
    // --------------------------------------------------------------------

    function setLoading(button, isLoading, textWhenIdle) {
        if (isLoading) {
            button.disabled = true;
            button.textContent = 'Cargando...';
        } else {
            button.disabled = false;
            button.textContent = textWhenIdle;
        }
    }

    function mostrarLogin() {
        loginContainer.classList.remove('hidden');
        messageContainer.classList.add('hidden');
        loginForm.reset();
        loginMessageDiv.textContent = '';
    }

    function mostrarChat() {
        const username = localStorage.getItem('username');
        if (!username) {
            mostrarLogin();
            return;
        }
        userDisplay.textContent = username;
        loginContainer.classList.add('hidden');
        messageContainer.classList.remove('hidden');
        fetchAndDisplayMessages();
    }

    function mostrarFormularioApropiado() {
        const token = localStorage.getItem('authToken');
        const username = localStorage.getItem('username');
        if (token && username) {
            mostrarChat();
        } else {
            mostrarLogin();
        }
    }

    // --------------------------------------------------------------------
    // Serie I: Autenticación (Login)
    // --------------------------------------------------------------------

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();

        if (!username || !password) {
            loginMessageDiv.textContent = 'Ingresa usuario y contraseña.';
            loginMessageDiv.className = 'status-message error';
            return;
        }

        loginMessageDiv.textContent = '';
        loginMessageDiv.className = 'status-message';
        setLoading(loginButton, true, 'Iniciar Sesión');

        try {
            const response = await fetch(API_LOGIN, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    Username: username,
                    Password: password
                })
            });

            if (!response.ok) {
                throw new Error('Credenciales inválidas o error en el servidor.');
            }

            const data = await response.json();
            console.log('Respuesta login:', data);

            // Intentamos detectar el token en varias propiedades comunes
            let token =
                data.token ||
                data.Token ||
                data.accessToken ||
                data.AccessToken ||
                data.bearerToken ||
                data.BearerToken;

            if (!token && typeof data === 'string') {
                token = data;
            }
            if (!token && data && typeof data === 'object' && data.data) {
                token =
                    data.data.token ||
                    data.data.Token ||
                    data.data.accessToken ||
                    data.data.AccessToken;
            }

            if (!token) {
                throw new Error('La API no devolvió un token válido.');
            }

            // Guardamos token y usuario para las Series II y III
            localStorage.setItem('authToken', token);
            localStorage.setItem('username', username);

            loginMessageDiv.textContent = 'Inicio de sesión exitoso.';
            loginMessageDiv.className = 'status-message success';

            // Mostramos el chat
            mostrarChat();
        } catch (error) {
            console.error('Error en login:', error);
            loginMessageDiv.textContent = error.message;
            loginMessageDiv.className = 'status-message error';
        } finally {
            setLoading(loginButton, false, 'Iniciar Sesión');
        }
    });

    // --------------------------------------------------------------------
    // Serie II: Envío de mensajes (Formulario protegido)
    // --------------------------------------------------------------------

    messageForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const token     = localStorage.getItem('authToken');
        const username  = localStorage.getItem('username');
        const contenido = messageContentInput.value.trim();

        if (!token || !username) {
            sendMessageDiv.textContent = 'Sesión expirada. Vuelve a iniciar sesión.';
            sendMessageDiv.className = 'status-message error';
            mostrarLogin();
            return;
        }

        if (!contenido) {
            sendMessageDiv.textContent = 'Escribe un mensaje antes de enviarlo.';
            sendMessageDiv.className = 'status-message error';
            return;
        }

        sendMessageDiv.textContent = '';
        sendMessageDiv.className = 'status-message';
        setLoading(sendButton, true, 'Enviar Mensaje');

        try {
            const body = {
                Cod_Sala: 0,
                Login_Emisor: username,
                Contenido: contenido
            };

            const response = await fetch(API_MENSAJES_POST, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(body)
            });

            if (!response.ok) {
                throw new Error('No se pudo enviar el mensaje (revisa el token o la API).');
            }

            messageContentInput.value = '';
            sendMessageDiv.textContent = '¡Mensaje enviado!';
            sendMessageDiv.className = 'status-message success';

            // Recargar mensajes para incluir el nuevo
            fetchAndDisplayMessages();
        } catch (error) {
            console.error('Error al enviar mensaje:', error);
            sendMessageDiv.textContent = error.message;
            sendMessageDiv.className = 'status-message error';
        } finally {
            setLoading(sendButton, false, 'Enviar Mensaje');
        }
    });

    // --------------------------------------------------------------------
    // Serie III: Visualización de mensajes (vista cronológica)
    // --------------------------------------------------------------------

    async function fetchAndDisplayMessages() {
        const token = localStorage.getItem('authToken');
        const username = localStorage.getItem('username');

        if (!token || !username) {
            return;
        }

        chatView.innerHTML = '<p class="chat-loading">Cargando mensajes...</p>';

        try {
            const response = await fetch(API_MENSAJES_DB);

            if (!response.ok) {
                throw new Error('No se pudieron cargar los mensajes.');
            }

            const mensajes = await response.json();

            chatView.innerHTML = '';

            if (!Array.isArray(mensajes) || mensajes.length === 0) {
                chatView.innerHTML = '<p class="chat-loading">No hay mensajes. ¡Escribe el primero!</p>';
                return;
            }

            // Por si acaso, ordenamos por fecha aquí también
            mensajes.sort((a, b) => {
                const fa = a.Fecha_Envio ? new Date(a.Fecha_Envio).getTime() : 0;
                const fb = b.Fecha_Envio ? new Date(b.Fecha_Envio).getTime() : 0;
                return fa - fb;
            });

            mensajes.forEach(msg => {
                const messageElement = document.createElement('div');
                messageElement.classList.add('chat-message');

                if (msg.Login_Emisor === username) {
                    messageElement.classList.add('mio');
                }

                let fechaStr = '';
                if (msg.Fecha_Envio) {
                    fechaStr = new Date(msg.Fecha_Envio).toLocaleString('es-GT', {
                        dateStyle: 'short',
                        timeStyle: 'short'
                    });
                }

                messageElement.innerHTML = `
                    <strong>${msg.Login_Emisor}</strong>
                    <p>${msg.Contenido}</p>
                    <small>${fechaStr}</small>
                `;

                chatView.appendChild(messageElement);
            });

            chatView.scrollTop = chatView.scrollHeight;
        } catch (error) {
            console.error('Error al obtener mensajes:', error);
            chatView.innerHTML = `<p class="chat-loading error">${error.message}</p>`;
        }
    }

    // --------------------------------------------------------------------
    // Cerrar sesión
    // --------------------------------------------------------------------

    logoutButton.addEventListener('click', () => {
        localStorage.removeItem('authToken');
        localStorage.removeItem('username');
        sendMessageDiv.textContent = '';
        loginMessageDiv.textContent = '';
        chatView.innerHTML = '';
        mostrarLogin();
    });

    // Inicialización
    mostrarFormularioApropiado();
});
