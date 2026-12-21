// ========================================
// CONFIGURACIÓN DE USUARIOS DE PRUEBA
// ========================================

const usuarios = [
    {
        usuario: "admin",
        contrasena: "admin123",
        rol: "administrador"
    },
    {
        usuario: "visitante",
        contrasena: "visitante123",
        rol: "visitante"
    }
];

// ========================================
// ELEMENTOS HTML
// ========================================

const formulario = document.getElementById("loginForm");
const campoUsuario = document.getElementById("usuario");
const campoContrasena = document.getElementById("contrasena");

const mensaje = document.getElementById("mensaje");
const botonLogin = document.getElementById("loginButton");
const botonMostrar = document.getElementById("togglePassword");

// ========================================
// MOSTRAR / OCULTAR CONTRASEÑA
// ========================================

botonMostrar.addEventListener("click", () => {

    const estaOculta = campoContrasena.type === "password";

    campoContrasena.type = estaOculta ? "text" : "password";

    botonMostrar.textContent = estaOculta ? "Ocultar" : "Mostrar";

    botonMostrar.setAttribute(
        "aria-label",
        estaOculta ? "Ocultar contraseña" : "Mostrar contraseña"
    );

});

// ========================================
// INICIO DE SESIÓN
// ========================================

formulario.addEventListener("submit", (e) => {

    e.preventDefault();

    const usuarioIngresado = campoUsuario.value.trim().toLowerCase();
    const contrasenaIngresada = campoContrasena.value;

    mensaje.textContent = "";
    mensaje.className = "mensaje";

    // Comprobar campos vacíos

    if (!usuarioIngresado || !contrasenaIngresada) {

    mostrarMensaje("Debes completar todos los campos.", "error");

    agitarTarjeta();

    return;

    }   


    // Buscar usuario

    const usuarioEncontrado = usuarios.find((u) => {

        return (
            u.usuario === usuarioIngresado &&
            u.contrasena === contrasenaIngresada
        );

    });

    // Credenciales incorrectas

    if (!usuarioEncontrado) {

    mostrarMensaje("Usuario o contraseña incorrectos.", "error");

    agitarTarjeta();

    campoContrasena.value = "";
    campoContrasena.focus();

    return;

    }

    // Guardar sesión temporal

    const sesion = {
        usuario: usuarioEncontrado.usuario,
        rol: usuarioEncontrado.rol
    };

    sessionStorage.setItem(
        "canaimaSesion",
        JSON.stringify(sesion)
    );

    // Acceso correcto

    mostrarMensaje(
        "¡Bienvenido! Redirigiendo...",
        "exito"
    );

    botonLogin.disabled = true;
    botonLogin.textContent = "Ingresando...";

    // Redireccionar según el rol

    setTimeout(() => {

        if (usuarioEncontrado.rol === "administrador") {

            window.location.href = "../admin/index.html";

        } else {

            window.location.href = "../menu/index.html";

        }

    }, 800);

});

// ========================================
// FUNCIÓN PARA MOSTRAR MENSAJES
// ========================================

function mostrarMensaje(texto, tipo) {

    mensaje.textContent = texto;
    mensaje.className = `mensaje ${tipo}`;

}

// ========================================
// ANIMACIÓN DE ERROR: TEMBLOR
// ========================================

const tarjetaLogin = document.querySelector(".login-card");

function agitarTarjeta() {

    // Reiniciar la animación si ya estaba activa
    tarjetaLogin.classList.remove("error-shake");

    // Forzar el reinicio de la animación
    void tarjetaLogin.offsetWidth;

    // Activar el temblor
    tarjetaLogin.classList.add("error-shake");

}
