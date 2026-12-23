/** Plan du monde, partagé par le four (Node) et par la page. */
export const PAS = 44, ACCENTS = ['#ff7a59', '#2f7bff', '#8f6bff', '#12b9ac', '#ff5fa8', '#ff9d0a', '#5b63d6', '#ff7a59', '#2f7bff', '#12b9ac'];
export const centre = (i) => [15 * Math.sin(i * 1.35), -PAS * i];
export const rayonPour = (n) => (n > 8 ? 5.0 : n > 5 ? 4.1 : 3.4);
