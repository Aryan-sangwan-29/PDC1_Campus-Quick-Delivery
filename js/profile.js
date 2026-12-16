async function deleteFromProfile(reqId, btn) {
  if (!confirm("Delete this request?")) return;

  if (btn) {
    btn.disabled = true;
    btn.innerText = "Deleting...";
  }

  let data = await apiDeleteRequest(reqId);
  if (data.ok) {
    let user = getCurrentUser();
    if (user) {
      renderProfileData(user, getPersonalHistory(user.email));
    }
  } else {
    if (btn) {
      btn.disabled = false;
      btn.innerText = "Delete";
    }
    alert(data.message || "Could not delete request.");
  }
}

function renderProfileData(user, requests) {
  let userEmail = (user.email || "").trim().toLowerCase();
  let postedCount = 0;
  let takenCount = 0;
  let completedCount = 0;

  let postedHtml = "";
  let takenHtml = "";

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    let reqEmail = (r.requesterEmail || "").trim().toLowerCase();
    let runEmail = (r.runnerEmail || "").trim().toLowerCase();

    if (reqEmail === userEmail) {
      postedCount++;
      let badgeClass = "badge";
      if (r.status === "Accepted") badgeClass = "badge badgeblue";
      if (r.status === "Delivered") badgeClass = "badge badgegreen";

      postedHtml += "<div class='reqcard'>";
      postedHtml += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badgeClass + "'>" + r.status + "</span></div>";
      postedHtml += "<p>" + r.pickup + " &rarr; " + r.drop + "</p>";
      if (r.runnerName && r.runnerName !== "") {
        postedHtml += "<p class='muted'>Accepted by: " + r.runnerName + " (" + r.runnerPhone + ")</p>";
      }
      postedHtml += "<div class='cardfoot'>";
      postedHtml += "<button class='outbtn' onclick='deleteFromProfile(" + r.id + ", this)'>Delete</button>";
      postedHtml += "</div>";
      postedHtml += "</div>";
    }

    if (runEmail === userEmail) {
      takenCount++;
      if (r.status === "Delivered") completedCount++;

      let takenBadge = r.status === "Delivered" ? "badge badgegreen" : "badge badgeblue";
      takenHtml += "<div class='reqcard'>";
      takenHtml += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + takenBadge + "'>" + r.status + "</span></div>";
      takenHtml += "<p>" + r.pickup + " &rarr; " + r.drop + "</p>";
      takenHtml += "<p class='muted'>For: " + r.requesterName + " (" + r.requesterPhone + ")</p>";
      takenHtml += "</div>";
    }
  }

  document.getElementById("countPosted").innerText = postedCount;
  document.getElementById("countTaken").innerText = takenCount;
  document.getElementById("countCompleted").innerText = completedCount;

  document.getElementById("profilePostedList").innerHTML =
    postedCount === 0 ? "<p class='muted'>No requests posted yet.</p>" : postedHtml;

  document.getElementById("profileTakenList").innerHTML =
    takenCount === 0 ? "<p class='muted'>No requests taken yet.</p>" : takenHtml;
}

async function loadProfile() {
  let user = getCurrentUser();
  if (!user) return;

  document.getElementById("profName").innerText = user.name;
  document.getElementById("profEmail").innerText = user.email;
  document.getElementById("profPhone").innerText = user.phone;
  document.getElementById("avatarLetter").innerText = user.name.charAt(0).toUpperCase();

  let initialHistory = getPersonalHistory(user.email);
  if (initialHistory.length > 0) {
    renderProfileData(user, initialHistory);
  }

  await fetchRequests();
  renderProfileData(user, getPersonalHistory(user.email));
}

loadProfile();