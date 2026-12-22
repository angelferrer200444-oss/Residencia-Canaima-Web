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
let modoEdicion = false;

const workerTableBody = document.getElementById("workerTableBody");
const workerAdminControls = document.getElementById("workerAdminControls");

const editWorkerBtn = document.getElementById("editWorkerBtn");
const saveWorkerBtn = document.getElementById("saveWorkerBtn");
const cancelWorkerBtn = document.getElementById("cancelWorkerBtn");
const workerSaveMessage = document.getElementById("workerSaveMessage");

function esAdministrador() {
    try {
        const sesion = JSON.parse(sessionStorage.getItem("canaimaSesion"));
        return sesion?.rol === "administrador";
    } catch {
        return false;
    }
}

function cargarFicha() {
    try {
        const guardada = JSON.parse(localStorage.getItem(WORKER_KEY));

        return {
            ...valoresIniciales,
            ...(guardada || {})
        };
    } catch {
        return { ...valoresIniciales };
    }
}

function guardarFicha() {
    localStorage.setItem(WORKER_KEY, JSON.stringify(fichaTrabajador));
}

function renderizarFicha() {
    campos.forEach(campo => {
        const celda = document.querySelector(`[data-field="${campo}"]`);

        if (!celda) return;

        celda.textContent = fichaTrabajador[campo] || "—";
    });
}

function activarEdicion() {
    if (!esAdministrador()) return;

    modoEdicion = true;

    campos.forEach(campo => {
        const celda = document.querySelector(`[data-field="${campo}"]`);

        const input = document.createElement("input");
        input.type = "text";
        input.className = "worker-edit-input";
        input.dataset.editField = campo;
        input.value = fichaTrabajador[campo] || "";
        input.placeholder = "Escribir información...";

        celda.textContent = "";
        celda.appendChild(input);
    });

    editWorkerBtn.hidden = true;
    saveWorkerBtn.hidden = false;
    cancelWorkerBtn.hidden = false;

    workerSaveMessage.textContent = "";
}

function guardarEdicion() {
    if (!esAdministrador() || !modoEdicion) return;

    campos.forEach(campo => {
        const input = document.querySelector(`[data-edit-field="${campo}"]`);

        fichaTrabajador[campo] = input.value.trim();
    });

    guardarFicha();

    modoEdicion = false;
    renderizarFicha();

    editWorkerBtn.hidden = false;
    saveWorkerBtn.hidden = true;
    cancelWorkerBtn.hidden = true;

    workerSaveMessage.textContent = "Información guardada correctamente.";
}

function cancelarEdicion() {
    modoEdicion = false;

    renderizarFicha();

    editWorkerBtn.hidden = false;
    saveWorkerBtn.hidden = true;
    cancelWorkerBtn.hidden = true;

    workerSaveMessage.textContent = "";
}

editWorkerBtn.addEventListener("click", activarEdicion);
saveWorkerBtn.addEventListener("click", guardarEdicion);
cancelWorkerBtn.addEventListener("click", cancelarEdicion);

// Inicialización
renderizarFicha();

if (esAdministrador()) {
    workerAdminControls.hidden = false;
}
