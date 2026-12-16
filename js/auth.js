let isPagesFolder = window.location.pathname.indexOf("/pages/") !== -1;

function checkLogin() {
  let user = getCurrentUser();

  if (isPagesFolder && !user) {
    window.location.href = "../index.html";
  }

  if (!isPagesFolder && user) {
    window.location.href = "pages/home.html";
  }
}

function switchAuth(tab) {
  let loginForm = document.getElementById("loginForm");
  let signupForm = document.getElementById("signupForm");
  let loginTab = document.getElementById("loginTab");
  let signupTab = document.getElementById("signupTab");

  if (tab == "login") {
    loginForm.style.display = "block";
    signupForm.style.display = "none";
    loginTab.classList.add("active");
    signupTab.classList.remove("active");
  } else {
    loginForm.style.display = "none";
    signupForm.style.display = "block";
    signupTab.classList.add("active");
    loginTab.classList.remove("active");
  }
}

async function signupUser() {
  let name = document.getElementById("regName").value.trim();
  let phone = document.getElementById("regPhone").value.trim();
  let email = document.getElementById("regEmail").value.trim();
  let password = document.getElementById("regPass").value.trim();

  if (name == "" || phone == "" || email == "" || password == "") {
    alert("Please fill in all details (Name, Phone, Email, Password)");
    return;
  }

  let data = await apiSignup({
    name: name,
    phone: phone,
    email: email,
    password: password
  });

  if (!data.ok) {
    alert(data.message);
    return;
  }

  setCurrentUser(data.user);
  window.location.href = "pages/home.html";
}

async function loginUser() {
  let email = document.getElementById("loginEmail").value.trim();
  let password = document.getElementById("loginPass").value.trim();

  if (email == "" || password == "") {
    alert("Please enter both Email and Password");
    return;
  }

  let data = await apiLogin({
    email: email,
    password: password
  });

  if (!data.ok) {
    alert(data.message);
    return;
  }

  setCurrentUser(data.user);
  window.location.href = "pages/home.html";
}

function logoutUser() {
  localStorage.removeItem("cqd_current_user");
  if (isPagesFolder) {
    window.location.href = "../index.html";
  } else {
    window.location.href = "index.html";
  }
}

checkLogin();