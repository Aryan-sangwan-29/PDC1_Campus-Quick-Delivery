async function apiSignup(payload) {
  try {
    let res = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data = await res.json();
    if (data.ok && Array.isArray(data.requests)) {
      setCachedRequests(data.requests);
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Network error. Please try again." };
  }
}

async function apiLogin(payload) {
  try {
    let res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let data = await res.json();
    if (data.ok && Array.isArray(data.requests)) {
      setCachedRequests(data.requests);
    }
    return data;
  } catch (e) {
    return { ok: false, message: "Network error. Please try again." };
  }
}