const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, "db.json");
const ROOT_DIR = path.join(__dirname, "..");

app.use(express.json());

// Serve frontend folders from parent directory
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

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    let emptyData = { users: [], requests: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(emptyData, null, 2));
    return emptyData;
  }
  let raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw);
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// Student Signup API
app.post("/api/signup", function (req, res) {
  let name = req.body.name;
  let phone = req.body.phone;
  let email = req.body.email;
  let password = req.body.password;

  if (!name || !phone || !email || !password) {
    return res.status(400).json({ ok: false, message: "All fields are required." });
  }

  let db = readDB();
  for (let i = 0; i < db.users.length; i++) {
    if (db.users[i].email == email) {
      return res.status(400).json({ ok: false, message: "This email is already registered. Please login!" });
    }
  }

  let newUser = {
    name: name,
    phone: phone,
    email: email,
    password: password
  };

  db.users.push(newUser);
  writeDB(db);

  res.json({
    ok: true,
    user: { name: name, phone: phone, email: email }
  });
});

// Student Login API
app.post("/api/login", function (req, res) {
  let email = req.body.email;
  let password = req.body.password;

  let db = readDB();
  for (let i = 0; i < db.users.length; i++) {
    if (db.users[i].email == email && db.users[i].password == password) {
      let u = db.users[i];
      return res.json({
        ok: true,
        user: { name: u.name, phone: u.phone, email: u.email }
      });
    }
  }

  res.status(401).json({ ok: false, message: "Invalid Email or Password!" });
});

// Get All Requests API
app.get("/api/requests", function (req, res) {
  let db = readDB();
  res.json(db.requests);
});

// Create New Request API
app.post("/api/requests", function (req, res) {
  let db = readDB();

  let newRequest = {
    id: Date.now(),
    item: req.body.item,
    pickup: req.body.pickup,
    drop: req.body.drop,
    note: req.body.note || "",
    requesterName: req.body.requesterName,
    requesterEmail: req.body.requesterEmail,
    requesterPhone: req.body.requesterPhone,
    status: "Open",
    runnerName: "",
    runnerEmail: "",
    runnerPhone: ""
  };

  db.requests.unshift(newRequest);
  writeDB(db);

  res.json({ ok: true, request: newRequest });
});

// Accept Request API
app.post("/api/requests/accept", function (req, res) {
  let reqId = req.body.id;
  let db = readDB();

  for (let i = 0; i < db.requests.length; i++) {
    if (db.requests[i].id == reqId) {
      if (db.requests[i].status != "Open") {
        return res.status(400).json({ ok: false, message: "This request was already accepted by another student!" });
      }

      db.requests[i].status = "Accepted";
      db.requests[i].runnerName = req.body.runnerName;
      db.requests[i].runnerEmail = req.body.runnerEmail;
      db.requests[i].runnerPhone = req.body.runnerPhone;
      writeDB(db);

      return res.json({ ok: true });
    }
  }

  res.status(404).json({ ok: false, message: "Request not found." });
});

// Mark Delivered API
app.post("/api/requests/deliver", function (req, res) {
  let reqId = req.body.id;
  let db = readDB();

  for (let i = 0; i < db.requests.length; i++) {
    if (db.requests[i].id == reqId) {
      db.requests[i].status = "Delivered";
      writeDB(db);
      return res.json({ ok: true });
    }
  }

  res.status(404).json({ ok: false, message: "Request not found." });
});

app.listen(PORT, function () {
  console.log("Server running at http://localhost:" + PORT);
});