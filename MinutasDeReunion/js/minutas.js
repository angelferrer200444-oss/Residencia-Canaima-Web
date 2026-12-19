const minutasPublicadas = [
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
    const minutesList = document.getElementById("minutesList");
    const minutesEmpty = document.getElementById("minutesEmpty");
    const minutesListView = document.getElementById("minutesListView");
    const minuteDetailView = document.getElementById("minuteDetailView");
    const minuteDetailDate = document.getElementById("minuteDetailDate");
    const minuteDetailTitle = document.getElementById("minuteDetailTitle");
    const minuteDetailContent = document.getElementById("minuteDetailContent");
    const minuteTextLink = document.getElementById("minuteTextLink");
    const minuteListBack = document.getElementById("minuteListBack");

    minutesEmpty.hidden = minutasPublicadas.length > 0;

    minutasPublicadas.forEach((minuta) => {
        const card = document.createElement("button");
        card.className = "minute-card";
        card.type = "button";
        card.setAttribute("aria-label", `Abrir minuta: ${minuta.title}`);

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
            minuteDetailDate.textContent = minuta.date;
            minuteDetailTitle.textContent = minuta.title;
            minuteDetailContent.textContent = minuta.content;
            minuteTextLink.href = minuta.file;
            minutesListView.hidden = true;
            minuteDetailView.hidden = false;
        });
        minutesList.appendChild(card);
    });

    minuteListBack.addEventListener("click", () => {
        minuteDetailView.hidden = true;
        minutesListView.hidden = false;
    });
});
