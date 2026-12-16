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

function createNewRequest() {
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

  let requests = getRequests();
  requests.unshift({
    id: Date.now(),
    item: item,
    pickup: pickup,
    drop: drop,
    note: note,
    requesterName: user.name,
    requesterEmail: user.email,
    requesterPhone: phone,
    status: "Open",
    runnerName: "",
    runnerEmail: "",
    runnerPhone: ""
  });

  saveRequests(requests);

  document.getElementById("reqItem").value = "";
  document.getElementById("reqNote").value = "";

  alert("Request card posted! It is now visible on the Take Request page.");
  renderMyPostedRequests();
}

function renderMyPostedRequests() {
  let box = document.getElementById("myPostedList");
  if (!box) return;

  let user = getCurrentUser();
  let requests = getRequests();
  box.innerHTML = "";
  let count = 0;

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    if (r.requesterEmail == user.email) {
      count++;
      let html = "<div class='reqcard'>";
      html += "<div class='cardtop'><h4>" + r.item + "</h4><span class='badge'>" + r.status + "</span></div>";
      html += "<p>" + r.pickup + " &rarr; " + r.drop + "</p>";
      html += "<p class='muted'>Phone: " + r.requesterPhone + "</p>";

      if (r.runnerName != "") {
        html += "<p><b>Accepted By:</b> " + r.runnerName + " (" + r.runnerPhone + ")</p>";
      }

      html += "</div>";
      box.innerHTML += html;
    }
  }

  if (count == 0) {
    box.innerHTML = "<p class='muted'>You have not posted any requests yet.</p>";
  }
}

// Take Request Page
function initTakeRequestPage() {
  fillLocationDropdown("locationFilter");
  renderAllRequests();
}

function renderAllRequests() {
  let grid = document.getElementById("openCardsGrid");
  if (!grid) return;

  let filter = document.getElementById("locationFilter").value;
  let search = document.getElementById("searchInput").value.toLowerCase().trim();
  let requests = getRequests();
  grid.innerHTML = "";
  let shown = 0;

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    if (r.status != "Open") continue;

    if (filter != "ALL" && r.pickup != filter && r.drop != filter) {
      continue;
    }

    if (search != "" && r.item.toLowerCase().indexOf(search) == -1) {
      continue;
    }

    shown++;
    let html = "<div class='reqcard'>";
    html += "<div class='cardtop'><span class='badge'>Open</span><span class='muted'>" + r.pickup + " &rarr; " + r.drop + "</span></div>";
    html += "<h4>" + r.item + "</h4>";
    html += "<p><b>By:</b> " + r.requesterName + " | <b>No:</b> " + r.requesterPhone + "</p>";

    if (r.note != "") {
      html += "<p class='muted'>Note: " + r.note + "</p>";
    }

    html += "<div class='cardfoot'>";
    html += "<a href='tel:" + r.requesterPhone + "' class='calllink'>Call Student</a>";
    html += "<button class='greenbtn' onclick='openAcceptModal(" + r.id + ")'>Accept Request</button>";
    html += "</div>";
    html += "</div>";

    grid.innerHTML += html;
  }

  if (shown == 0) {
    grid.innerHTML = "<div class='panel'><p>No matching open requests right now.</p></div>";
  }
}

function openAcceptModal(reqId) {
  let user = getCurrentUser();
  let requests = getRequests();

  for (let i = 0; i < requests.length; i++) {
    if (requests[i].id == reqId) {
      selectedRequestId = reqId;
      document.getElementById("modalItemText").innerText =
        requests[i].item + " (" + requests[i].pickup + " -> " + requests[i].drop + ")";
      document.getElementById("runnerNameInput").value = user.name;
      document.getElementById("runnerPhoneInput").value = user.phone;
      document.getElementById("acceptModal").style.display = "flex";
    }
  }
}

function closeAcceptModal() {
  selectedRequestId = null;
  document.getElementById("acceptModal").style.display = "none";
}

function confirmAcceptRequest() {
  let rName = document.getElementById("runnerNameInput").value.trim();
  let rPhone = document.getElementById("runnerPhoneInput").value.trim();

  if (rName == "" || rPhone == "") {
    alert("Please enter your Name and Phone Number to accept!");
    return;
  }

  let user = getCurrentUser();
  let requests = getRequests();

  for (let i = 0; i < requests.length; i++) {
    if (requests[i].id == selectedRequestId) {
      requests[i].status = "Accepted";
      requests[i].runnerName = rName;
      requests[i].runnerEmail = user.email;
      requests[i].runnerPhone = rPhone;
    }
  }

  saveRequests(requests);
  closeAcceptModal();
  alert("Request accepted! Track it on the Accepted tab.");
  renderAllRequests();
}

if (document.getElementById("reqItem")) {
  initCreateRequestPage();
}
if (document.getElementById("openCardsGrid")) {
  initTakeRequestPage();
}