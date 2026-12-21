// ========================================
// CONFIGURACIÓN DE USUARIOS
// ========================================

const USUARIOS_KEY = "canaimaUsuarios";

const usuariosPredeterminados = [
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

// Cargar usuarios guardados
function cargarUsuarios() {
    try {
        const guardados = JSON.parse(
            localStorage.getItem(USUARIOS_KEY)
        );

        if (Array.isArray(guardados)) {
            return [...usuariosPredeterminados, ...guardados];
        }

    } catch (error) {
        console.error("Error al cargar usuarios:", error);
    }

    return [...usuariosPredeterminados];
}

let usuarios = cargarUsuarios();


// ========================================
// ELEMENTOS HTML
// ========================================

const formulario = document.getElementById("loginForm");
const campoUsuario = document.getElementById("usuario");
const campoContrasena = document.getElementById("contrasena");

const mensaje = document.getElementById("mensaje");
const botonLogin = document.getElementById("loginButton");
const botonMostrar = document.getElementById("togglePassword");

const formularioRegistro = document.getElementById("registerForm");

const nuevoUsuario = document.getElementById("nuevoUsuario");
const confirmarUsuario = document.getElementById("confirmarUsuario");

const nuevaContrasena = document.getElementById("nuevaContrasena");
const confirmarContrasena = document.getElementById("confirmarContrasena");

const mensajeRegistro = document.getElementById("registerMensaje");

const botonMostrarNueva = document.getElementById("toggleNewPassword");

const botonMostrarRegistro = document.getElementById("showRegisterBtn");
const botonMostrarLogin = document.getElementById("showLoginBtn");

const tarjetaLogin = document.querySelector(".login-card");


// ========================================
// COMPROBAR SESIÓN ADMINISTRATIVA
// ========================================

function esAdministradorActivo() {

    try {
        const sesion = JSON.parse(
            sessionStorage.getItem("canaimaSesion")
        );

        return sesion && sesion.rol === "administrador";

    } catch (error) {
        return false;
    }

}


// ========================================
// CAMBIAR ENTRE FORMULARIOS
// ========================================

function mostrarFormularioRegistro() {

    formulario.hidden = true;
    formularioRegistro.hidden = false;

    formularioRegistro.reset();

    mensajeRegistro.textContent = "";
    mensajeRegistro.className = "mensaje";

    actualizarRequisitos();

}

function mostrarFormularioLogin() {

    formularioRegistro.hidden = true;
    formulario.hidden = false;

    formulario.reset();

    mensaje.textContent = "";
    mensaje.className = "mensaje";

    botonLogin.disabled = false;
    botonLogin.textContent = "Iniciar sesión";

}


// ========================================
// ACCESO AL MODO REGISTRO
// ========================================

const parametros = new URLSearchParams(window.location.search);

const modoRegistro = parametros.get("modo") === "registro";

if (modoRegistro) {

    if (esAdministradorActivo()) {
        mostrarFormularioRegistro();
    } else {
        mostrarFormularioLogin();

        mostrarMensaje(
            "Debes iniciar sesión como administrador para registrar usuarios.",
            "error"
        );
    }

}

botonMostrarRegistro?.addEventListener(
    "click",
    () => {

        if (!esAdministradorActivo()) {

            mostrarMensaje(
                "Solo un administrador puede registrar usuarios.",
                "error"
            );

            return;
        }

        mostrarFormularioRegistro();

    }
);

botonMostrarLogin?.addEventListener(
    "click",
    mostrarFormularioLogin
);


// ========================================
// MOSTRAR / OCULTAR CONTRASEÑAS
// ========================================

function configurarVisibilidad(boton, campo) {

    if (!boton || !campo) return;

    boton.addEventListener("click", () => {

        const estaOculta = campo.type === "password";

        campo.type = estaOculta ? "text" : "password";

        boton.textContent = estaOculta ? "Ocultar" : "Mostrar";

        boton.setAttribute(
            "aria-label",
            estaOculta ? "Ocultar contraseña" : "Mostrar contraseña"
        );

    });

}

configurarVisibilidad(botonMostrar, campoContrasena);

configurarVisibilidad(botonMostrarNueva, nuevaContrasena);


// ========================================
// INICIO DE SESIÓN
// ========================================

formulario.addEventListener("submit", (e) => {

    e.preventDefault();

    const usuarioIngresado = campoUsuario.value.trim().toLowerCase();
    const contrasenaIngresada = campoContrasena.value;

    mostrarMensaje("", "");

    if (!usuarioIngresado || !contrasenaIngresada) {

        mostrarMensaje(
            "Debes completar todos los campos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Recargar usuarios por si hubo un registro reciente
    usuarios = cargarUsuarios();

    const usuarioEncontrado = usuarios.find((u) => {

        return (
            u.usuario === usuarioIngresado &&
            u.contrasena === contrasenaIngresada
        );

    });

    if (!usuarioEncontrado) {

        mostrarMensaje(
            "Usuario o contraseña incorrectos.",
            "error"
        );

        agitarTarjeta();

        campoContrasena.value = "";
        campoContrasena.focus();

        return;
    }

    const sesion = {
        usuario: usuarioEncontrado.usuario,
        rol: usuarioEncontrado.rol
    };

    sessionStorage.setItem(
        "canaimaSesion",
        JSON.stringify(sesion)
    );

    mostrarMensaje(
        "¡Bienvenido! Redirigiendo...",
        "exito"
    );

    botonLogin.disabled = true;
    botonLogin.textContent = "Ingresando...";

    setTimeout(() => {
        window.location.href = "../index.html";
    }, 800);

});


// ========================================
// VALIDACIÓN DE CONTRASEÑA
// ========================================

function comprobarRequisitos() {

    const usuario = nuevoUsuario.value.trim().toLowerCase();
    const contrasena = nuevaContrasena.value;

    return {

        longitud: contrasena.length >= 12,

        mayuscula: /[A-Z]/.test(contrasena),

        minuscula: /[a-z]/.test(contrasena),

        numero: /[0-9]/.test(contrasena),

        especial: /[^A-Za-z0-9]/.test(contrasena),

        usuario: usuario.length > 0 &&
            !contrasena.toLowerCase().includes(usuario)

    };

}


// ========================================
// ACTUALIZAR INDICADORES VISUALES
// ========================================

function actualizarRequisitos() {

    const requisitos = comprobarRequisitos();

    const indicadores = {

        longitud: document.getElementById("ruleLength"),

        mayuscula: document.getElementById("ruleUpper"),

        minuscula: document.getElementById("ruleLower"),

        numero: document.getElementById("ruleNumber"),

        especial: document.getElementById("ruleSpecial"),

        usuario: document.getElementById("ruleUsername")

    };

    for (const [clave, elemento] of Object.entries(indicadores)) {

        if (!elemento) continue;

        const cumplido = requisitos[clave];

        elemento.classList.toggle("valid", cumplido);
        elemento.classList.toggle("invalid", !cumplido);

        const textoOriginal = elemento.textContent
            .replace(/^✓\s*/, "")
            .replace(/^○\s*/, "");

        elemento.textContent = cumplido
            ? `✓ ${textoOriginal}`
            : `○ ${textoOriginal}`;

    }

}

nuevoUsuario.addEventListener("input", actualizarRequisitos);
nuevaContrasena.addEventListener("input", actualizarRequisitos);


// ========================================
// REGISTRAR NUEVO USUARIO
// ========================================

formularioRegistro.addEventListener("submit", (e) => {

    e.preventDefault();

    mensajeRegistro.textContent = "";
    mensajeRegistro.className = "mensaje";

    // Comprobar permisos administrativos

    if (!esAdministradorActivo()) {

        mostrarMensajeRegistro(
            "No tienes autorización para crear usuarios.",
            "error"
        );

        return;
    }

    const usuario = nuevoUsuario.value.trim().toLowerCase();

    const usuarioConfirmado = confirmarUsuario.value
        .trim()
        .toLowerCase();

    const contrasena = nuevaContrasena.value;

    const contrasenaConfirmada = confirmarContrasena.value;

    // Comprobar campos vacíos

    if (
        !usuario ||
        !usuarioConfirmado ||
        !contrasena ||
        !contrasenaConfirmada
    ) {

        mostrarMensajeRegistro(
            "Debes completar todos los campos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Validar formato del nombre de usuario

    if (!/^[a-z0-9_-]{4,30}$/.test(usuario)) {

        mostrarMensajeRegistro(
            "El usuario debe tener entre 4 y 30 caracteres. Solo se permiten letras, números, guiones y guiones bajos.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Confirmar nombre de usuario

    if (usuario !== usuarioConfirmado) {

        mostrarMensajeRegistro(
            "Los nombres de usuario no coinciden.",
            "error"
        );

        agitarTarjeta();

        confirmarUsuario.focus();

        return;
    }

    // Comprobar si el usuario ya existe

    usuarios = cargarUsuarios();

    const usuarioExiste = usuarios.some(
        (u) => u.usuario === usuario
    );

    if (usuarioExiste) {

        mostrarMensajeRegistro(
            "Ese nombre de usuario ya está registrado.",
            "error"
        );

        agitarTarjeta();

        nuevoUsuario.focus();

        return;
    }

    // Validar seguridad de contraseña

    const requisitos = comprobarRequisitos();

    const todosCumplidos = Object.values(requisitos).every(Boolean);

    if (!todosCumplidos) {

        mostrarMensajeRegistro(
            "La contraseña no cumple todos los requisitos de seguridad.",
            "error"
        );

        agitarTarjeta();

        return;
    }

    // Confirmar contraseña

    if (contrasena !== contrasenaConfirmada) {

        mostrarMensajeRegistro(
            "Las contraseñas no coinciden.",
            "error"
        );

        agitarTarjeta();

        confirmarContrasena.focus();

        return;
    }

    // Crear cuenta administrativa

    const cuentaNueva = {
        usuario: usuario,
        contrasena: contrasena,
        rol: "administrador"
    };

    try {

        const cuentasGuardadas = JSON.parse(
            localStorage.getItem(USUARIOS_KEY)
        ) || [];

        cuentasGuardadas.push(cuentaNueva);

        localStorage.setItem(
            USUARIOS_KEY,
            JSON.stringify(cuentasGuardadas)
        );

    } catch (error) {

        console.error("Error al guardar usuario:", error);

        mostrarMensajeRegistro(
            "No se pudo guardar el usuario en este navegador.",
            "error"
        );

        return;
    }

    // Registro correcto

    mostrarMensajeRegistro(
        "¡Usuario creado correctamente! Ya puedes iniciar sesión.",
        "exito"
    );

    formularioRegistro.reset();

    actualizarRequisitos();

    // Preparar el formulario de inicio de sesión

    campoUsuario.value = usuario;

    setTimeout(() => {

        mostrarFormularioLogin();

        campoUsuario.value = usuario;
        campoContrasena.focus();

    }, 1500);

});


// ========================================
// FUNCIÓN PARA MOSTRAR MENSAJES
// ========================================

function mostrarMensaje(texto, tipo) {

    mensaje.textContent = texto;
    mensaje.className = tipo ? `mensaje ${tipo}` : "mensaje";

}

function mostrarMensajeRegistro(texto, tipo) {

    mensajeRegistro.textContent = texto;

    mensajeRegistro.className = tipo
        ? `mensaje ${tipo}`
        : "mensaje";

}


// ========================================
// ANIMACIÓN DE ERROR: TEMBLOR
// ========================================

function agitarTarjeta() {

    tarjetaLogin.classList.remove("error-shake");

    void tarjetaLogin.offsetWidth;

    tarjetaLogin.classList.add("error-shake");

}
