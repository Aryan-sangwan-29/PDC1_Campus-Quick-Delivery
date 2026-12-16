let selectedRequestId = null;

function fillLocationDropdown(selectId) {
  let sel = document.getElementById(selectId);
  if (!sel) return;

  for (let i = 0; i < campusLocations.length; i++) {
    let opt = document.createElement("option");
    opt.value = campusLocations[i];
    opt.innerText = campusLocations[i];
    sel.appendChild(opt);
  }
}

// Create Request Page
function initCreateRequestPage() {
  let user = getCurrentUser();
  if (!user) return;

  fillLocationDropdown("reqPickup");
  fillLocationDropdown("reqDrop");
  document.getElementById("reqDrop").value = "Residency 1";
  document.getElementById("reqPhone").value = user.phone;

  renderMyPostedRequests();
}

async function createNewRequest() {
  let user = getCurrentUser();
  let item = document.getElementById("reqItem").value.trim();
  let pickup = document.getElementById("reqPickup").value;
  let drop = document.getElementById("reqDrop").value;
  let phone = document.getElementById("reqPhone").value.trim();
  let note = document.getElementById("reqNote").value.trim();

  if (item == "" || phone == "") {
    alert("Item name and phone number are required!");
    return;
  }

  if (pickup == drop) {
    alert("Please select different Pickup and Drop locations.");
    return;
  }

  let btn = document.querySelector(".formpanel button, button[onclick*='createNewRequest']");
  let oldText = btn ? btn.innerText : "";
  if (btn) {
    btn.disabled = true;
    btn.innerText = "Posting...";
  }

  let data = await apiCreateRequest({
    item: item,
    pickup: pickup,
    drop: drop,
    note: note,
    requesterName: user.name,
    requesterEmail: user.email,
    requesterPhone: phone
  });

  if (btn) {
    btn.disabled = false;
    btn.innerText = oldText;
  }

  if (data.ok) {
    document.getElementById("reqItem").value = "";
    document.getElementById("reqNote").value = "";
    renderMyPostedRequests();
    alert("Request card posted! It is now live on the Take Request board.");
  } else {
    alert(data.message || "Could not post request.");
  }
}

async function deleteRaisedRequest(reqId, btn) {
  if (!confirm("Delete this request permanently?")) return;

  if (btn) {
    btn.disabled = true;
    btn.innerText = "Deleting...";
  }

  let data = await apiDeleteRequest(reqId);
  if (data.ok) {
    renderMyPostedRequests();
    renderAllRequests();
  } else {
    if (btn) {
      btn.disabled = false;
      btn.innerText = "Delete";
    }
    alert(data.message || "Could not delete request.");
  }
}

function drawMyPostedCards(box, user, requests) {
  let userEmail = (user.email || "").trim().toLowerCase();
  let html = "";
  let count = 0;

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    let reqEmail = (r.requesterEmail || "").trim().toLowerCase();

    if (reqEmail === userEmail) {
      count++;
      let badgeClass = "badge";
      if (r.status === "Accepted") badgeClass = "badge badgeblue";
      if (r.status === "Delivered") badgeClass = "badge badgegreen";

      html += "<div class='reqcard'>";
      html += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badgeClass + "'>" + r.status + "</span></div>";
      html += "<p>" + r.pickup + " &rarr; " + r.drop + "</p>";
      html += "<p class='muted'>Phone: " + r.requesterPhone + "</p>";

      if (r.runnerName && r.runnerName !== "") {
        html += "<p><b>Accepted By:</b> " + r.runnerName + " (" + r.runnerPhone + ")</p>";
      }

      html += "<div class='cardfoot'>";
      html += "<button class='outbtn' onclick='deleteRaisedRequest(" + r.id + ", this)'>Delete Request</button>";
      html += "</div>";
      html += "</div>";
    }
  }

  box.innerHTML = count === 0
    ? "<p class='muted'>You have not posted any requests yet.</p>"
    : html;
}

async function renderMyPostedRequests() {
  let box = document.getElementById("myPostedList");
  if (!box) return;

  let user = getCurrentUser();
  if (!user) return;

  let cached = getCachedRequests();
  if (cached) {
    drawMyPostedCards(box, user, cached);
  }

  let requests = await fetchRequests();
  drawMyPostedCards(box, user, requests);
}

