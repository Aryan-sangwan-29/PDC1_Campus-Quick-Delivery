function loadProfile() {
  let user = getCurrentUser();
  if (!user) return;

  document.getElementById("profName").innerText = user.name;
  document.getElementById("profEmail").innerText = user.email;
  document.getElementById("profPhone").innerText = user.phone;
  document.getElementById("avatarLetter").innerText = user.name.charAt(0).toUpperCase();

  let requests = getRequests();
  let postedCount = 0;
  let takenCount = 0;
  let completedCount = 0;

  let postedBox = document.getElementById("profilePostedList");
  let takenBox = document.getElementById("profileTakenList");

  postedBox.innerHTML = "";
  takenBox.innerHTML = "";

  for (let i = 0; i < requests.length; i++) {
    let r = requests[i];

    if (r.requesterEmail == user.email) {
      postedCount++;
      let html = "<div class='reqcard'>";
      html += "<div class='cardtop'><h4>" + r.item + "</h4><span class='badge'>" + r.status + "</span></div>";
      html += "<p>" + r.pickup + " &rarr; " + r.drop + "</p>";
      if (r.runnerName != "") {
        html += "<p class='muted'>Accepted by: " + r.runnerName + " (" + r.runnerPhone + ")</p>";
      }
      html += "</div>";
      postedBox.innerHTML += html;
    }

    if (r.runnerEmail == user.email) {
      takenCount++;
      if (r.status == "Delivered") completedCount++;

      let html2 = "<div class='reqcard'>";
      html2 += "<div class='cardtop'><h4>" + r.item + "</h4><span class='badge badgegreen'>" + r.status + "</span></div>";
      html2 += "<p>" + r.pickup + " &rarr; " + r.drop + "</p>";
      html2 += "<p class='muted'>For: " + r.requesterName + " (" + r.requesterPhone + ")</p>";
      html2 += "</div>";
      takenBox.innerHTML += html2;
    }
  }

  document.getElementById("countPosted").innerText = postedCount;
  document.getElementById("countTaken").innerText = takenCount;
  document.getElementById("countCompleted").innerText = completedCount;

  if (postedCount == 0) {
    postedBox.innerHTML = "<p class='muted'>No requests posted yet.</p>";
  }
  if (takenCount == 0) {
    takenBox.innerHTML = "<p class='muted'>No requests taken yet.</p>";
  }
}

loadProfile();