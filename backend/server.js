const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const express = require("express");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.join(__dirname, "..");

const dbUrl = (process.env.DATABASE_URL || "").trim();
const isLocal = dbUrl.indexOf("localhost") !== -1 || dbUrl.indexOf("127.0.0.1") !== -1;

let pool = null;
if (dbUrl) {
  pool = new Pool({
    connectionString: dbUrl,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
  });
}

let initPromise = null;
function ensureTablesOnce() {
  if (!pool) return Promise.resolve();
  if (!initPromise) {
    initPromise = (async function () {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          phone VARCHAR(20) NOT NULL,
          email VARCHAR(150) UNIQUE NOT NULL,
          password VARCHAR(150) NOT NULL
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS requests (
          id BIGINT PRIMARY KEY,
          item VARCHAR(200) NOT NULL,
          pickup VARCHAR(100) NOT NULL,
          drop_location VARCHAR(100) NOT NULL,
          note TEXT DEFAULT '',
          requester_name VARCHAR(100) NOT NULL,
          requester_email VARCHAR(150) NOT NULL,
          requester_phone VARCHAR(20) NOT NULL,
          status VARCHAR(30) DEFAULT 'Open',
          runner_name VARCHAR(100) DEFAULT '',
          runner_email VARCHAR(150) DEFAULT '',
          runner_phone VARCHAR(20) DEFAULT ''
        );
      `);
    })().catch(function (err) {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

function checkDb(res) {
  if (!pool) {
    res.status(500).json({
      ok: false,
      message: "DATABASE_URL missing hai! backend/.env ya Vercel Environment Variables check karo."
    });
    return false;
  }
  return true;
}

app.use(express.json());

// Serve frontend static files locally
app.use("/css", express.static(path.join(ROOT_DIR, "css")));
app.use("/js", express.static(path.join(ROOT_DIR, "js")));
app.use("/pages", express.static(path.join(ROOT_DIR, "pages")));
app.use("/assets", express.static(path.join(ROOT_DIR, "assets")));

app.get("/", function (req, res) {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

app.get("/index.html", function (req, res) {
  res.sendFile(path.join(ROOT_DIR, "index.html"));
});

function formatRequest(row) {
  return {
    id: Number(row.id),
    item: row.item,
    pickup: row.pickup,
    drop: row.drop_location,
    note: row.note || "",
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    requesterPhone: row.requester_phone,
    status: row.status,
    runnerName: row.runner_name || "",
    runnerEmail: row.runner_email || "",
    runnerPhone: row.runner_phone || ""
  };
}

// Student Signup API
app.post("/api/signup", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await ensureTablesOnce();
    let name = req.body.name;
    let phone = req.body.phone;
    let email = req.body.email;
    let password = req.body.password;

    if (!name || !phone || !email || !password) {
      return res.status(400).json({ ok: false, message: "All fields are required." });
    }

    let check = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
    if (check.rows.length > 0) {
      return res.status(400).json({ ok: false, message: "This email is already registered. Please login!" });
    }

    await pool.query(
      "INSERT INTO users (name, phone, email, password) VALUES ($1, $2, $3, $4)",
      [name, phone, email, password]
    );

    res.json({
      ok: true,
      user: { name: name, phone: phone, email: email }
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Student Login API
app.post("/api/login", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await ensureTablesOnce();
    let email = req.body.email;
    let password = req.body.password;

    let result = await pool.query(
      "SELECT name, phone, email FROM users WHERE email = $1 AND password = $2",
      [email, password]
    );

    if (result.rows.length == 0) {
      return res.status(401).json({ ok: false, message: "Invalid Email or Password!" });
    }

    res.json({ ok: true, user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Get All Requests API
app.get("/api/requests", async function (req, res) {
  if (!pool) return res.status(500).json([]);
  try {
    await ensureTablesOnce();
    let result = await pool.query("SELECT * FROM requests ORDER BY id DESC");
    let list = [];
    for (let i = 0; i < result.rows.length; i++) {
      list.push(formatRequest(result.rows[i]));
    }
    res.json(list);
  } catch (err) {
    res.status(500).json([]);
  }
});

// Create New Request API
app.post("/api/requests", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await ensureTablesOnce();
    let id = Date.now();
    let result = await pool.query(
      `INSERT INTO requests 
       (id, item, pickup, drop_location, note, requester_name, requester_email, requester_phone, status) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'Open') 
       RETURNING *`,
      [
        id,
        req.body.item,
        req.body.pickup,
        req.body.drop,
        req.body.note || "",
        req.body.requesterName,
        req.body.requesterEmail,
        req.body.requesterPhone
      ]
    );

    res.json({ ok: true, request: formatRequest(result.rows[0]) });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Accept Request API
app.post("/api/requests/accept", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await ensureTablesOnce();
    let result = await pool.query(
      `UPDATE requests 
       SET status = 'Accepted', runner_name = $1, runner_email = $2, runner_phone = $3 
       WHERE id = $4 AND status = 'Open' 
       RETURNING id`,
      [req.body.runnerName, req.body.runnerEmail, req.body.runnerPhone, req.body.id]
    );

    if (result.rows.length == 0) {
      return res.status(400).json({ ok: false, message: "This request was already accepted by another student!" });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Mark Delivered API
app.post("/api/requests/deliver", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await ensureTablesOnce();
    await pool.query("UPDATE requests SET status = 'Delivered' WHERE id = $1", [req.body.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

if (require.main === module) {
  app.listen(PORT, function () {
    console.log("Server running fast at http://localhost:" + PORT);
  });
}

module.exports = app;