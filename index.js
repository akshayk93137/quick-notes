const http = require("http");

const port = process.env.PORT || 3000;
let notes = [
  { id: 1, text: "Welcome to Quick Notes on Render!" }
];

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://" + req.headers.host);

  if (req.method === "GET" && url.pathname === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Quick Notes</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 600px; margin: 40px auto; padding: 0 16px; }
    form { display: flex; gap: 8px; margin-bottom: 20px; }
    input { flex: 1; padding: 8px 12px; font-size: 16px; }
    button { padding: 8px 16px; font-size: 16px; cursor: pointer; }
    ul { padding-left: 20px; }
    li { margin-bottom: 10px; display: flex; align-items: center; gap: 10px; }
    .delete-btn { padding: 4px 10px; font-size: 13px; }
  </style>
</head>
<body>
  <h1>Quick Notes</h1>
  <form id="note-form">
    <input id="note-input" type="text" placeholder="Write a quick note..." required />
    <button type="submit">Add</button>
  </form>
  <ul id="notes-list"></ul>

  <script>
    const list = document.getElementById("notes-list");
    const form = document.getElementById("note-form");
    const input = document.getElementById("note-input");

    function escapeHtml(str) {
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    async function loadNotes() {
      const res = await fetch("/api/notes");
      const items = await res.json();
      list.innerHTML = items.map(function (n) {
        return "<li><span>" + escapeHtml(n.text) + "</span> <button class='delete-btn' data-id='" + n.id + "'>Delete</button></li>";
      }).join("");
    }

    list.addEventListener("click", async function (e) {
      if (!e.target.matches(".delete-btn")) return;
      const id = e.target.getAttribute("data-id");
      await fetch("/api/notes/" + id, { method: "DELETE" });
      loadNotes();
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text })
      });
      input.value = "";
      loadNotes();
    });

    loadNotes();
  </script>
</body>
</html>`);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/notes") {
    return sendJson(res, 200, notes);
  }

  if (req.method === "POST" && url.pathname === "/api/notes") {
    let body = "";
    req.on("data", function (chunk) {
      body += chunk;
    });
    req.on("end", function () {
      try {
        const parsed = JSON.parse(body || "{}");
        const text = String(parsed.text || "").trim();
        if (!text) {
          return sendJson(res, 400, { error: "Note text is required" });
        }
        const note = { id: Date.now(), text: text };
        notes.unshift(note);
        return sendJson(res, 201, note);
      } catch (err) {
        return sendJson(res, 400, { error: "Invalid JSON" });
      }
    });
    return;
  }

  const deleteMatch = url.pathname.match(/^\/api\/notes\/(\d+)$/);
  if (req.method === "DELETE" && deleteMatch) {
    const id = Number(deleteMatch[1]);
    const initialLength = notes.length;
    notes = notes.filter(function (n) {
      return n.id !== id;
    });
    if (notes.length === initialLength) {
      return sendJson(res, 404, { error: "Note not found" });
    }
    return sendJson(res, 200, { deleted: id });
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(port, function () {
  console.log("Quick Notes server running on port " + port);
});
