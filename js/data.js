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

function getCachedRequests() {
  try {
    let raw = localStorage.getItem("cqd_req_cache");
    if (!raw) return null;
    let parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch (e) {
    return null;
  }
}

function setCachedRequests(list) {
  try {
    localStorage.setItem("cqd_req_cache", JSON.stringify(list));
  } catch (e) {}
}

async function parseApiResponse(res) {
  let text = await res.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    return { ok: false, message: "Server error (" + res.status + "): " + text.slice(0, 120) };
  }
}

async function apiSignup(payload) {
  try {
    let res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data = await parseApiResponse(res);
    if (data.ok && Array.isArray(data.requests)) {
      setCachedRequests(data.requests);
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Request failed: " + e.message };
  }
}

async function apiLogin(payload) {
  try {
    let res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data = await parseApiResponse(res);
    if (data.ok && Array.isArray(data.requests)) {
      setCachedRequests(data.requests);
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Request failed: " + e.message };
  }
}

async function fetchRequests() {
  try {
    let res = await fetch("/api/requests");
    if (res.ok) {
      let data = await res.json();
      if (Array.isArray(data)) {
        setCachedRequests(data);
        return data;
      }
    }
  } catch (e) {}

  return getCachedRequests() || [];
}

async function apiCreateRequest(payload) {
  try {
    let res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data = await parseApiResponse(res);
    if (data.ok && data.request) {
      let cached = getCachedRequests() || [];
      cached.unshift(data.request);
      setCachedRequests(cached);
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Request failed: " + e.message };
  }
}

async function apiAcceptRequest(payload) {
  try {
    let res = await fetch("/api/requests/accept", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data = await parseApiResponse(res);
    if (data.ok) {
      let cached = getCachedRequests();
      if (cached) {
        for (let i = 0; i < cached.length; i++) {
          if (cached[i].id == payload.id) {
            cached[i].status = "Accepted";
            cached[i].runnerName = payload.runnerName;
            cached[i].runnerEmail = payload.runnerEmail;
            cached[i].runnerPhone = payload.runnerPhone;
          }
        }
        setCachedRequests(cached);
      }
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Request failed: " + e.message };
  }
}

async function apiDeliverRequest(reqId) {
  try {
    let res = await fetch("/api/requests/deliver", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: reqId })
    });
    let data = await parseApiResponse(res);
    if (data.ok) {
      let cached = getCachedRequests();
      if (cached) {
        for (let i = 0; i < cached.length; i++) {
          if (cached[i].id == reqId) {
            cached[i].status = "Delivered";
          }
        }
        setCachedRequests(cached);
      }
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Request failed: " + e.message };
  }
}