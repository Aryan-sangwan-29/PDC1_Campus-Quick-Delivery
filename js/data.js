let campusLocations = [
  "Chai Adda",
  "Tuck Shop",
  "Library",
  "Academic Block",
  "C Block",
  "Old Mess",
  "New Mess",
  "Residency 1",
  "Residency 2",
  "Residency 3",
  "Residency 4"
];

function getCurrentUser() {
  let raw = localStorage.getItem("cqd_current_user");
  if (!raw) return null;
  return JSON.parse(raw);
}

function setCurrentUser(user) {
  localStorage.setItem("cqd_current_user", JSON.stringify(user));
}

function getLocalUsers() {
  let raw = localStorage.getItem("cqd_users");
  if (!raw) return [];
  return JSON.parse(raw);
}

function saveLocalUsers(users) {
  localStorage.setItem("cqd_users", JSON.stringify(users));
}

function getLocalRequests() {
  let raw = localStorage.getItem("cqd_requests");
  if (!raw) return [];
  return JSON.parse(raw);
}

function saveLocalRequests(list) {
  localStorage.setItem("cqd_requests", JSON.stringify(list));
}

async function apiSignup(payload) {
  try {
    let res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.status != 404 && res.status != 405) {
      return await res.json();
    }
  } catch (e) {}

  let users = getLocalUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].email == payload.email) {
      return { ok: false, message: "This email is already registered. Please login!" };
    }
  }

  let newUser = {
    name: payload.name,
    phone: payload.phone,
    email: payload.email,
    password: payload.password
  };
  users.push(newUser);
  saveLocalUsers(users);
  return { ok: true, user: { name: newUser.name, phone: newUser.phone, email: newUser.email } };
}

async function apiLogin(payload) {
  try {
    let res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.status != 404 && res.status != 405) {
      return await res.json();
    }
  } catch (e) {}

  let users = getLocalUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].email == payload.email && users[i].password == payload.password) {
      let u = users[i];
      return { ok: true, user: { name: u.name, phone: u.phone, email: u.email } };
    }
  }
  return { ok: false, message: "Invalid Email or Password!" };
}

async function fetchRequests() {
  try {
    let res = await fetch("/api/requests");
    if (res.status != 404 && res.status != 405) {
      return await res.json();
    }
  } catch (e) {}

  return getLocalRequests();
}

async function apiCreateRequest(payload) {
  try {
    let res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.status != 404 && res.status != 405) {
      return await res.json();
    }
  } catch (e) {}

  let requests = getLocalRequests();
  let newRequest = {
    id: Date.now(),
    item: payload.item,
    pickup: payload.pickup,
    drop: payload.drop,
    note: payload.note || "",
    requesterName: payload.requesterName,
    requesterEmail: payload.requesterEmail,
    requesterPhone: payload.requesterPhone,
    status: "Open",
    runnerName: "",
    runnerEmail: "",
    runnerPhone: ""
  };
  requests.unshift(newRequest);
  saveLocalRequests(requests);
  return { ok: true, request: newRequest };
}

async function apiAcceptRequest(payload) {
  try {
    let res = await fetch("/api/requests/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.status != 404 && res.status != 405) {
      return await res.json();
    }
  } catch (e) {}

  let requests = getLocalRequests();
  for (let i = 0; i < requests.length; i++) {
    if (requests[i].id == payload.id) {
      if (requests[i].status != "Open") {
        return { ok: false, message: "This request was already accepted!" };
      }
      requests[i].status = "Accepted";
      requests[i].runnerName = payload.runnerName;
      requests[i].runnerEmail = payload.runnerEmail;
      requests[i].runnerPhone = payload.runnerPhone;
      saveLocalRequests(requests);
      return { ok: true };
    }
  }
  return { ok: false, message: "Request not found." };
}

async function apiDeliverRequest(reqId) {
  try {
    let res = await fetch("/api/requests/deliver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: reqId })
    });
    if (res.status != 404 && res.status != 405) {
      return await res.json();
    }
  } catch (e) {}

  let requests = getLocalRequests();
  for (let i = 0; i < requests.length; i++) {
    if (requests[i].id == reqId) {
      requests[i].status = "Delivered";
      saveLocalRequests(requests);
      return { ok: true };
    }
  }
  return { ok: false, message: "Request not found." };
}