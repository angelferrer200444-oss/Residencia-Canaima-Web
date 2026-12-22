const MINUTAS_KEY = "canaimaMinutas";

const minutasIniciales = [
    {
        title: "Reunión ordinaria de condominio",
        date: "15 de octubre de 2026",
        file: "Minuta 1.txt",
        content: `MINUTA 01: REUNIÓN ORDINARIA DE CONDOMINIO
Fecha: 15 de octubre de 2026
Hora: 6:00 p. m.
Lugar: Sala de reuniones.
Asistentes: Administración, junta de condominio y propietarios.

ORDEN DEL DÍA
1. Revisión preventiva del sistema de bombas de agua.
2. Organización de la limpieza de las áreas comunes.

ACUERDOS
1. Solicitar tres presupuestos para el mantenimiento preventivo de las bombas antes del 22 de octubre.
2. Publicar un calendario de limpieza de áreas comunes para el siguiente mes.
3. Revisar el avance de estas tareas en la próxima reunión.

RESPONSABLES
Administración y comité de mantenimiento.`
    },
    {
        title: "Reunión extraordinaria",
        date: "12 de noviembre de 2026",
        file: "Minuta 2.txt",
        content: `MINUTA 02: REUNIÓN EXTRAORDINARIA
Fecha: 12 de noviembre de 2026
Hora: 7:00 p. m.
Lugar: Sala de reuniones.
Asistentes: Administración, junta de condominio y propietarios.

ORDEN DEL DÍA
1. Evaluación del portón vehicular y sus controles de acceso.
2. Revisión de propuestas para mejorar la seguridad de las áreas comunes.

ACUERDOS
1. Solicitar una inspección técnica del portón y sus motores.
2. Preparar un registro de controles remotos asignados, sin publicar datos personales.
3. Presentar los resultados y presupuestos en una próxima reunión antes de autorizar gastos.

RESPONSABLES
Administración y comité de seguridad.`
    }
];