// Take Request Page
function initTakeRequestPage() {
  fillLocationDropdown("locationFilter");
  renderAllRequests();
}

function drawOpenCards(grid, requests) {
  let user = getCurrentUser();
  let userEmail = user && user.email ? user.email.trim().toLowerCase() : "";
  let filterEl = document.getElementById("locationFilter");
  let searchEl = document.getElementById("searchInput");
  let filter = filterEl ? filterEl.value : "ALL";
  let search = searchEl ? searchEl.value.toLowerCase().trim() : "";

  let html = "";
  let shown = 0;

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    if (r.status !== "Open") continue;

    if (filter !== "ALL" && r.pickup !== filter && r.drop !== filter) {
      continue;
    }

    if (search !== "" && r.item.toLowerCase().indexOf(search) === -1) {
      continue;
    }

    shown++;
    let isOwn = (r.requesterEmail || "").trim().toLowerCase() === userEmail;

    html += "<div class='reqcard'>";
    html += "<div class='cardtop'><span class='badge'>Open</span><span class='muted'>" + r.pickup + " &rarr; " + r.drop + "</span></div>";
    html += "<h4>" + r.item + "</h4>";
    html += "<p><b>By:</b> " + r.requesterName + " | <b>No:</b> " + r.requesterPhone + "</p>";

    if (r.note && r.note !== "") {
      html += "<p class='muted'>Note: " + r.note + "</p>";
    }

    html += "<div class='cardfoot'>";
    if (isOwn) {
      html += "<span class='muted'>Your Request</span>";
      html += "<button class='outbtn' onclick='deleteRaisedRequest(" + r.id + ", this)'>Delete</button>";
    } else {
      html += "<a href='tel:" + r.requesterPhone + "' class='calllink'>Call Student</a>";
      html += "<button class='greenbtn' onclick='openAcceptModal(" + r.id + ")'>Accept Request</button>";
    }
    html += "</div>";
    html += "</div>";
  }

  grid.innerHTML = shown === 0
    ? "<div class='panel'><p>No matching open requests right now.</p></div>"
    : html;
}

async function renderAllRequests() {
  let grid = document.getElementById("openCardsGrid");
  if (!grid) return;

  let cached = getCachedRequests();
  if (cached) {
    drawOpenCards(grid, cached);
  }

  let requests = await fetchRequests();
  drawOpenCards(grid, requests);
}

async function openAcceptModal(reqId) {
  let user = getCurrentUser();
  if (!user) return;

  let requests = getCachedRequests();
  if (!requests || requests.length === 0) {
    requests = await fetchRequests();
  }

  for (let i = 0; i < requests.length; i++) {
    if (requests[i].id == reqId) {
      selectedRequestId = reqId;
      document.getElementById("modalItemText").innerText =
        requests[i].item + " (" + requests[i].pickup + " -> " + requests[i].drop + ")";
      document.getElementById("runnerNameInput").value = user.name;
      document.getElementById("runnerPhoneInput").value = user.phone;
      document.getElementById("acceptModal").style.display = "flex";
      break;
    }
  }
}

function closeAcceptModal() {
  selectedRequestId = null;
  document.getElementById("acceptModal").style.display = "none";
}

async function confirmAcceptRequest() {
  let rName = document.getElementById("runnerNameInput").value.trim();
  let rPhone = document.getElementById("runnerPhoneInput").value.trim();

  if (rName == "" || rPhone == "") {
    alert("Please enter your Name and Phone Number to accept!");
    return;
  }

  let btn = document.querySelector("#acceptModal .greenbtn, button[onclick*='confirmAcceptRequest']");
  let oldText = btn ? btn.innerText : "";
  if (btn) {
    btn.disabled = true;
    btn.innerText = "Accepting...";
  }

  let user = getCurrentUser();
  let data = await apiAcceptRequest({
    id: selectedRequestId,
    runnerName: rName,
    runnerEmail: user.email,
    runnerPhone: rPhone
  });

  if (btn) {
    btn.disabled = false;
    btn.innerText = oldText;
  }

  closeAcceptModal();

  if (!data.ok) {
    alert(data.message);
    renderAllRequests();
    return;
  }

  renderAllRequests();
  alert("Request accepted! Track it on the Accepted tab.");
}

if (document.getElementById("reqItem")) {
  initCreateRequestPage();
}
if (document.getElementById("openCardsGrid")) {
  initTakeRequestPage();
}