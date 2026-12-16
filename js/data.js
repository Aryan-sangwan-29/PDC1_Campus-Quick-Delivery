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

async function fetchRequests() {
  let res = await fetch("/api/requests");
  let data = await res.json();
  return data;
}