document.addEventListener("DOMContentLoaded", () => {

    // ==========================================
    // ELEMENTOS HTML
    // ==========================================

    const minutesList = document.getElementById("minutesList");
    const minutesEmpty = document.getElementById("minutesEmpty");

    const minutesListView = document.getElementById("minutesListView");
    const minuteDetailView = document.getElementById("minuteDetailView");

    const minuteDetailDate = document.getElementById("minuteDetailDate");
    const minuteDetailTitle = document.getElementById("minuteDetailTitle");
    const minuteDetailContent = document.getElementById("minuteDetailContent");
    const minuteTextLink = document.getElementById("minuteTextLink");

    const minuteListBack = document.getElementById("minuteListBack");

    const minuteAdminActions = document.getElementById("minuteAdminActions");
    const editMinuteBtn = document.getElementById("editMinuteBtn");
    const deleteMinuteBtn = document.getElementById("deleteMinuteBtn");

    const minuteAddContainer = document.getElementById("minuteAddContainer");
    const addMinuteBtn = document.getElementById("addMinuteBtn");

    const minuteEditor = document.getElementById("minuteEditor");
    const editMinuteTitle = document.getElementById("editMinuteTitle");
    const editMinuteDate = document.getElementById("editMinuteDate");
    const editMinuteContent = document.getElementById("editMinuteContent");

    const cancelMinuteEdit = document.getElementById("cancelMinuteEdit");

    // BOTONES DE FORMATO
    const minuteBoldBtn = document.getElementById("minuteBoldBtn");
    const minuteListBtn = document.getElementById("minuteListBtn");
    const minuteLinkBtn = document.getElementById("minuteLinkBtn");
    const minuteSelectAllBtn = document.getElementById("minuteSelectAllBtn");


    // ==========================================
    // ESTADO
    // ==========================================

    let minutaActual = null;
    let creandoMinuta = false;
    let datosOriginales = null;


    // ==========================================
    // COMPROBAR ADMINISTRADOR
    // ==========================================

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
    // ==========================================
    // CARGAR MINUTAS
    // ==========================================

    function cargarMinutas() {

        const guardadas = localStorage.getItem(MINUTAS_KEY);

        if (guardadas === null) {

            localStorage.setItem(
                MINUTAS_KEY,
                JSON.stringify(minutasIniciales)
            );

            return [...minutasIniciales];

        }

        try {

            const datos = JSON.parse(guardadas);

            return Array.isArray(datos)
                ? datos
                : [...minutasIniciales];

        } catch {

            return [...minutasIniciales];

        }

    }

    let minutasPublicadas = cargarMinutas();


    // ==========================================
    // GUARDAR MINUTAS
    // ==========================================

    function guardarMinutas() {

        localStorage.setItem(
            MINUTAS_KEY,
            JSON.stringify(minutasPublicadas)
        );

    }


    // ==========================================
    // VISTA PREVIA EN TIEMPO REAL
    // ==========================================

    function actualizarVistaPrevia() {

        minuteDetailTitle.textContent =
            editMinuteTitle.value.trim() || "Título de la minuta";

        minuteDetailDate.textContent =
            editMinuteDate.value.trim() || "Fecha de la minuta";

        const contenido = editMinuteContent.value;

        if (!contenido.trim()) {

            minuteDetailContent.textContent =
                "El contenido aparecerá aquí...";

            return;

        }

        // Escapar HTML para evitar interpretar etiquetas introducidas
        // directamente por el usuario.
        const escaparHTML = texto => texto.replace(/[&<>"']/g, caracter => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[caracter]);

        let html = escaparHTML(contenido);

        // NEGRITAS
        html = html.replace(
            /\*\*(.*?)\*\*/g,
            "<strong>$1</strong>"
        );

        // ENLACES
        html = html.replace(
            /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
        );

        // LISTAS
        html = html.replace(
            /(^|\n)- (.+)/g,
            "$1<li>$2</li>"
        );

        // AGRUPAR ELEMENTOS DE LISTA
        html = html.replace(
            /(<li>.*?<\/li>(?:\n<li>.*?<\/li>)*)/gs,
            "<ul>$1</ul>"
        );

        // SALTOS DE LÍNEA
        html = html.replace(/\n/g, "<br>");

        minuteDetailContent.innerHTML = html;

    }

    editMinuteTitle.addEventListener(
        "input",
        actualizarVistaPrevia
    );

    editMinuteDate.addEventListener(
        "input",
        actualizarVistaPrevia
    );

    editMinuteContent.addEventListener(
        "input",
        actualizarVistaPrevia
    );


    // ==========================================
    // HERRAMIENTAS DE FORMATO
    // ==========================================

    // APLICAR FORMATO AL TEXTO SELECCIONADO
    function aplicarFormato(antes, despues) {

        const inicio = editMinuteContent.selectionStart;
        const final = editMinuteContent.selectionEnd;

        const texto = editMinuteContent.value;
        const seleccionado = texto.substring(inicio, final);

        const nuevoTexto = antes + seleccionado + despues;

        editMinuteContent.setRangeText(
            nuevoTexto,
            inicio,
            final,
            "select"
        );

        editMinuteContent.focus();

        actualizarVistaPrevia();

    }


    // NEGRITA
    minuteBoldBtn.addEventListener("click", () => {

        aplicarFormato("**", "**");

    });


    // CREAR LISTA
    minuteListBtn.addEventListener("click", () => {

        const inicio = editMinuteContent.selectionStart;
        const final = editMinuteContent.selectionEnd;
        const texto = editMinuteContent.value;
        const seleccionado = texto.substring(inicio, final);

        const contenido = seleccionado || "Elemento de lista";

        const lista = contenido
            .split("\n")
            .map(linea => linea.trim() ? "- " + linea : linea)
            .join("\n");

        editMinuteContent.setRangeText(
            lista,
            inicio,
            final,
            "select"
        );

        editMinuteContent.focus();

        actualizarVistaPrevia();

    });


    // INSERTAR ENLACE
    minuteLinkBtn.addEventListener("click", () => {

        const inicio = editMinuteContent.selectionStart;
        const final = editMinuteContent.selectionEnd;

        const texto = editMinuteContent.value;
        const seleccionado = texto.substring(inicio, final);

        const url = prompt(
            "Introduce la dirección del enlace:"
        );

        if (!url) return;

        try {

            const direccion = new URL(url);

            if (!["http:", "https:"].includes(direccion.protocol)) {

                alert("Solo se permiten enlaces HTTP o HTTPS.");
                return;

            }

            const textoEnlace = seleccionado || "Texto del enlace";

            const enlace = `[${textoEnlace}](${direccion.href})`;

            editMinuteContent.setRangeText(
                enlace,
                inicio,
                final,
                "select"
            );

            editMinuteContent.focus();

            actualizarVistaPrevia();

        } catch {

            alert("Introduce una dirección web válida.");

        }

    });


    // SELECCIONAR TODO
    minuteSelectAllBtn.addEventListener("click", () => {

        editMinuteContent.focus();

        editMinuteContent.select();

    });


    // ==========================================
    // DETECTAR CAMBIOS SIN GUARDAR
    // ==========================================

    function hayCambiosSinGuardar() {

        if (!minuteEditor || minuteEditor.hidden) {
            return false;
        }

        const titulo = editMinuteTitle.value.trim();
        const fecha = editMinuteDate.value.trim();
        const contenido = editMinuteContent.value.trim();

        // SI ESTAMOS CREANDO UNA MINUTA
        if (creandoMinuta) {

            return (
                titulo !== "" ||
                fecha !== "" ||
                contenido !== ""
            );

        }

        // SI ESTAMOS EDITANDO UNA MINUTA EXISTENTE
        if (!datosOriginales) return false;

        return (
            titulo !== datosOriginales.title ||
            fecha !== datosOriginales.date ||
            contenido !== datosOriginales.content
        );

    }


    // ==========================================
    // CONFIRMAR SALIDA
    // ==========================================

    function confirmarSalida() {

        if (!hayCambiosSinGuardar()) {
            return true;
        }

        return confirm(
            "Tienes cambios sin guardar.\n\n¿Estás seguro de que deseas salir y perder los cambios?"
        );

    }


    // ==========================================
    // MOSTRAR LISTA DE MINUTAS
    // ==========================================

    function renderizarMinutas() {

        minuteAddContainer.hidden = !esAdministrador();

        minutesList.innerHTML = "";

        minutesEmpty.hidden = minutasPublicadas.length > 0;

        [...minutasPublicadas].reverse().forEach((minuta) => {

            const card = document.createElement("button");

            card.className = "minute-card";
            card.type = "button";

            card.setAttribute(
                "aria-label",
                `Abrir minuta: ${minuta.title}`
            );

            const cardDetails = document.createElement("div");

            const date = document.createElement("p");
            date.className = "minute-card-date";
            date.textContent = minuta.date;
            const title = document.createElement("h2");
            title.className = "minute-card-title";
            title.textContent = minuta.title;

            const arrow = document.createElement("span");
            arrow.className = "minute-card-arrow";
            arrow.setAttribute("aria-hidden", "true");
            arrow.textContent = "›";

            cardDetails.append(date, title);
            card.append(cardDetails, arrow);

            card.addEventListener("click", () => {

                abrirMinuta(minutasPublicadas.indexOf(minuta));

            });

            minutesList.appendChild(card);

        });

    }


    // ==========================================
    // ABRIR MINUTA
    // ==========================================

    function abrirMinuta(index) {

        minutaActual = index;
        creandoMinuta = false;
        datosOriginales = null;

        const minuta = minutasPublicadas[index];

        if (!minuta) return;

        minuteDetailDate.textContent = minuta.date;
        minuteDetailTitle.textContent = minuta.title;

        // Mostrar el contenido interpretando su formato
        editMinuteTitle.value = minuta.title;
        editMinuteDate.value = minuta.date;
        editMinuteContent.value = minuta.content;

        actualizarVistaPrevia();

        minuteTextLink.href = minuta.file || "#";
        minuteTextLink.hidden = !minuta.file;

        minuteAdminActions.hidden = !esAdministrador();

        minuteEditor.hidden = true;

        minutesListView.hidden = true;
        minuteDetailView.hidden = false;

    }


    // ==========================================
    // VOLVER A LA LISTA
    // ==========================================

    minuteListBack.addEventListener("click", () => {

        if (!confirmarSalida()) return;

        minuteDetailView.hidden = true;
        minutesListView.hidden = false;

        minuteEditor.hidden = true;

        minutaActual = null;
        creandoMinuta = false;
        datosOriginales = null;

        renderizarMinutas();

    });


    // ==========================================
    // EDITAR MINUTA
    // ==========================================

    editMinuteBtn.addEventListener("click", () => {

        if (!esAdministrador() || minutaActual === null) return;

        const minuta = minutasPublicadas[minutaActual];

        if (!minuta) return;

        creandoMinuta = false;

        // COPIA DE LOS DATOS ORIGINALES
        datosOriginales = {
            title: minuta.title,
            date: minuta.date,
            content: minuta.content
        };

        editMinuteTitle.value = minuta.title;
        editMinuteDate.value = minuta.date;
        editMinuteContent.value = minuta.content;

        actualizarVistaPrevia();

        minuteEditor.hidden = false;

        minuteEditor.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });


    // ==========================================
    // AÑADIR MINUTA
    // ==========================================

    addMinuteBtn.addEventListener("click", () => {

        if (!esAdministrador()) return;

        creandoMinuta = true;
        minutaActual = null;
        datosOriginales = null;

        editMinuteTitle.value = "";
        editMinuteDate.value = "";
        editMinuteContent.value = "";

        minuteDetailView.hidden = false;
        minutesListView.hidden = true;

        minuteDetailDate.textContent = "";
        minuteDetailTitle.textContent = "Nueva minuta";
        minuteDetailContent.textContent = "";

        minuteTextLink.hidden = true;
        minuteAdminActions.hidden = true;

        actualizarVistaPrevia();

        minuteEditor.hidden = false;

        minuteEditor.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });


    // ==========================================
    // GUARDAR O CREAR MINUTA
    // ==========================================

    minuteEditor.addEventListener("submit", (event) => {

        event.preventDefault();

        if (!esAdministrador()) return;
        if (!creandoMinuta && minutaActual === null) return;

        if (!creandoMinuta && !minutasPublicadas[minutaActual]) return;

        const nuevoTitulo = editMinuteTitle.value.trim();
        const nuevaFecha = editMinuteDate.value.trim();
        const nuevoContenido = editMinuteContent.value.trim();

        if (!nuevoTitulo || !nuevaFecha || !nuevoContenido) {

            alert("Debes completar todos los campos.");
            return;

        }

        if (creandoMinuta) {

            minutasPublicadas.push({

                title: nuevoTitulo,
                date: nuevaFecha,
                content: nuevoContenido,
                file: ""

            });

            creandoMinuta = false;

        } else {

            const minuta = minutasPublicadas[minutaActual];

            minuta.title = nuevoTitulo;
            minuta.date = nuevaFecha;
            minuta.content = nuevoContenido;

        }

        guardarMinutas();

        datosOriginales = null;
        minutaActual = null;

        minuteEditor.hidden = true;

        minuteDetailView.hidden = true;
        minutesListView.hidden = false;

        renderizarMinutas();

        alert("La minuta se ha guardado correctamente.");

    });


    // ==========================================
    // CANCELAR EDICIÓN
    // ==========================================

    cancelMinuteEdit.addEventListener("click", () => {

        if (!confirmarSalida()) return;

        minuteEditor.hidden = true;

        datosOriginales = null;

        if (creandoMinuta) {

            creandoMinuta = false;
            minutaActual = null;

            minuteDetailView.hidden = true;
            minutesListView.hidden = false;

        } else if (minutaActual !== null) {

            abrirMinuta(minutaActual);

        }

    });


    // ==========================================
    // ELIMINAR MINUTA
    // ==========================================

    deleteMinuteBtn.addEventListener("click", () => {

        if (!esAdministrador() || minutaActual === null) return;

        const minuta = minutasPublicadas[minutaActual];

        if (!minuta) return;

        const confirmar = confirm(
            `¿Estás seguro de que deseas eliminar "${minuta.title}"?`
        );

        if (!confirmar) return;

        minutasPublicadas.splice(minutaActual, 1);

        guardarMinutas();

        minutaActual = null;
        datosOriginales = null;

        minuteDetailView.hidden = true;
        minutesListView.hidden = false;

        renderizarMinutas();

        alert("La minuta se ha eliminado correctamente.");

    });


    // ==========================================
    // PROTEGER CONTRA CIERRE O RECARGA
    // ==========================================

    window.addEventListener("beforeunload", (event) => {

        if (hayCambiosSinGuardar()) {

            event.preventDefault();
            event.returnValue = "";

        }

    });


    // ==========================================
    // INICIO
    // ==========================================

    renderizarMinutas();

});