const http = require("http");
const fs = require("fs");
const path = require("path");
const querystring = require("querystring");

const PORT = 3000;
const COMMENTS_FILE = path.join(__dirname, "comments.txt");
const USERS_FILE = path.join(__dirname, "users.json");

function ensureUsersFile() {
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(
      USERS_FILE,
      JSON.stringify([{ username: "chef_demo", password: "password123" }], null, 2),
      "utf8"
    );
  }
}

function readUsers() {
  ensureUsersFile();
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), "utf8");
}

function readComments() {
  if (!fs.existsSync(COMMENTS_FILE)) {
    fs.writeFileSync(COMMENTS_FILE, "", "utf8");
  }
  const raw = fs.readFileSync(COMMENTS_FILE, "utf8");
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function appendComment(author, text) {
  const cleanAuthor = (author || "Гість").replace(/[\r\n]+/g, " ").trim();
  const cleanText = (text || "").replace(/[\r\n]+/g, " ").trim();
  if (!cleanText) return;
  const entry = `${cleanAuthor}: ${cleanText}\n`;
  fs.appendFileSync(COMMENTS_FILE, entry, "utf8");
}

function parseCookies(cookieHeader = "") {
  const result = {};
  cookieHeader.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  });
  return result;
}

function renderPage({ activeUser, theme, notice, pageNum, filterText }) {
  const isDark = theme === "dark";
  const allComments = readComments();
  const filtered = filterText
    ? allComments.filter((c) => c.toLowerCase().includes(filterText.toLowerCase()))
    : allComments;

  const perPage = 3;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentPage = Math.min(Math.max(1, Number(pageNum) || 1), totalPages);
  const startIdx = (currentPage - 1) * perPage;
  const visibleComments = filtered.slice(startIdx, startIdx + perPage);

  const bg = isDark ? "#1c1917" : "#fdf8f2";
  const cardBg = isDark ? "#292524" : "#ffffff";
  const text = isDark ? "#f5f5f4" : "#2b2118";
  const border = isDark ? "#44403c" : "#ead7c3";
  const accent = isDark ? "#fb923c" : "#c2410c";

  const commentItems = visibleComments.length
    ? visibleComments.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "<li>Коментарів ще немає.</li>";

  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ЛР 5 — Серверна частина «Книги рецептів»</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 780px;
      margin: 28px auto;
      padding: 0 16px;
      background-color: ${bg};
      color: ${text};
      line-height: 1.5;
    }
    .card {
      background: ${cardBg};
      border: 1px solid ${border};
      border-radius: 10px;
      padding: 20px;
      margin-bottom: 18px;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }
    label {
      display: block;
      margin-bottom: 5px;
      font-weight: bold;
      font-size: 14px;
    }
    input[type="text"], input[type="password"] {
      width: 100%;
      box-sizing: border-box;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid ${border};
      background: ${isDark ? "#1c1917" : "#fff"};
      color: ${text};
      margin-bottom: 10px;
    }
    button, a.btn {
      display: inline-block;
      padding: 8px 14px;
      border-radius: 6px;
      background: ${accent};
      color: #fff;
      border: none;
      text-decoration: none;
      font-size: 14px;
      cursor: pointer;
      margin-right: 6px;
    }
    .notice {
      padding: 10px 14px;
      border-radius: 6px;
      background: ${isDark ? "#3f2e21" : "#ffedd5"};
      border: 1px solid ${accent};
      margin-bottom: 16px;
    }
    .pager {
      margin-top: 12px;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>«Книга рецептів» — Серверна взаємодія (ЛР 5)</h1>
    <p>
      <strong>Статус користувача:</strong> ${
        activeUser ? `Увійшли як <strong>${escapeHtml(activeUser)}</strong>` : "Гість (не авторизовано)"
      }
      | <strong>Тема:</strong> ${isDark ? "Темна (нічний режим / cookie)" : "Світла (денний режим / cookie)"}
    </p>
    <div>
      <a class="btn" href="/?theme=light&page=${currentPage}">Світла тема (GET)</a>
      <a class="btn" href="/?theme=dark&page=${currentPage}">Темна тема (GET)</a>
      ${activeUser ? '<a class="btn" href="/logout">Вийти</a>' : ""}
    </div>
  </div>

  ${notice ? `<div class="notice">${escapeHtml(notice)}</div>` : ""}

  <div class="grid-2">
    <div class="card">
      <h2>Вхід у профіль (POST)</h2>
      <form method="POST" action="/login">
        <label for="login-user">Логін</label>
        <input id="login-user" type="text" name="username" placeholder="chef_demo" required>
        <label for="login-pass">Пароль</label>
        <input id="login-pass" type="password" name="password" placeholder="password123" required>
        <button type="submit">Увійти</button>
      </form>
      <p><small>Тестовий акаунт: <strong>chef_demo</strong> / <strong>password123</strong></small></p>
    </div>

    <div class="card">
      <h2>Реєстрація нового кулінара (POST)</h2>
      <form method="POST" action="/register">
        <label for="reg-user">Новий логін</label>
        <input id="reg-user" type="text" name="username" required>
        <label for="reg-pass">Новий пароль</label>
        <input id="reg-pass" type="password" name="password" required>
        <button type="submit">Зареєструватися</button>
      </form>
    </div>
  </div>

  <div class="card">
    <h2>Коментарі з файлу comments.txt (порціями через GET)</h2>
    <form method="GET" action="/">
      <label for="q-filter">Фільтр по коментарях (GET-параметр)</label>
      <input id="q-filter" type="text" name="q" value="${escapeHtml(filterText || "")}" placeholder="Наприклад, смачно">
      <button type="submit">Фільтрувати</button>
    </form>

    <ul>${commentItems}</ul>

    <div class="pager">
      Сторінка ${currentPage} з ${totalPages}:
      ${Array.from({ length: totalPages }, (_, i) => i + 1)
        .map(
          (p) =>
            `<a class="btn" href="/?page=${p}&theme=${encodeURIComponent(theme)}&q=${encodeURIComponent(
              filterText || ""
            )}">${p}</a>`
        )
        .join(" ")}
    </div>
  </div>

  <div class="card">
    <h2>Додати коментар у файл на сервері (POST)</h2>
    <form method="POST" action="/comment">
      <label for="c-author">Ім'я автора</label>
      <input id="c-author" type="text" name="author" value="${escapeHtml(activeUser || "Гість")}">
      <label for="c-text">Текст коментаря</label>
      <input id="c-text" type="text" name="text" placeholder="Ваш відгук про рецепт..." required>
      <button type="submit">Зберегти коментар</button>
    </form>
  </div>
</body>
</html>`;
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function collectBody(req, callback) {
  let body = "";
  req.on("data", (chunk) => {
    body += chunk.toString();
    if (body.length > 1e6) req.destroy();
  });
  req.on("end", () => {
    callback(querystring.parse(body));
  });
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;
  const cookies = parseCookies(req.headers.cookie || "");

  let theme = cookies.theme;
  if (urlObj.searchParams.get("theme") === "dark" || urlObj.searchParams.get("theme") === "light") {
    theme = urlObj.searchParams.get("theme");
    res.setHeader("Set-Cookie", `theme=${theme}; Path=/; Max-Age=86400`);
  }
  if (!theme) {
    const hour = new Date().getHours();
    theme = hour >= 20 || hour < 7 ? "dark" : "light";
  }

  const activeUser = cookies.user || "";
  const pageNum = urlObj.searchParams.get("page") || "1";
  const filterText = urlObj.searchParams.get("q") || "";

  if (req.method === "POST" && pathname === "/login") {
    collectBody(req, (data) => {
      const users = readUsers();
      const found = users.find((u) => u.username === data.username && u.password === data.password);
      if (found) {
        res.writeHead(302, {
          "Set-Cookie": `user=${encodeURIComponent(found.username)}; Path=/; Max-Age=86400`,
          Location: "/?msg=login_ok"
        });
        res.end();
      } else {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          renderPage({
            activeUser,
            theme,
            notice: "Невірний логін або пароль.",
            pageNum,
            filterText
          })
        );
      }
    });
    return;
  }

  if (req.method === "POST" && pathname === "/register") {
    collectBody(req, (data) => {
      const username = (data.username || "").trim();
      const password = data.password || "";
      if (!username || password.length < 4) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          renderPage({
            activeUser,
            theme,
            notice: "Логін обов'язковий, а пароль має бути не коротшим за 4 символи.",
            pageNum,
            filterText
          })
        );
        return;
      }
      const users = readUsers();
      if (users.some((u) => u.username === username)) {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          renderPage({
            activeUser,
            theme,
            notice: "Користувач із таким логіном уже існує.",
            pageNum,
            filterText
          })
        );
        return;
      }
      users.push({ username, password });
      writeUsers(users);
      res.writeHead(302, {
        "Set-Cookie": `user=${encodeURIComponent(username)}; Path=/; Max-Age=86400`,
        Location: "/?msg=reg_ok"
      });
      res.end();
    });
    return;
  }

  if (pathname === "/logout") {
    res.writeHead(302, {
      "Set-Cookie": "user=; Path=/; Max-Age=0",
      Location: "/?msg=logout"
    });
    res.end();
    return;
  }

  if (req.method === "POST" && pathname === "/comment") {
    collectBody(req, (data) => {
      appendComment(data.author || activeUser || "Гість", data.text);
      res.writeHead(302, { Location: "/?msg=comment_saved" });
      res.end();
    });
    return;
  }

  let notice = "";
  const msg = urlObj.searchParams.get("msg");
  if (msg === "login_ok") notice = "Вхід виконано успішно.";
  if (msg === "reg_ok") notice = "Реєстрацію завершено, ви увійшли в акаунт.";
  if (msg === "logout") notice = "Ви вийшли з акаунта.";
  if (msg === "comment_saved") notice = "Коментар збережено у файл comments.txt на сервері.";

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(
    renderPage({
      activeUser,
      theme,
      notice,
      pageNum,
      filterText
    })
  );
});

server.listen(PORT, () => {
  console.log(`Сервер запущено: http://localhost:${PORT}`);
});