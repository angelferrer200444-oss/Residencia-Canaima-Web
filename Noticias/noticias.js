/* ==========================================================
   RESIDENCIA CANAIMA - SISTEMA DE NOTICIAS
   Interfaz tipo lista (como Minutas) + Administración
   + Compatibilidad con menú principal
========================================================== */

const NOTICIAS_KEY = "canaimaNoticias";

// ==========================================================
// 1. NOTICIAS INICIALES
// ==========================================================

const NOTICIAS_INICIALES = [
    {
        title: "Bombas",
        sub: "20 Nov",
        fullTitle: "Mantenimiento de Bombas",
        date: "20 de Noviembre",
        fullText: "Se ejecutó la calibración y sustitución de filtros en el sistema hidroneumático principal. El suministro de agua opera con normalidad en todos los pisos."
    },
    {
        title: "Limpieza",
        sub: "18 Nov",
        fullTitle: "Jornada de Limpieza",
        date: "18 de Noviembre",
        fullText: "Agradecemos a todos los vecinos por su colaboración durante el saneamiento perimetral, poda de áreas verdes y desinfección de pasillos comunes."
    },
    {
        title: "Alícuotas",
        sub: "15 Nov",
        fullTitle: "Cierre de Alícuotas Mensuales",
        date: "15 de Noviembre",
        fullText: "Se recuerda a todos los propietarios reportar sus transferencias antes del 25 para mantener actualizada la solvencia administrativa del condominio."
    },
    {
        title: "Portón",
        sub: "10 Nov",
        fullTitle: "Mantenimiento del Portón Vehicular",
        date: "10 de Noviembre",
        fullText: "Se calibraron los motores del portón principal y se habilitó la programación de nuevos controles remotos en la administración."
    },
    {
        title: "Pintura",
        sub: "05 Nov",
        fullTitle: "Restauración de Fachada",
        date: "05 de Noviembre",
        fullText: "Inicio de las labores de impermeabilización y pintura en los accesos peatonales y barandas perimetrales."
    }
];

// ==========================================================
// 2. VARIABLES GLOBALES
// ==========================================================

// Conservamos la referencia del array para el menú principal.
let noticias = [...NOTICIAS_INICIALES];
window.CanaimaNoticias = noticias;

let noticiaActual = null;
let modoCreacion = false;
let cambiosPendientes = false;

// ==========================================================
// 3. ELEMENTOS HTML
// ==========================================================

const newsListView = document.getElementById("newsListView");
const newsDetailView = document.getElementById("newsDetailView");

const newsList = document.getElementById("newsList");
const newsEmpty = document.getElementById("newsEmpty");

const newsDetailDate = document.getElementById("newsDetailDate");
const newsDetailTitle = document.getElementById("newsDetailTitle");
const newsDetailContent = document.getElementById("newsDetailContent");
const newsListBack = document.getElementById("newsListBack");

const newsAddContainer = document.getElementById("newsAddContainer");
const addNewsBtn = document.getElementById("addNewsBtn");

const newsAdminActions = document.getElementById("newsAdminActions");
const editNewsBtn = document.getElementById("editNewsBtn");
const deleteNewsBtn = document.getElementById("deleteNewsBtn");

const newsEditor = document.getElementById("newsEditor");
const newsEditorHeading = document.getElementById("newsEditorHeading");

const editNewsTitle = document.getElementById("editNewsTitle");
const editNewsSub = document.getElementById("editNewsSub");
const editNewsFullTitle = document.getElementById("editNewsFullTitle");
const editNewsDate = document.getElementById("editNewsDate");
const editNewsText = document.getElementById("editNewsText");

const cancelNewsEdit = document.getElementById("cancelNewsEdit");

// Elementos del diálogo del menú principal (index.html)
const newsDialog = document.getElementById("newsDialog");
const newsDialogClose = document.getElementById("newsDialogClose");
const newsDialogDate = document.getElementById("newsDialogDate");
const newsDialogTitle = document.getElementById("newsDialogTitle");
const newsDialogDescription = document.getElementById("newsDialogDescription");

