async function loadHome() {
  let user = getCurrentUser();
  if (!user) return;

  let requests = await fetchRequests();
  let feed = document.getElementById("homeFeed");
  feed.innerHTML = "";

  if (requests.length == 0) {
    feed.innerHTML = "<p class='muted'>No campus requests posted yet. Be the first to post one!</p>";
  } else {
    for (let i = 0; i < requests.length; i++) {
      let r = requests[i];
      let badgeClass = "badge";
      if (r.status == "Accepted") badgeClass = "badge badgeblue";
      if (r.status == "Delivered") badgeClass = "badge badgegreen";

      let html = "<div class='reqcard'>";
      html += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badgeClass + "'>" + r.status + "</span></div>";
      html += "<p><b>Route:</b> " + r.pickup + " &rarr; " + r.drop + "</p>";
      html += "<p><b>Student:</b> " + r.requesterName + " (" + r.requesterPhone + ")</p>";
      html += "</div>";
      feed.innerHTML += html;
    }
  }

  let chipBox = document.getElementById("locationChips");
  chipBox.innerHTML = "";
  for (let i = 0; i < campusLocations.length; i++) {
    chipBox.innerHTML += "<span class='chip'>" + campusLocations[i] + "</span>";
  }
}

loadHome();