const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const express = require("express");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT_DIR = path.join(__dirname, "..");

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

const dbUrl = (process.env.DATABASE_URL || "").trim();
const isLocal = dbUrl.indexOf("localhost") !== -1 || dbUrl.indexOf("127.0.0.1") !== -1;

let pool = null;
if (dbUrl) {
  pool = new Pool({
    connectionString: dbUrl,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 3,
    keepAlive: true,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 4000
  });
}

let schemaReady = false;
async function ensureAcceptedColumn() {
  if (schemaReady || !pool) return;
  await pool.query("ALTER TABLE requests ADD COLUMN IF NOT EXISTS accepted_at BIGINT");
  schemaReady = true;
}

// Auto-delete Open requests after 4 hours and Accepted/Delivered requests 2 hours after acceptance
async function cleanupExpiredRequests() {
  if (!pool) return;
  await ensureAcceptedColumn();
  let now = Date.now();
  let openCutoff = now - FOUR_HOURS_MS;
  let acceptedCutoff = now - TWO_HOURS_MS;

  await pool.query(
    `DELETE FROM requests
     WHERE (status = 'Open' AND id < $1)
        OR (status <> 'Open' AND COALESCE(accepted_at, id) < $2)`,
    [openCutoff, acceptedCutoff]
  );
}

function checkDb(res) {
  if (!pool) {
    res.status(500).json({ ok: false, message: "DATABASE_URL missing!" });
    return false;
  }
  return true;
}

app.use(express.json());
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

app.get("/api/ping", async function (req, res) {
  if (!pool) return res.status(500).json({ ok: false });
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false });
  }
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
    acceptedAt: row.accepted_at ? Number(row.accepted_at) : null,
    runnerName: row.runner_name || "",
    runnerEmail: row.runner_email || "",
    runnerPhone: row.runner_phone || ""
  };
}

// Fast Single-Query Signup
app.post("/api/signup", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    let name = (req.body.name || "").trim();
    let phone = (req.body.phone || "").trim();
    let email = (req.body.email || "").trim().toLowerCase();
    let password = (req.body.password || "").trim();

    if (!name || !phone || !email || !password) {
      return res.status(400).json({ ok: false, message: "All fields are required." });
    }

    await cleanupExpiredRequests();

    let [insertRes, reqRes] = await Promise.all([
      pool.query(
        `INSERT INTO users (name, phone, email, password)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO NOTHING
         RETURNING name, phone, email`,
        [name, phone, email, password]
      ),
      pool.query("SELECT * FROM requests ORDER BY id DESC")
    ]);

    if (insertRes.rows.length === 0) {
      return res.status(400).json({ ok: false, message: "This email is already registered. Please login!" });
    }

    res.json({
      ok: true,
      user: insertRes.rows[0],
      requests: reqRes.rows.map(formatRequest)
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Fast Parallel Login
app.post("/api/login", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    let email = (req.body.email || "").trim().toLowerCase();
    let password = (req.body.password || "").trim();

    await cleanupExpiredRequests();

    let [userRes, reqRes] = await Promise.all([
      pool.query(
        "SELECT name, phone, email FROM users WHERE LOWER(email) = $1 AND password = $2",
        [email, password]
      ),
      pool.query("SELECT * FROM requests ORDER BY id DESC")
    ]);

    if (userRes.rows.length === 0) {
      return res.status(401).json({ ok: false, message: "Invalid Email or Password!" });
    }

    res.json({
      ok: true,
      user: userRes.rows[0],
      requests: reqRes.rows.map(formatRequest)
    });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Get Active Requests (runs auto-cleanup first)
app.get("/api/requests", async function (req, res) {
  if (!pool) return res.status(500).json([]);
  try {
    await cleanupExpiredRequests();
    let result = await pool.query("SELECT * FROM requests ORDER BY id DESC");
    res.json(result.rows.map(formatRequest));
  } catch (err) {
    res.status(500).json([]);
  }
});

// Create New Request
app.post("/api/requests", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await cleanupExpiredRequests();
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

// Accept Request (records accepted_at for 2-hour auto-expiry)
app.post("/api/requests/accept", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await ensureAcceptedColumn();
    let now = Date.now();
    let result = await pool.query(
      `UPDATE requests 
       SET status = 'Accepted', runner_name = $1, runner_email = $2, runner_phone = $3, accepted_at = $4 
       WHERE id = $5 AND status = 'Open' 
       RETURNING id`,
      [req.body.runnerName, req.body.runnerEmail, req.body.runnerPhone, now, req.body.id]
    );
    if (result.rows.length === 0) {
      return res.status(400).json({ ok: false, message: "This request was already accepted or expired!" });
    }
    res.json({ ok: true, acceptedAt: now });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Mark Delivered
app.post("/api/requests/deliver", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    await pool.query("UPDATE requests SET status = 'Delivered' WHERE id = $1", [req.body.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

// Manual Delete for User's Own Raised Request
app.post("/api/requests/delete", async function (req, res) {
  if (!checkDb(res)) return;
  try {
    let id = Number(req.body.id);
    let email = (req.body.email || "").trim().toLowerCase();
    if (!id || !email) {
      return res.status(400).json({ ok: false, message: "Invalid request details." });
    }

    let result = await pool.query(
      "DELETE FROM requests WHERE id = $1 AND LOWER(requester_email) = $2 RETURNING id",
      [id, email]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ ok: false, message: "Request not found or you can only delete your own request." });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, message: "Database error: " + err.message });
  }
});

if (require.main === module) {
  app.listen(PORT, function () {
    console.log("Server running at http://localhost:" + PORT);
  });
}

module.exports = app;