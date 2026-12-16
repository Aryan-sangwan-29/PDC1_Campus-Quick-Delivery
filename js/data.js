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

const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

function getCurrentUser() {
  let raw = localStorage.getItem("cqd_current_user");
  if (!raw) return null;
  return JSON.parse(raw);
}

function setCurrentUser(user) {
  localStorage.setItem("cqd_current_user", JSON.stringify(user));
}

function filterActiveRequests(list) {
  let now = Date.now();
  return (list || []).filter(function (r) {
    if (r.status === "Open") {
      return now - Number(r.id) < FOUR_HOURS_MS;
    }
    let refTime = r.acceptedAt ? Number(r.acceptedAt) : Number(r.id);
    return now - refTime < TWO_HOURS_MS;
  });
}

function getCachedRequests() {
  try {
    let raw = localStorage.getItem("cqd_req_cache");
    if (!raw) return null;
    let parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? filterActiveRequests(parsed) : null;
  } catch (e) {
    return null;
  }
}

function setCachedRequests(list) {
  try {
    let clean = filterActiveRequests(list);
    localStorage.setItem("cqd_req_cache", JSON.stringify(clean));
    syncPersonalHistory(clean);
  } catch (e) {}
}

function getHistoryStorageKey(email) {
  return "cqd_history_" + (email || "").trim().toLowerCase();
}

function getPersonalHistory(email) {
  try {
    let raw = localStorage.getItem(getHistoryStorageKey(email));
    if (!raw) return [];
    let parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function syncPersonalHistory(liveList) {
  let user = getCurrentUser();
  if (!user || !user.email) return;

  let userEmail = user.email.trim().toLowerCase();
  let existing = getPersonalHistory(userEmail);
  let byId = {};

  for (let i = 0; i < existing.length; i++) {
    byId[existing[i].id] = existing[i];
  }

  for (let j = 0; j < liveList.length; j++) {
    let r = liveList[j];
    let reqEmail = (r.requesterEmail || "").trim().toLowerCase();
    let runEmail = (r.runnerEmail || "").trim().toLowerCase();
    if (reqEmail === userEmail || runEmail === userEmail) {
      byId[r.id] = r;
    }
  }

  let merged = Object.keys(byId)
    .map(function (k) { return byId[k]; })
    .sort(function (a, b) { return Number(b.id) - Number(a.id); })
    .slice(0, 30);

  try {
    localStorage.setItem(getHistoryStorageKey(userEmail), JSON.stringify(merged));
  } catch (e) {}
}

function removeFromPersonalHistory(email, reqId) {
  let userEmail = (email || "").trim().toLowerCase();
  if (!userEmail) return;
  let filtered = getPersonalHistory(userEmail).filter(function (r) {
    return Number(r.id) !== Number(reqId);
  });
  try {
    localStorage.setItem(getHistoryStorageKey(userEmail), JSON.stringify(filtered));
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
        return filterActiveRequests(data);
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
            cached[i].acceptedAt = data.acceptedAt || Date.now();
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

async function apiDeleteRequest(reqId) {
  let user = getCurrentUser();
  if (!user || !user.email) {
    return { ok: false, message: "User not logged in." };
  }

  try {
    let res = await fetch("/api/requests/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: reqId, email: user.email })
    });
    let data = await parseApiResponse(res);
    if (data.ok) {
      let cached = (getCachedRequests() || []).filter(function (r) {
        return Number(r.id) !== Number(reqId);
      });
      setCachedRequests(cached);
      removeFromPersonalHistory(user.email, reqId);
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Request failed: " + e.message };
  }
}