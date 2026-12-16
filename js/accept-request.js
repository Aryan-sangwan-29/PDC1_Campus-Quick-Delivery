function renderAcceptedPage() {
  let user = getCurrentUser();
  if (!user) return;

  let requests = getRequests();
  let myAcceptedBox = document.getElementById("myAcceptedList");
  let myReqBox = document.getElementById("myRequestsAcceptedList");

  myAcceptedBox.innerHTML = "";
  myReqBox.innerHTML = "";

  let takenCount = 0;
  let postedAcceptedCount = 0;

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];

    // Requests taken by logged-in user
    if (r.runnerEmail == user.email) {
      takenCount++;
      let badge = r.status == "Delivered" ? "badge badgegreen" : "badge badgeblue";

      let html = "<div class='reqcard'>";
      html += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badge + "'>" + r.status + "</span></div>";
      html += "<p><b>Route:</b> " + r.pickup + " &rarr; " + r.drop + "</p>";
      html += "<p><b>Student:</b> " + r.requesterName + " (" + r.requesterPhone + ")</p>";
      html += "<div class='cardfoot'>";
      html += "<a href='tel:" + r.requesterPhone + "' class='calllink'>Call Student</a>";

      if (r.status == "Accepted") {
        html += "<button class='greenbtn' onclick='markDelivered(" + r.id + ")'>Mark Delivered</button>";
      }

      html += "</div></div>";
      myAcceptedBox.innerHTML += html;
    }

    // Requests posted by logged-in user that got accepted
    if (r.requesterEmail == user.email && r.status != "Open") {
      postedAcceptedCount++;
      let badge = r.status == "Delivered" ? "badge badgegreen" : "badge badgeblue";

      let html2 = "<div class='reqcard'>";
      html2 += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badge + "'>" + r.status + "</span></div>";
      html2 += "<p><b>Route:</b> " + r.pickup + " &rarr; " + r.drop + "</p>";
      html2 += "<p><b>Runner:</b> " + r.runnerName + " (" + r.runnerPhone + ")</p>";
      html2 += "<div class='cardfoot'>";
      html2 += "<a href='tel:" + r.runnerPhone + "' class='calllink'>Call Runner</a>";
      html2 += "</div></div>";
      myReqBox.innerHTML += html2;
    }
  }

  if (takenCount == 0) {
    myAcceptedBox.innerHTML = "<p class='muted'>You have not accepted any requests yet.</p>";
  }
  if (postedAcceptedCount == 0) {
    myReqBox.innerHTML = "<p class='muted'>None of your posted requests have been accepted yet.</p>";
  }
}

function markDelivered(reqId) {
  let requests = getRequests();
  for (let i = 0; i < requests.length; i++) {
    if (requests[i].id == reqId) {
      requests[i].status = "Delivered";
    }
  }
  saveRequests(requests);
  alert("Delivery marked as completed!");
  renderAcceptedPage();
}

renderAcceptedPage();