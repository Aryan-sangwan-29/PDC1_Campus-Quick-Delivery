function drawAcceptedCards(user, requests) {
  let myAcceptedBox = document.getElementById("myAcceptedList");
  let myReqBox = document.getElementById("myRequestsAcceptedList");
  if (!myAcceptedBox || !myReqBox) return;

  let userEmail = (user.email || "").trim().toLowerCase();
  let takenHtml = "";
  let postedAcceptedHtml = "";
  let takenCount = 0;
  let postedAcceptedCount = 0;

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    let runEmail = (r.runnerEmail || "").trim().toLowerCase();
    let reqEmail = (r.requesterEmail || "").trim().toLowerCase();

    // Requests taken by logged-in user
    if (runEmail === userEmail) {
      takenCount++;
      let badge = r.status === "Delivered" ? "badge badgegreen" : "badge badgeblue";

      takenHtml += "<div class='reqcard'>";
      takenHtml += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badge + "'>" + r.status + "</span></div>";
      takenHtml += "<p><b>Route:</b> " + r.pickup + " &rarr; " + r.drop + "</p>";
      takenHtml += "<p><b>Student:</b> " + r.requesterName + " (" + r.requesterPhone + ")</p>";
      takenHtml += "<div class='cardfoot'>";
      takenHtml += "<a href='tel:" + r.requesterPhone + "' class='calllink'>Call Student</a>";

      if (r.status === "Accepted") {
        takenHtml += "<button class='greenbtn' onclick='markDelivered(" + r.id + ", this)'>Mark Delivered</button>";
      }

      takenHtml += "</div></div>";
    }

    // Requests posted by logged-in user that got accepted
    if (reqEmail === userEmail && r.status !== "Open") {
      postedAcceptedCount++;
      let badge2 = r.status === "Delivered" ? "badge badgegreen" : "badge badgeblue";

      postedAcceptedHtml += "<div class='reqcard'>";
      postedAcceptedHtml += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badge2 + "'>" + r.status + "</span></div>";
      postedAcceptedHtml += "<p><b>Route:</b> " + r.pickup + " &rarr; " + r.drop + "</p>";
      postedAcceptedHtml += "<p><b>Runner:</b> " + r.runnerName + " (" + r.runnerPhone + ")</p>";
      postedAcceptedHtml += "<div class='cardfoot'>";
      postedAcceptedHtml += "<a href='tel:" + r.runnerPhone + "' class='calllink'>Call Runner</a>";
      postedAcceptedHtml += "</div></div>";
    }
  }

  myAcceptedBox.innerHTML = takenCount === 0
    ? "<p class='muted'>You have not accepted any requests yet.</p>"
    : takenHtml;

  myReqBox.innerHTML = postedAcceptedCount === 0
    ? "<p class='muted'>None of your posted requests have been accepted yet.</p>"
    : postedAcceptedHtml;
}

async function renderAcceptedPage() {
  let user = getCurrentUser();
  if (!user) return;

  if (typeof getCachedRequests === "function") {
    let cached = getCachedRequests();
    if (cached) {
      drawAcceptedCards(user, cached);
    }
  }

  let requests = await fetchRequests();
  drawAcceptedCards(user, requests);
}

async function markDelivered(reqId, btn) {
  if (btn) {
    btn.disabled = true;
    btn.innerText = "Updating...";
  }

  let data = await apiDeliverRequest(reqId);
  if (data.ok) {
    renderAcceptedPage();
    alert("Delivery marked as completed!");
  } else if (btn) {
    btn.disabled = false;
    btn.innerText = "Mark Delivered";
  }
}

renderAcceptedPage();