// ==========================================================
// 4. CONTROL DE ADMINISTRADOR
// ==========================================================

function esAdministrador() {
    try {
        const sesion = JSON.parse(
            sessionStorage.getItem("canaimaSesion")
        );

        return Boolean(
            sesion &&
            sesion.usuario &&
            sesion.rol === "administrador"
        );
    } catch (error) {
        return false;
    }
}

// ==========================================================
// 5. ALMACENAMIENTO
// ==========================================================

function cargarNoticias() {
    try {
        const guardadas = localStorage.getItem(NOTICIAS_KEY);
        let datos = NOTICIAS_INICIALES;

        if (guardadas !== null) {
            const parseadas = JSON.parse(guardadas);

            if (Array.isArray(parseadas)) {
                datos = parseadas;
            }
        }

        // Conservamos la referencia global del array.
        noticias.splice(0, noticias.length, ...datos);
        window.CanaimaNoticias = noticias;
    } catch (error) {
        console.error("Error al cargar las noticias:", error);
        noticias.splice(0, noticias.length, ...NOTICIAS_INICIALES);
        window.CanaimaNoticias = noticias;
    }
}

function guardarNoticias() {
    try {
        localStorage.setItem(NOTICIAS_KEY, JSON.stringify(noticias));
        window.CanaimaNoticias = noticias;
        return true;
    } catch (error) {
        console.error("Error al guardar las noticias:", error);
        alert("No se pudieron guardar los cambios.");
        return false;
    }
}

// ==========================================================
// 6. FORMATO DEL CONTENIDO
// ==========================================================

function escaparHTML(texto) {
    return String(texto).replace(/[&<>"']/g, caracter => {
        const entidades = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entidades[caracter];
    });
}

function renderizarTexto(texto) {
    const lineas = String(texto || "").split("\n");
    let resultado = "";
    let listaAbierta = false;

    function cerrarLista() {
        if (listaAbierta) {
            resultado += "</ul>";
            listaAbierta = false;
        }
    }

    function formatoInline(linea) {
        let html = escaparHTML(linea);

        // Negritas: **texto**
        html = html.replace(
            /\*\*(.+?)\*\*/g,
            "<strong>$1</strong>"
        );

        // Enlaces: [texto](https://...)
        html = html.replace(
            /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
            '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
        );

        return html;
    }

    lineas.forEach(linea => {
        const textoLinea = linea.trim();

        if (textoLinea.startsWith("- ")) {
            if (!listaAbierta) {
                resultado += "<ul>";
                listaAbierta = true;
            }

            resultado += `<li>${formatoInline(textoLinea.slice(2))}</li>`;
        } else {
            cerrarLista();

            if (textoLinea) {
                resultado += `<p>${formatoInline(textoLinea)}</p>`;
            }
        }
    });

    cerrarLista();

    return resultado;
}

// ==========================================================
// 7. RENDERIZAR LISTADO (TIPO MINUTAS)
// ==========================================================

function renderizarNoticias() {
    if (!newsList) return;

    newsList.innerHTML = "";

    const administrador = esAdministrador();

    if (newsAddContainer) {
        newsAddContainer.hidden = !administrador;
    }

    noticias.forEach((noticia, index) => {
        const card = document.createElement("button");
        card.className = "news-card";
        card.type = "button";

        const tituloMostrar = noticia.fullTitle || noticia.title || "";

        card.setAttribute("aria-label", `Abrir noticia: ${tituloMostrar}`);

        const cardDetails = document.createElement("div");

        const date = document.createElement("p");
        date.className = "news-card-date";
        date.textContent = noticia.date || "";

        const title = document.createElement("h2");
        title.className = "news-card-title";
        title.textContent = tituloMostrar;

        const arrow = document.createElement("span");
        arrow.className = "news-card-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "›";

        cardDetails.append(date, title);
        card.append(cardDetails, arrow);

        card.addEventListener("click", () => {
            abrirNoticia(index);
        });

        newsList.appendChild(card);
    });

    if (newsEmpty) {
        newsEmpty.hidden = noticias.length > 0;
    }
}

// ==========================================================
// 8. ABRIR NOTICIA (VISTA DETALLE EN PÁGINA)
// ==========================================================

