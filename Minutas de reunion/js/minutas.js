const minutasAprobadas = [];

document.addEventListener("DOMContentLoaded", () => {
    const minutesList = document.getElementById("minutesList");
    const minutesEmpty = document.getElementById("minutesEmpty");
    const minutesListView = document.getElementById("minutesListView");
    const minuteDetailView = document.getElementById("minuteDetailView");
    const minuteDetailDate = document.getElementById("minuteDetailDate");
    const minuteDetailTitle = document.getElementById("minuteDetailTitle");
    const minuteDetailContent = document.getElementById("minuteDetailContent");
    const minuteListBack = document.getElementById("minuteListBack");

    minutesEmpty.hidden = minutasAprobadas.length > 0;

    minutasAprobadas.forEach((minuta) => {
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
