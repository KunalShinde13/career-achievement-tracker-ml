// Replace with your actual backend endpoint if needed
const baseURL = "http://localhost:5000";

// Fetch total students
fetch(`${baseURL}/admin/get-students`)
  .then(res => res.json())
  .then(data => {
    document.getElementById("studentCount").textContent = data.length;

    // Year-wise distribution
    const years = [1, 2, 3, 4, 5];
    years.forEach(y => {
      const count = data.filter(s => s.year == y).length;
      document.getElementById(`year${y}`).textContent = count;
    });
  });

// Fetch total teachers
fetch(`${baseURL}/admin/get-faculty`)
  .then(res => res.json())
  .then(data => {
    document.getElementById("teacherCount").textContent = data.length;
  });


  function showDashboard() {
  document.getElementById("dashboardView").style.display = "block";
  document.getElementById("classView").style.display = "none";
}

function showClass() {
  document.getElementById("dashboardView").style.display = "none";
  document.getElementById("classView").style.display = "block";
}






function logout() {
  fetch("http://localhost:5000/logout")
    .then(() => (window.location.href = "/index.html"));
}


function logout() {
  fetch(`${baseURL}/logout`)
    .then(res => res.json())
    .then(() => {
      window.location.href = "/index.html";
    });
}


function showSection(sectionId) {
// Hide all main sections
document.querySelectorAll(".content-section").forEach(sec => {
sec.style.display = "none";
});

// Hide all sub-sections
const subContentIds = ["studentView", "studentAdd", "teacherView", "teacherAdd"];
subContentIds.forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "none";
});

// Show cards again for student/teacher
const allCards = ["studentCards", "teacherCards"];
allCards.forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = "block";
});

// Show selected main section
const section = document.getElementById(sectionId);
if (section) section.style.display = "block";
}





function showStudentSub(type) {
const viewBlock = document.getElementById("studentView");
const addBlock = document.getElementById("studentAdd");
const cardBlock = document.getElementById("studentCards");

// Hide everything first
viewBlock.style.display = "none";
addBlock.style.display = "none";
cardBlock.style.display = "none";

// Show only selected part
if (type === "view") {
viewBlock.style.display = "block";
} else if (type === "add") {
addBlock.style.display = "block";
}
}



function showTeacherSub(type) {
const viewBlock = document.getElementById("teacherView");
const addBlock = document.getElementById("teacherAdd");
const cardBlock = document.getElementById("teacherCards");

viewBlock.style.display = "none";
addBlock.style.display = "none";
cardBlock.style.display = "none";

if (type === "view") {
viewBlock.style.display = "block";
} else if (type === "add") {
addBlock.style.display = "block";
}
}





// Register student
document.getElementById("studentForm").addEventListener("submit", async (e) => {
e.preventDefault();
const data = {
name: document.getElementById("sname").value,
email: document.getElementById("semail").value,
phone: document.getElementById("sphone").value,
password: document.getElementById("spassword").value,
role: "Student",
year: document.getElementById("syear").value
};
try {
const res = await fetch("http://localhost:5000/register", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
const result = await res.json();
document.getElementById("studentMsg").textContent = result.message;
document.getElementById("studentForm").reset();
} catch (err) {
console.error("Registration failed", err);
document.getElementById("studentMsg").textContent = "❌ Error submitting form.";
}
});

// Register faculty
document.getElementById("facultyForm").addEventListener("submit", async (e) => {
e.preventDefault();
const data = {
name: document.getElementById("fname").value,
email: document.getElementById("femail").value,
phone: document.getElementById("fphone").value,
password: document.getElementById("fpassword").value,
role: "Faculty"
};
try {
const res = await fetch("http://localhost:5000/register", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify(data)
});
const result = await res.json();
document.getElementById("facultyMsg").textContent = result.message;
document.getElementById("facultyForm").reset();
} catch (err) {
console.error("Registration failed", err);
document.getElementById("facultyMsg").textContent = "❌ Error submitting form.";
}
});