function abrirNoticia(index) {
    if (!noticias[index] || !newsDetailView) return;

    noticiaActual = index;
    modoCreacion = false;
    cambiosPendientes = false;

    const noticia = noticias[index];

    if (newsDetailDate) {
        newsDetailDate.textContent = noticia.date || "";
    }

    if (newsDetailTitle) {
        newsDetailTitle.textContent = noticia.fullTitle || noticia.title || "";
    }

    if (newsDetailContent) {
        newsDetailContent.innerHTML = renderizarTexto(noticia.fullText);
    }

    if (newsAdminActions) {
        newsAdminActions.hidden = !esAdministrador();
    }

    if (newsEditor) {
        newsEditor.hidden = true;
    }

    if (newsListView) {
        newsListView.hidden = true;
    }

    newsDetailView.hidden = false;
}

// ==========================================================
// 9. FUNCIÓN GLOBAL PARA EL MENÚ PRINCIPAL (index.html)
// ==========================================================

window.CanaimaAbrirNoticia = function(noticia) {
    if (!newsDialog || !noticia) return false;

    if (newsDialogDate) {
        newsDialogDate.textContent = noticia.date || "";
    }

    if (newsDialogTitle) {
        newsDialogTitle.textContent = noticia.fullTitle || noticia.title || "";
    }

    if (newsDialogDescription) {
        newsDialogDescription.innerHTML = renderizarTexto(noticia.fullText);
    }

    if (!newsDialog.open) {
        newsDialog.showModal();
    }

    return true;
};

// ==========================================================
// 10. VISTA PREVIA EN TIEMPO REAL
// ==========================================================

function actualizarVistaPrevia() {
    if (!newsDetailDate || !newsDetailTitle || !newsDetailContent) {
        return;
    }

    newsDetailDate.textContent =
        editNewsDate.value.trim() || "Fecha de publicación";

    newsDetailTitle.textContent =
        editNewsFullTitle.value.trim() ||
        editNewsTitle.value.trim() ||
        "Título de la noticia";

    const contenido = editNewsText.value.trim();

    newsDetailContent.innerHTML = contenido
        ? renderizarTexto(contenido)
        : "<p>El contenido aparecerá aquí...</p>";
}

// ==========================================================
// 11. CONFIRMAR SALIDA SIN GUARDAR
// ==========================================================

function confirmarSalida() {
    if (!newsEditor || newsEditor.hidden || !cambiosPendientes) {
        return true;
    }

    return confirm(
        "Tienes cambios sin guardar.\n\n¿Estás seguro de que deseas salir y perder los cambios?"
    );
}

// ==========================================================
// 12. ABRIR EDITOR
// ==========================================================

