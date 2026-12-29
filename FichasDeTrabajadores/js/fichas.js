const WORKER_KEY = "canaimaFichaMantenimiento";

const campos = [
    "nombre",
    "apellido",
    "foto",
    "cedula",
    "inicio",
    "vacaciones"
];

const valoresIniciales = {
    nombre: "",
    apellido: "",
    foto: "",
    cedula: "",
    inicio: "",
    vacaciones: ""
};

let fichaTrabajador = cargarFicha();
let cambiosSinGuardar = false;

const workerTableBody = document.getElementById("workerTableBody");
const workerAdminControls = document.getElementById("workerAdminControls");

const saveWorkerBtn = document.getElementById("saveWorkerBtn");
const cancelWorkerBtn = document.getElementById("cancelWorkerBtn");
const workerSaveMessage = document.getElementById("workerSaveMessage");

/* ========================================
   COMPROBAR ADMINISTRADOR
======================================== */

function esAdministrador() {
    try {
        const sesion = JSON.parse(
            sessionStorage.getItem("canaimaSesion")
        );

        return sesion?.rol === "administrador";

    } catch {
        return false;
    }
}

/* ========================================
   CARGAR FICHA
======================================== */

function cargarFicha() {
    try {
        const guardada = JSON.parse(
            localStorage.getItem(WORKER_KEY)
        );

        return {
            ...valoresIniciales,
            ...(guardada || {})
        };

    } catch {
        return { ...valoresIniciales };
    }
}

/* ========================================
   GUARDAR FICHA
======================================== */

function guardarFicha() {

    localStorage.setItem(
        WORKER_KEY,
        JSON.stringify(fichaTrabajador)
    );

    cambiosSinGuardar = false;
}

/* ========================================
   RENDERIZAR FICHA
======================================== */

function renderizarFicha() {

    const administrador = esAdministrador();

    cambiosSinGuardar = false;

    campos.forEach(campo => {

        const celda = document.querySelector(
            `[data-field="${campo}"]`
        );

        if (!celda) return;

        if (administrador) {
            const input = document.createElement("input");

            input.type = "text";
            input.className = "worker-edit-input";
            input.dataset.editField = campo;
            input.value = fichaTrabajador[campo] || "";
            input.placeholder = "Escribir información...";

            input.addEventListener("input", () => {

                cambiosSinGuardar = campos.some(c => {

                    const campoActual = document.querySelector(
                        `[data-edit-field="${c}"]`
                    );

                    return campoActual &&
                        campoActual.value.trim() !== (fichaTrabajador[c] || "");
                });

                cancelWorkerBtn.hidden = !cambiosSinGuardar;
                workerSaveMessage.classList.remove("is-neutral");
                workerSaveMessage.textContent = "";
            });

            celda.textContent = "";
            celda.appendChild(input);
        } else {
            celda.textContent = fichaTrabajador[campo] || "—";
        }
    });

    cancelWorkerBtn.hidden = true;
}

/* ========================================
   GUARDAR EDICIÓN
======================================== */

function guardarEdicion() {

    if (!esAdministrador()) return;

    if (!cambiosSinGuardar) {
        workerSaveMessage.classList.add("is-neutral");
        workerSaveMessage.textContent = "No hay cambios para guardar.";
        return;
    }

    campos.forEach(campo => {

        const input = document.querySelector(
            `[data-edit-field="${campo}"]`
        );

        if (input) {
            fichaTrabajador[campo] = input.value.trim();
        }
    });

    guardarFicha();

    renderizarFicha();

    workerSaveMessage.classList.remove("is-neutral");
    workerSaveMessage.textContent =
        "Información guardada correctamente.";
}

/* ========================================
   CANCELAR EDICIÓN
======================================== */

function cancelarEdicion() {

    if (!esAdministrador()) return;

    if (cambiosSinGuardar) {

        const confirmar = confirm(
            "Tienes cambios sin guardar. ¿Estás seguro de que deseas descartarlos?"
        );

        if (!confirmar) {
            return;
        }
    }

    cambiosSinGuardar = false;

    // Recuperar los datos guardados
    fichaTrabajador = cargarFicha();

    renderizarFicha();

    workerSaveMessage.classList.remove("is-neutral");
    workerSaveMessage.textContent = "";
}

/* ========================================
   ADVERTENCIA AL SALIR
======================================== */

window.addEventListener("beforeunload", (event) => {

    if (!cambiosSinGuardar || !esAdministrador()) {
        return;
    }

    event.preventDefault();
    event.returnValue = "";
});

/* ========================================
   EVENTOS DE LOS BOTONES
======================================== */

saveWorkerBtn.addEventListener("click", guardarEdicion);

cancelWorkerBtn.addEventListener("click", cancelarEdicion);

/* ========================================
   INICIALIZACIÓN
======================================== */

renderizarFicha();

if (esAdministrador()) {
    workerAdminControls.hidden = false;
}

