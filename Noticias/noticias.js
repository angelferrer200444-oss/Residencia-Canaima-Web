window.CanaimaNoticias = [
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

window.CanaimaAbrirNoticia = (noticia) => {
    const newsDialog = document.getElementById("newsDialog");
    const newsDialogDate = document.getElementById("newsDialogDate");
    const newsDialogTitle = document.getElementById("newsDialogTitle");
    const newsDialogDescription = document.getElementById("newsDialogDescription");
    if (!newsDialog || !noticia) return;

    if (newsDialogDate) newsDialogDate.textContent = noticia.date;
    if (newsDialogTitle) newsDialogTitle.textContent = noticia.fullTitle;
    if (newsDialogDescription) newsDialogDescription.textContent = noticia.fullText;
    newsDialog.showModal();
};

document.addEventListener("DOMContentLoaded", () => {
    const newsDialog = document.getElementById("newsDialog");
    const newsDialogClose = document.getElementById("newsDialogClose");

    if (newsDialog && newsDialogClose) {
        newsDialogClose.addEventListener("click", () => newsDialog.close());
        newsDialog.addEventListener("click", (event) => {
            if (event.target === newsDialog) newsDialog.close();
        });
    }

    const newsList = document.getElementById("newsList");
    if (!newsList) return;

    window.CanaimaNoticias.forEach((noticia) => {
        const article = document.createElement("article");
        article.className = "news-item";

        const thumbnail = document.createElement("div");
        thumbnail.className = "news-thumbnail";
        thumbnail.setAttribute("aria-hidden", "true");

        const details = document.createElement("div");
        details.className = "news-details";

        const date = document.createElement("p");
        date.className = "news-date";
        date.textContent = noticia.date;

        const title = document.createElement("h2");
        title.textContent = noticia.fullTitle;

        const card = document.createElement("button");
        card.className = "news-card";
        card.type = "button";
        card.setAttribute("aria-label", `Leer noticia: ${noticia.fullTitle}`);
        card.addEventListener("click", () => window.CanaimaAbrirNoticia(noticia));

        details.append(date, title);
        card.append(thumbnail, details);
        article.appendChild(card);
        newsList.appendChild(article);
    });
});
