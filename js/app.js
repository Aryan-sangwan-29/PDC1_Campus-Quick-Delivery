function renderHomeFeed(requests) {
  let feed = document.getElementById("homeFeed");
  if (!feed) return;

  if (requests.length === 0) {
    feed.innerHTML = "<p class='muted'>No campus requests posted yet. Be the first to post one!</p>";
    return;
  }

  let html = "";
  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];
    let badgeClass = "badge";
    if (r.status === "Accepted") badgeClass = "badge badgeblue";
    if (r.status === "Delivered") badgeClass = "badge badgegreen";

    html += "<div class='reqcard'>";
    html += "<div class='cardtop'><h4>" + r.item + "</h4><span class='" + badgeClass + "'>" + r.status + "</span></div>";
    html += "<p><b>Route:</b> " + r.pickup + " &rarr; " + r.drop + "</p>";
    html += "<p><b>Student:</b> " + r.requesterName + " (" + r.requesterPhone + ")</p>";
    html += "</div>";
  }
  feed.innerHTML = html;
}

async function loadHome() {
  let user = getCurrentUser();
  if (!user) return;

  let chipBox = document.getElementById("locationChips");
  if (chipBox) {
    let chipsHtml = "";
    for (let i = 0; i < campusLocations.length; i++) {
      chipsHtml += "<span class='chip'>" + campusLocations[i] + "</span>";
    }
    chipBox.innerHTML = chipsHtml;
  }

  let cached = getCachedRequests();
  if (cached) {
    renderHomeFeed(cached);
  }

  let freshRequests = await fetchRequests();
  renderHomeFeed(freshRequests);
}

loadHome();