function abrirEditor(crearNueva = false) {
    if (!esAdministrador() || !newsEditor) return;

    modoCreacion = crearNueva;
    cambiosPendientes = false;

    if (newsAdminActions) {
        newsAdminActions.hidden = crearNueva;
    }

    if (newsEditorHeading) {
        newsEditorHeading.textContent = crearNueva
            ? "Añadir noticia"
            : "Editar noticia";
    }

    if (crearNueva) {
        editNewsTitle.value = "";
        editNewsSub.value = "";
        editNewsFullTitle.value = "";
        editNewsDate.value = "";
        editNewsText.value = "";

        noticiaActual = null;

        if (newsListView) newsListView.hidden = true;
        if (newsDetailView) newsDetailView.hidden = false;
    } else {
        const noticia = noticias[noticiaActual];
        if (!noticia) return;

        editNewsTitle.value = noticia.title || "";
        editNewsSub.value = noticia.sub || "";
        editNewsFullTitle.value = noticia.fullTitle || "";
        editNewsDate.value = noticia.date || "";
        editNewsText.value = noticia.fullText || "";
    }

    actualizarVistaPrevia();

    newsEditor.hidden = false;

    newsEditor.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

// ==========================================================
// 13. VOLVER A LA LISTA / CANCELAR EDICIÓN
// ==========================================================

function volverALaLista() {
    if (!confirmarSalida()) return;

    cambiosPendientes = false;
    noticiaActual = null;
    modoCreacion = false;

    if (newsEditor) newsEditor.hidden = true;
    if (newsDetailView) newsDetailView.hidden = true;
    if (newsListView) newsListView.hidden = false;

    renderizarNoticias();
}

function cancelarEdicion() {
    if (!confirmarSalida()) return;

    cambiosPendientes = false;

    if (newsEditor) newsEditor.hidden = true;

    if (modoCreacion) {
        modoCreacion = false;
        noticiaActual = null;

        if (newsDetailView) newsDetailView.hidden = true;
        if (newsListView) newsListView.hidden = false;

        renderizarNoticias();
        return;
    }

    if (noticiaActual !== null) {
        abrirNoticia(noticiaActual);
    }
}

// ==========================================================
// 14. GUARDAR NOTICIA
// ==========================================================

function guardarNoticia(event) {
    event.preventDefault();

    if (!esAdministrador()) {
        alert("No tienes permisos para realizar esta acción.");
        return;
    }

    const nuevaNoticia = {
        title: editNewsTitle.value.trim(),
        sub: editNewsSub.value.trim(),
        fullTitle: editNewsFullTitle.value.trim(),
        date: editNewsDate.value.trim(),
        fullText: editNewsText.value.trim()
    };

    if (
        !nuevaNoticia.title ||
        !nuevaNoticia.sub ||
        !nuevaNoticia.fullTitle ||
        !nuevaNoticia.date ||
        !nuevaNoticia.fullText
    ) {
        alert("Completa todos los campos antes de guardar.");
        return;
    }

    const indiceAnterior = noticiaActual;
    let noticiaAnterior = null;

    if (!modoCreacion && noticiaActual !== null && noticias[noticiaActual]) {
        const actual = noticias[noticiaActual];
        const sinCambios =
            nuevaNoticia.title === (actual.title || "").trim() &&
            nuevaNoticia.sub === (actual.sub || "").trim() &&
            nuevaNoticia.fullTitle === (actual.fullTitle || "").trim() &&
            nuevaNoticia.date === (actual.date || "").trim() &&
            nuevaNoticia.fullText === (actual.fullText || "").trim();

        if (sinCambios) {
            alert("No has realizado ningún cambio para guardar.");
            return;
        }
    }

    if (modoCreacion) {
        noticias.unshift(nuevaNoticia);
        noticiaActual = 0;
    } else {
        if (noticiaActual === null || !noticias[noticiaActual]) {
            return;
        }

        noticiaAnterior = noticias[noticiaActual];
        noticias[noticiaActual] = nuevaNoticia;
    }

    if (!guardarNoticias()) {
        if (modoCreacion) {
            noticias.shift();
        } else {
            noticias[noticiaActual] = noticiaAnterior;
            noticiaActual = indiceAnterior;
        }
        return;
    }

    const fueCreacion = modoCreacion;
    cambiosPendientes = false;
    modoCreacion = false;
    noticiaActual = null;

    if (newsEditor) newsEditor.hidden = true;
    if (newsDetailView) newsDetailView.hidden = true;
    if (newsListView) newsListView.hidden = false;

    renderizarNoticias();

    alert(
        fueCreacion
            ? "La noticia se ha publicado correctamente."
            : "La noticia se ha actualizado correctamente."
    );
}

// ==========================================================
// 15. ELIMINAR NOTICIA
// ==========================================================

function eliminarNoticia() {
    if (!esAdministrador()) {
        alert("No tienes permisos para realizar esta acción.");
        return;
    }

    if (noticiaActual === null || !noticias[noticiaActual]) {
        return;
    }

    const noticia = noticias[noticiaActual];

    if (!confirm(`¿Estás seguro de eliminar "${noticia.fullTitle || noticia.title}"?`)) {
        return;
    }

    const copiaAnterior = [...noticias];
    noticias.splice(noticiaActual, 1);

    if (!guardarNoticias()) {
        noticias.splice(0, noticias.length, ...copiaAnterior);
        return;
    }

    noticiaActual = null;
    cambiosPendientes = false;

    if (newsEditor) newsEditor.hidden = true;
    if (newsDetailView) newsDetailView.hidden = true;
    if (newsListView) newsListView.hidden = false;

    renderizarNoticias();

    alert("La noticia ha sido eliminada.");
}

// ==========================================================
// 16. HERRAMIENTAS DE FORMATO
// ==========================================================

function insertarFormato(inicio, final = "") {
    if (!editNewsText) return;

    const textarea = editNewsText;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const seleccion = textarea.value.substring(start, end);
    const reemplazo = inicio + seleccion + final;

    textarea.setRangeText(reemplazo, start, end, "select");
    textarea.focus();

    cambiosPendientes = true;
    actualizarVistaPrevia();
}

function insertarLista() {
    if (!editNewsText) return;

    const textarea = editNewsText;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const seleccion = textarea.value.substring(start, end);
    const texto = seleccion || "Elemento de lista";

    const lista = texto
        .split("\n")
        .map(linea => linea.trim() ? `- ${linea}` : linea)
        .join("\n");

    textarea.setRangeText(lista, start, end, "select");
    textarea.focus();

    cambiosPendientes = true;
    actualizarVistaPrevia();
}

function insertarEnlace() {
    if (!editNewsText) return;

    const textarea = editNewsText;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const seleccion = textarea.value.substring(start, end);
    const texto = seleccion || "Texto del enlace";

    const url = prompt("Introduce la dirección del enlace:");
    if (!url) return;

    let urlValidada;

    try {
        urlValidada = new URL(url.trim());

        if (!["http:", "https:"].includes(urlValidada.protocol)) {
            throw new Error("Protocolo no permitido");
        }
    } catch (error) {
        alert("Introduce una dirección válida que comience con https:// o http://");
        return;
    }

    const enlace = `[${texto}](${urlValidada.href})`;

    textarea.setRangeText(enlace, start, end, "select");
    textarea.focus();

    cambiosPendientes = true;
    actualizarVistaPrevia();
}

// ==========================================================
// 17. EVENTOS
// ==========================================================

function conectarEvento(elemento, evento, funcion) {
    if (elemento) {
        elemento.addEventListener(evento, funcion);
    }
}

conectarEvento(newsListBack, "click", volverALaLista);

conectarEvento(addNewsBtn, "click", () => {
    if (!esAdministrador()) return;
    abrirEditor(true);
});

conectarEvento(editNewsBtn, "click", () => {
    if (!esAdministrador() || noticiaActual === null) return;
    abrirEditor(false);
});

conectarEvento(deleteNewsBtn, "click", eliminarNoticia);
conectarEvento(newsEditor, "submit", guardarNoticia);
conectarEvento(cancelNewsEdit, "click", cancelarEdicion);

conectarEvento(
    document.getElementById("newsBoldBtn"),
    "click",
    () => insertarFormato("**", "**")
);

conectarEvento(
    document.getElementById("newsListBtn"),
    "click",
    insertarLista
);

conectarEvento(
    document.getElementById("newsLinkBtn"),
    "click",
    insertarEnlace
);

conectarEvento(
    document.getElementById("newsSelectAllBtn"),
    "click",
    () => {
        if (!editNewsText) return;
        editNewsText.focus();
        editNewsText.select();
    }
);

conectarEvento(newsEditor, "input", () => {
    cambiosPendientes = true;
    actualizarVistaPrevia();
});

// Cierre del diálogo en index.html
conectarEvento(newsDialogClose, "click", () => {
    if (newsDialog) newsDialog.close();
});

conectarEvento(newsDialog, "click", event => {
    if (event.target === newsDialog) {
        newsDialog.close();
    }
});

// Evitar perder cambios al recargar o abandonar la página
window.addEventListener("beforeunload", event => {
    if (newsEditor && !newsEditor.hidden && cambiosPendientes) {
        event.preventDefault();
        event.returnValue = "";
    }
});

// ==========================================================
// 18. INICIALIZACIÓN
// ==========================================================

cargarNoticias();

document.addEventListener("DOMContentLoaded", () => {
    renderizarNoticias();
});
