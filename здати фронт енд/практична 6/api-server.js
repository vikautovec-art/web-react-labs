const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3001;

const recipes = [
  { id: 1, title: "Вівсянка з ягодами", time: 10, kcal: 115 },
  { id: 2, title: "Крем-суп із гарбуза", time: 35, kcal: 82 },
  { id: 3, title: "Запечена курка з травами", time: 50, kcal: 165 },
  { id: 4, title: "Шоколадне брауні", time: 40, kcal: 390 }
];

const extraComments = [
  "Ірина: Спробувала зробити це брауні — вийшло дуже щільне й насичене.",
  "Максим: Гарбузовий суп із дрібкою мускатного горіха — топ.",
  "Аліна: Швидкий рецепт на будній вечір, дякую!"
];

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  // Ендпоїнт 1: повертає форматовані дані у форматі JSON
  if (pathname === "/api/recipes") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ items: recipes, total: recipes.length }));
    return;
  }

  // Ендпоїнт 2: повертає готовий фрагмент HTML-розмітки з порцією коментарів
  if (pathname === "/api/comments-html") {
    const offset = Math.max(0, Number(urlObj.searchParams.get("offset") || 0));
    const chunk = extraComments.slice(offset, offset + 2);
    const htmlFragment = chunk.length
      ? `<ul>${chunk.map((item) => `<li>${item}</li>`).join("")}</ul>`
      : "<p>Більше нових коментарів немає.</p>";

    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(htmlFragment);
    return;
  }

  // Ендпоїнт 3: повертає простий текстовий рядок зі станом сервісу
  if (pathname === "/api/status-text") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`API «Книга рецептів» працює коректно. Доступно рецептів: ${recipes.length}.`);
    return;
  }

  // Віддаємо клієнтську React-сторінку, якщо відкрили напряму через сервер
  if (pathname === "/" || pathname === "/index.html") {
    const htmlPath = path.join(__dirname, "index.html");
    if (fs.existsSync(htmlPath)) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      fs.createReadStream(htmlPath).pipe(res);
      return;
    }
  }

  res.writeHead(404, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify({ error: "Ендпоїнт не знайдено" }));
});

server.listen(PORT, () => {
  console.log(`REST API сервер запущено: http://localhost:${PORT}`);
});